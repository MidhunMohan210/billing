import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CompanyForm, BranchForm } from "@/components/masters/MasterForms";
import { BUSINESS_TYPES } from "@/constants/businessTypes";
import { companyFormValues, companySchema, createCompanySchema, emptyCompanyForm } from "@/schemas/companySchema";
import { branchFormValues, branchSchema } from "@/schemas/branchSchema";
import { website } from "@/schemas/masterFields";

const address = { line: " Company Road ", city: " Kochi ", pincode: "682001" };
const company = { company_name: " Asha Store ", business_type: "General Retail", phone: " +91 98765-43210 ",
  email: " STORE@EXAMPLE.COM ", website: "example.com", address };
const createValues = { ...emptyCompanyForm, ...company };
const branch = { branch_name: " North Branch ", phone: "0484-2345678", email: " BRANCH@EXAMPLE.COM ",
  address, gst_registration_type: "regular", gstin: " 32abcde1234f1z5 " };

it.each(["abc123", "https://abc123", "localhost", "http://localhost:3000", "127.0.0.1", "https://[::1]",
  "example..com", "-example.com", "example-.com", "example.c", "example.123", "bad_domain.com", "ftp://example.com", "https://user:pass@example.com"])("rejects websites without a valid full domain: %s", (value) => {
  expect(website.safeParse(value).success).toBe(false);
});

it.each([
  ["", ""], ["  example.com  ", "https://example.com"], ["www.example.co.in", "https://www.example.co.in"],
  ["https://shop.example.com/path?q=1#section", "https://shop.example.com/path?q=1#section"],
  ["http://example.com", "http://example.com"], ["example.com:8080/path", "https://example.com:8080/path"],
])("normalizes full-domain websites: %s", (input, expected) => {
  expect(website.parse(input)).toBe(expected);
});

it("shows an inline website error for the reported incomplete domain and clears it after correction", async () => {
  const submit = vi.fn();
  render(<CompanyForm creating initialValues={{ ...createValues, website: "abc123" }} onSubmit={submit} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Create company" }));
  expect(await screen.findByText("Enter a full domain such as example.com, using HTTP or HTTPS.")).toBeInTheDocument();
  expect(submit).not.toHaveBeenCalled();
  await user.clear(screen.getByRole("textbox", { name: "Website" }));
  await user.type(screen.getByRole("textbox", { name: "Website" }), "example.com");
  await user.click(screen.getByRole("button", { name: "Create company" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0].website).toBe("https://example.com");
});

it("renders finalized business types, mandatory address fields, and fixed disabled locations", () => {
  render(<CompanyForm creating onSubmit={vi.fn()} />);
  expect(screen.getByRole("combobox", { name: /business type/i })).toHaveValue("");
  expect(within(screen.getByRole("combobox", { name: /business type/i })).getAllByRole("option").map((o) => o.value)).toEqual(["", ...BUSINESS_TYPES]);
  expect(screen.queryByLabelText(/^Logo(?: \*)?$/)).not.toBeInTheDocument();
  for (const label of ["Address line", "City", "PIN code"]) expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeRequired();
  expect(screen.getByLabelText(/^State(?: \*)?$/)).toBeDisabled();
  expect(screen.getByLabelText(/^State(?: \*)?$/)).toHaveValue("Kerala");
  expect(screen.getByLabelText(/^Country(?: \*)?$/)).toBeDisabled();
  expect(screen.getByRole("checkbox", { name: "Same as company address" })).toBeChecked();
  expect(screen.queryByLabelText(/^GSTIN(?: \*)?$/)).not.toBeInTheDocument();
});

it.each([
  { company_name: " " }, { company_name: "x".repeat(121) }, { phone: "1111111111" }, { phone: "+1 9876543210" },
  { email: "invalid" }, { email: `${"a".repeat(250)}@x.com` }, { website: "ftp://example.com" },
  { website: "https://" }, { website: "x".repeat(2049) }, { business_type: "Retail" },
  { address: { ...address, line: "" } }, { address: { ...address, city: "x".repeat(101) } },
  { address: { ...address, pincode: "082001" } }, { address: { ...address, pincode: 682001 } },
  { address: { ...address, state: "Tamil Nadu" } }, { address: { ...address, country: "USA" } },
])("rejects invalid Company fields %j", (updates) => {
  expect(companySchema.safeParse({ ...company, ...updates }).success).toBe(false);
});

it("normalizes API payloads, copies the latest company address, and excludes form-only fields", async () => {
  const submit = vi.fn();
  render(<CompanyForm creating initialValues={createValues} onSubmit={submit} />);
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText(/^City(?: \*)?$/));
  await user.type(screen.getByLabelText(/^City(?: \*)?$/), "Thrissur");
  await user.click(screen.getByRole("button", { name: "Create company" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  const payload = submit.mock.calls[0][0];
  expect(payload).toMatchObject({ company_name: "Asha Store", phone: "9876543210", email: "store@example.com", website: "https://example.com",
    address: { line: "Company Road", city: "Thrissur", pincode: "682001", state: "kerala", country: "india" } });
  expect(payload.main_branch.address).toEqual(payload.address);
  expect(payload).not.toHaveProperty("same_as_company_address");
  expect(payload).not.toHaveProperty("logo");
  expect(payload.main_branch).toMatchObject({ gst_registration_type: "unregistered", gstin: "" });
});

it("validates a separate Main Branch address only when the checkbox is unchecked", async () => {
  const submit = vi.fn();
  render(<CompanyForm creating initialValues={createValues} onSubmit={submit} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "Create company" }));
  expect(await screen.findByText("Address line is required.")).toBeInTheDocument();
  expect(submit).not.toHaveBeenCalled();
  await user.type(screen.getAllByLabelText(/^Address line(?: \*)?$/)[1], "Branch Road");
  await user.type(screen.getAllByLabelText(/^City(?: \*)?$/)[1], "Aluva");
  await user.type(screen.getAllByLabelText(/^PIN code(?: \*)?$/)[1], "683101");
  await user.click(screen.getByRole("button", { name: "Create company" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0].main_branch.address).toEqual({ line: "Branch Road", city: "Aluva", pincode: "683101", state: "kerala", country: "india" });
  expect(submit.mock.calls[0][0].address.line).toBe("Company Road");
});

it("shows inline validation with accessible associations", async () => {
  render(<BranchForm onSubmit={vi.fn()} />);
  await userEvent.setup().click(screen.getByRole("button", { name: "Save branch" }));
  expect(await screen.findByText("Branch name is required.")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Branch name(?: \*)?$/)).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByLabelText(/^Branch name(?: \*)?$/)).toHaveAccessibleDescription("Branch name is required.");
});

it.each(["regular", "composition"])("requires Kerala GSTIN for %s and normalizes it", (type) => {
  expect(branchSchema.safeParse({ ...branch, gst_registration_type: type, gstin: "" }).success).toBe(false);
  expect(branchSchema.safeParse({ ...branch, gst_registration_type: type, gstin: "29ABCDE1234F1Z5" }).success).toBe(false);
  expect(branchSchema.parse({ ...branch, gst_registration_type: type }).gstin).toBe("32ABCDE1234F1Z5");
  expect(createCompanySchema.safeParse({ ...createValues, main_branch: { gst_registration_type: type, gstin: "" } }).success).toBe(false);
});

it("clears hidden GSTIN for Unregistered and does not restore it when switching back", async () => {
  const submit = vi.fn();
  render(<BranchForm initialValues={branch} onSubmit={submit} />);
  const user = userEvent.setup();
  await user.selectOptions(screen.getByLabelText(/^GST Registration Type(?: \*)?$/), "unregistered");
  expect(screen.queryByLabelText(/^GSTIN(?: \*)?$/)).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText(/^GST Registration Type(?: \*)?$/), "composition");
  expect(screen.getByLabelText(/^GSTIN(?: \*)?$/)).toHaveValue("");
  await user.click(screen.getByRole("button", { name: "Save branch" }));
  expect(await screen.findByText("GSTIN is required.")).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText(/^GST Registration Type(?: \*)?$/), "unregistered");
  await user.click(screen.getByRole("button", { name: "Save branch" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0]).toMatchObject({ phone: "4842345678", email: "branch@example.com", gstin: "", gst_registration_type: "unregistered",
    address: { state: "kerala", country: "india" } });
});

