import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { beforeEach, expect, it, vi } from "vitest";
import CompanyMaster from "@/pages/masters/CompanyMaster";
import BranchMaster from "@/pages/masters/BranchMaster";
import CreateCompany from "@/pages/onboarding/CreateCompany";
import workspaceReducer from "@/redux/slices/workspaceSlice";
import { createCompany, updateCompany } from "@/api/companyApi";
import { updateBranch } from "@/api/branchApi";

vi.mock("@/api/companyApi", () => ({ createCompany: vi.fn(), updateCompany: vi.fn(), fetchCompanies: vi.fn(), setCompanyStatus: vi.fn() }));
vi.mock("@/api/branchApi", () => ({ createBranch: vi.fn(), updateBranch: vi.fn(), fetchBranches: vi.fn(), setBranchStatus: vi.fn(), setDefaultBranch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
const address = { line: "Market Road", city: "Kochi", pincode: "682001", state: "kerala", country: "india" };
const company = { _id: "company-1", company_name: "Asha Store", business_type: "General Retail", phone: "9876543210", email: "", website: "", address, role: "admin", is_active: true };
function mount(element) {
  const store = configureStore({ reducer: { workspace: workspaceReducer } });
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } });
  render(<Provider store={store}><QueryClientProvider client={client}>{element}</QueryClientProvider></Provider>);
  return store;
}

it("submits Company edits through the existing mutation and resets when reopened", async () => {
  updateCompany.mockResolvedValue({ company });
  mount(<CompanyMaster companies={[company]} canCreateCompany />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Edit" }));
  const dialog = screen.getByRole("dialog");
  await user.type(within(dialog).getByRole("textbox", { name: "City" }), " changed");
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(screen.getByRole("textbox", { name: "City" })).toHaveValue("Kochi");
  await user.click(screen.getByRole("button", { name: "Save company" }));
  await waitFor(() => expect(updateCompany).toHaveBeenCalledWith({ companyId: "company-1", payload: {
    company_name: "Asha Store", business_type: "General Retail", phone: "9876543210", email: "", website: "", address,
  } }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

it("keeps backend branch codes in the table while submitting code-free nested Branch edits", async () => {
  const branch = { _id: "branch-1", branch_name: "Main Branch", branch_code: "BR001", phone: "9876543210", email: "", address,
    gst_registration_type: "unregistered", gstin: "", is_default: true, is_active: true };
  updateBranch.mockResolvedValue({ branch });
  mount(<BranchMaster selectedCompany={company} branches={[branch]} selectedBranchId="branch-1" />);
  expect(screen.getByText("BR001")).toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(within(screen.getByRole("dialog")).queryByRole("textbox", { name: "Branch code" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Save branch" }));
  await waitFor(() => expect(updateBranch).toHaveBeenCalledWith({ companyId: "company-1", branchId: "branch-1", payload: {
    branch_name: "Main Branch", phone: "9876543210", email: "", address, gst_registration_type: "unregistered", gstin: "",
  } }));
});

it("creates Company and Main Branch from onboarding and preserves Redux workspace selection", async () => {
  createCompany.mockResolvedValue({ company, main_branch: { _id: "branch-1", branch_code: "BR001" } });
  const store = mount(<CreateCompany user={{ name: "Owner" }} onLogout={vi.fn()} canCreateCompany />);
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Company name" }), " Asha Store ");
  await user.selectOptions(screen.getByRole("combobox", { name: "Business type" }), "General Retail");
  await user.type(screen.getByRole("textbox", { name: "Phone / Main Branch phone" }), "9876543210");
  await user.type(screen.getByRole("textbox", { name: "Address line" }), "Market Road");
  await user.type(screen.getByRole("textbox", { name: "City" }), "Kochi");
  await user.type(screen.getByRole("textbox", { name: "PIN code" }), "682001");
  await user.selectOptions(screen.getByLabelText("GST Registration Type"), "regular");
  await user.type(screen.getByRole("textbox", { name: "GSTIN" }), "32abcde1234f1z5");
  await user.click(screen.getByRole("button", { name: "Create company and Main Branch" }));
  await waitFor(() => expect(createCompany.mock.calls[0]?.[0]).toEqual({ company_name: "Asha Store", business_type: "General Retail",
    phone: "9876543210", email: "", website: "", address,
    main_branch: { address, gst_registration_type: "regular", gstin: "32ABCDE1234F1Z5" },
  }));
  await waitFor(() => expect(store.getState().workspace).toEqual({ selectedCompanyId: "company-1", selectedBranchId: "branch-1" }));
});

it("retains read-only authorization on Company, Branch, and onboarding screens", () => {
  mount(<><CompanyMaster companies={[{ ...company, role: "user" }]} canCreateCompany={false} />
    <BranchMaster selectedCompany={{ ...company, role: "user" }} branches={[]} />
    <CreateCompany user={{ name: "Member" }} onLogout={vi.fn()} canCreateCompany={false} /></>);
  expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create company" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create branch" })).not.toBeInTheDocument();
  expect(screen.getByText(/You do not have permission to create a company/)).toBeInTheDocument();
});