it("uses edit defaults without sending record metadata, logo, or immutable branch codes and resets on record change", async () => {
  const submit = vi.fn();
  const values = branchFormValues({ ...branch, _id: "branch-1", branch_code: "BR002", is_default: true });
  const view = render(<BranchForm initialValues={values} onSubmit={submit} />);
  expect(screen.getByLabelText(/^GST Registration Type(?: \*)?$/)).toHaveValue("regular");
  expect(screen.getByLabelText(/^GSTIN(?: \*)?$/)).toHaveValue(branch.gstin);
  expect(screen.queryByLabelText(/^Branch code(?: \*)?$/)).not.toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "Save branch" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0]).not.toHaveProperty("branch_code");
  expect(submit.mock.calls[0][0]).not.toHaveProperty("_id");
  view.rerender(<BranchForm initialValues={branchFormValues({ ...branch, branch_name: "South", gstin: "", gst_registration_type: "unregistered", address: { ...address, city: "Aluva" } })} onSubmit={submit} />);
  await waitFor(() => expect(screen.getByLabelText(/^Branch name(?: \*)?$/)).toHaveValue("South"));
  expect(screen.getByLabelText(/^City(?: \*)?$/)).toHaveValue("Aluva");
  expect(screen.queryByLabelText(/^GSTIN(?: \*)?$/)).not.toBeInTheDocument();
  view.unmount();
  render(<CompanyForm initialValues={companyFormValues({ ...company, _id: "company-1", logo: "existing-logo", role: "admin" })} onSubmit={submit} />);
  expect(screen.getByLabelText(/^Website(?: \*)?$/)).toHaveValue("example.com");
  await userEvent.setup().click(screen.getByRole("button", { name: "Save company" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(2));
  expect(submit.mock.calls[1][0]).not.toHaveProperty("logo");
  expect(submit.mock.calls[1][0]).not.toHaveProperty("main_branch");
});

it("prevents duplicate submissions and retains API errors and pending controls", async () => {
  let finish;
  const submit = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
  const { container, rerender } = render(<BranchForm initialValues={branch} onSubmit={submit} />);
  fireEvent.submit(container.querySelector("form"));
  fireEvent.submit(container.querySelector("form"));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  finish();
  await waitFor(() => expect(screen.getByRole("button", { name: "Save branch" })).toBeEnabled());
  rerender(<BranchForm initialValues={branch} pending error="A record with that company-specific value already exists" onSubmit={submit} />);
  expect(screen.getByRole("alert")).toHaveTextContent("company-specific");
  expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
});
