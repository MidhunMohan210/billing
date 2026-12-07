import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toast, Toaster } from "sonner";
import CompanyMaster from "@/pages/masters/CompanyMaster";
import BranchMaster from "@/pages/masters/BranchMaster";
import workspaceReducer, { setSelectedBranchId, setSelectedCompanyId } from "@/redux/slices/workspaceSlice";
import { setCompanyStatus, updateCompany } from "@/api/companyApi";
import { setBranchStatus, setDefaultBranch, updateBranch } from "@/api/branchApi";

vi.mock("@/api/companyApi", () => ({ createCompany: vi.fn(), updateCompany: vi.fn(), fetchCompanies: vi.fn(), setCompanyStatus: vi.fn() }));
vi.mock("@/api/branchApi", () => ({ createBranch: vi.fn(), updateBranch: vi.fn(), fetchBranches: vi.fn(), setBranchStatus: vi.fn(), setDefaultBranch: vi.fn() }));

beforeEach(() => vi.resetAllMocks());
afterEach(() => toast.dismiss());

const address = { line: "Market Road", city: "Kochi", pincode: "682001", state: "kerala", country: "india" };
const company = { _id: "company-1", company_name: "Selected Company", business_type: "General Retail", phone: "9876543210", address, role: "admin", is_active: true };
const otherCompany = { ...company, _id: "company-2", company_name: "Other Company" };
const branch = { _id: "branch-1", branch_name: "Selected Branch", phone: "9876543210", address, gst_registration_type: "unregistered", is_active: true, is_default: false };
const otherBranch = { ...branch, _id: "branch-2", branch_name: "Other Branch" };
const defaultBranch = { ...branch, _id: "branch-3", branch_name: "Main Branch", is_default: true };

function mount(element) {
  const workspace = { selectedCompanyId: company._id, selectedBranchId: branch._id };
  const store = configureStore({ reducer: { workspace: workspaceReducer }, preloadedState: { workspace } });
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } });
  render(<Provider store={store}><QueryClientProvider client={client}>{element}<Toaster visibleToasts={1} /></QueryClientProvider></Provider>);
  return store;
}

async function openAction(user, name, action = "Deactivate") {
  await user.click(screen.getByRole("button", { name: `More actions for ${name}` }));
  return screen.getByRole("menuitem", { name: action });
}

it("disables selected Company deactivation with a switch-first tooltip and allows another Company", async () => {
  setCompanyStatus.mockResolvedValue({ company: { ...otherCompany, is_active: false } });
  const store = mount(<CompanyMaster companies={[company, otherCompany]} canCreateCompany />);
  const user = userEvent.setup();
  const selectedAction = await openAction(user, company.company_name);
  expect(selectedAction).toBeDisabled();
  expect(selectedAction).toHaveAttribute("title", "Switch to another company before deactivating this company");
  await user.click(selectedAction);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(setCompanyStatus).not.toHaveBeenCalled();

  await user.click(await openAction(user, otherCompany.company_name));
  await user.click(screen.getByRole("button", { name: "Deactivate company" }));
  await waitFor(() => expect(setCompanyStatus).toHaveBeenCalledExactlyOnceWith({ companyId: otherCompany._id, is_active: false }));
  await screen.findByText("Company deactivated.");
  expect(store.getState().workspace).toEqual({ selectedCompanyId: company._id, selectedBranchId: branch._id });
});

it("disables selected Branch deactivation using Redux even when the supplied prop differs, and allows another Branch", async () => {
  setBranchStatus.mockResolvedValue({ branch: { ...otherBranch, is_active: false } });
  const store = mount(<BranchMaster selectedCompany={company} branches={[branch, otherBranch, defaultBranch]} selectedBranchId={otherBranch._id} />);
  const user = userEvent.setup();
  const selectedAction = await openAction(user, branch.branch_name);
  expect(selectedAction).toBeDisabled();
  expect(selectedAction).toHaveAttribute("title", "Switch to another branch before deactivating this branch");
  await user.click(selectedAction);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(setBranchStatus).not.toHaveBeenCalled();

  await user.click(await openAction(user, otherBranch.branch_name));
  await user.click(screen.getByRole("button", { name: "Deactivate branch" }));
  await waitFor(() => expect(setBranchStatus).toHaveBeenCalledExactlyOnceWith({ companyId: company._id, branchId: otherBranch._id, is_active: false }));
  await screen.findByText("Branch deactivated.");
  expect(store.getState().workspace).toEqual({ selectedCompanyId: company._id, selectedBranchId: branch._id });
});

it("replaces the existing success toast when another master action succeeds", async () => {
  setCompanyStatus.mockResolvedValue({ company: { ...otherCompany, is_active: false } });
  setBranchStatus.mockResolvedValue({ branch: { ...otherBranch, is_active: false } });
  mount(<>
    <CompanyMaster companies={[company, otherCompany]} canCreateCompany />
    <BranchMaster selectedCompany={company} branches={[branch, otherBranch, defaultBranch]} />
  </>);
  const user = userEvent.setup();
  await user.click(await openAction(user, otherCompany.company_name));
  await user.click(screen.getByRole("button", { name: "Deactivate company" }));
  await screen.findByText("Company deactivated.");
  await user.click(await openAction(user, otherBranch.branch_name));
  await user.click(screen.getByRole("button", { name: "Deactivate branch" }));
  await screen.findByText("Branch deactivated.");
  expect(screen.queryByText("Company deactivated.")).not.toBeInTheDocument();
  expect(document.querySelectorAll("[data-sonner-toast]")).toHaveLength(1);
  await user.hover(screen.getByText("Branch deactivated."));
  expect(document.querySelectorAll("[data-sonner-toast]")).toHaveLength(1);
});

it("guards Company confirmation if that Company becomes selected while the dialog is open", async () => {
  const store = mount(<CompanyMaster companies={[company, otherCompany]} canCreateCompany />);
  const user = userEvent.setup();
  await user.click(await openAction(user, otherCompany.company_name));
  act(() => store.dispatch(setSelectedCompanyId(otherCompany._id)));
  await user.click(screen.getByRole("button", { name: "Deactivate company" }));
  expect(setCompanyStatus).not.toHaveBeenCalled();
  act(() => store.dispatch(setSelectedCompanyId(company._id)));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(await openAction(user, otherCompany.company_name)).toBeEnabled();
});

it("guards Branch confirmation if that Branch becomes selected while the dialog is open", async () => {
  const store = mount(<BranchMaster selectedCompany={company} branches={[branch, otherBranch, defaultBranch]} />);
  const user = userEvent.setup();
  await user.click(await openAction(user, otherBranch.branch_name));
  act(() => store.dispatch(setSelectedBranchId(otherBranch._id)));
  await user.click(screen.getByRole("button", { name: "Deactivate branch" }));
  expect(setBranchStatus).not.toHaveBeenCalled();
  act(() => store.dispatch(setSelectedBranchId(branch._id)));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(await openAction(user, otherBranch.branch_name)).toBeEnabled();
});

it("preserves the default Branch deactivation restriction when another Branch is selected", async () => {
  mount(<BranchMaster selectedCompany={company} branches={[branch, defaultBranch]} />);
  const action = await openAction(userEvent.setup(), defaultBranch.branch_name);
  expect(action).toBeDisabled();
  expect(action).toHaveAttribute("title", "Change the default branch before deactivating it");
});

it("preserves the last active Branch deactivation restriction", async () => {
  mount(<BranchMaster selectedCompany={company} branches={[otherBranch]} />);
  const action = await openAction(userEvent.setup(), otherBranch.branch_name);
  expect(action).toBeDisabled();
  expect(action).toHaveAttribute("title", "The last active branch cannot be deactivated");
});

it("changes the default Branch through the action menu and preserves workspace selection behavior", async () => {
  setDefaultBranch.mockResolvedValue({ branch: otherBranch });
  const store = mount(<BranchMaster selectedCompany={company} branches={[branch, otherBranch, defaultBranch]} />);
  const user = userEvent.setup();
  await openAction(user, otherBranch.branch_name);
  expect(screen.queryByRole("button", { name: "Make default" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("menuitem", { name: "Make default" }));
  await user.click(screen.getByRole("button", { name: "Change default branch" }));
  await waitFor(() => expect(setDefaultBranch).toHaveBeenCalledExactlyOnceWith({ companyId: company._id, branchId: otherBranch._id }));
  await waitFor(() => expect(store.getState().workspace.selectedBranchId).toBe(otherBranch._id));
});

it("keeps Make default visible but disabled for inactive and default Branches", async () => {
  mount(<BranchMaster selectedCompany={company} branches={[{ ...branch, is_active: false }, defaultBranch]} />);
  const user = userEvent.setup();
  await openAction(user, branch.branch_name, "Reactivate");
  expect(screen.getByRole("menuitem", { name: "Make default" })).toBeDisabled();
  expect(screen.getByRole("menuitem", { name: "Make default" })).toHaveAttribute("title", "Reactivate the branch before making it default");
  await openAction(user, defaultBranch.branch_name);
  expect(screen.getByRole("menuitem", { name: "Make default" })).toBeDisabled();
  expect(screen.getByRole("menuitem", { name: "Make default" })).toHaveAttribute("title", "This branch is already the default");
  await user.click(screen.getByRole("menuitem", { name: "Make default" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(setDefaultBranch).not.toHaveBeenCalled();
});

it("keeps Edit visible but disabled for an inactive Company", async () => {
  mount(<CompanyMaster companies={[{ ...otherCompany, is_active: false }]} canCreateCompany />);
  const edit = screen.getByRole("button", { name: "Edit" });
  expect(edit).toBeDisabled();
  expect(edit).toHaveAttribute("title", "Reactivate the company before editing it");
  await userEvent.setup().click(edit);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("disables editing the selected Company, guards an open editor, and allows editing after switching away", async () => {
  updateCompany.mockResolvedValue({ company: otherCompany });
  const store = mount(<CompanyMaster companies={[company, otherCompany]} canCreateCompany />);
  const user = userEvent.setup();
  const selectedEdit = within(screen.getByRole("row", { name: /Selected Company/ })).getByRole("button", { name: "Edit" });
  expect(selectedEdit).toBeDisabled();
  expect(selectedEdit).toHaveAttribute("title", "Switch to another company before editing this company");
  await user.click(selectedEdit);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(within(screen.getByRole("row", { name: /Other Company/ })).getByRole("button", { name: "Edit" }));
  act(() => store.dispatch(setSelectedCompanyId(otherCompany._id)));
  expect(screen.getByRole("alert")).toHaveTextContent("Switch to another company before editing this company");
  await user.click(screen.getByRole("button", { name: "Save company" }));
  expect(updateCompany).not.toHaveBeenCalled();
  act(() => store.dispatch(setSelectedCompanyId(company._id)));
  await user.click(screen.getByRole("button", { name: "Save company" }));
  await waitFor(() => expect(updateCompany).toHaveBeenCalledOnce());
  expect(updateCompany.mock.calls[0][0].companyId).toBe(otherCompany._id);
});

it("disables editing the selected Branch, guards an open editor, and allows editing after switching away", async () => {
  updateBranch.mockResolvedValue({ branch: otherBranch });
  const store = mount(<BranchMaster selectedCompany={company} branches={[branch, otherBranch]} />);
  const user = userEvent.setup();
  const selectedEdit = within(screen.getByRole("row", { name: /Selected Branch/ })).getByRole("button", { name: "Edit" });
  expect(selectedEdit).toBeDisabled();
  expect(selectedEdit).toHaveAttribute("title", "Switch to another branch before editing this branch");
  await user.click(selectedEdit);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(within(screen.getByRole("row", { name: /Other Branch/ })).getByRole("button", { name: "Edit" }));
  act(() => store.dispatch(setSelectedBranchId(otherBranch._id)));
  expect(screen.getByRole("alert")).toHaveTextContent("Switch to another branch before editing this branch");
  await user.click(screen.getByRole("button", { name: "Save branch" }));
  expect(updateBranch).not.toHaveBeenCalled();
  act(() => store.dispatch(setSelectedBranchId(branch._id)));
  await user.click(screen.getByRole("button", { name: "Save branch" }));
  await waitFor(() => expect(updateBranch).toHaveBeenCalledOnce());
  expect(updateBranch.mock.calls[0][0]).toMatchObject({ companyId: company._id, branchId: otherBranch._id });
});

it("allows reactivation of an inactive Company whose ID is selected", async () => {
  setCompanyStatus.mockResolvedValue({ company });
  mount(<CompanyMaster companies={[{ ...company, is_active: false }]} canCreateCompany />);
  const user = userEvent.setup();
  await user.click(await openAction(user, company.company_name, "Reactivate"));
  await user.click(screen.getByRole("button", { name: "Reactivate company" }));
  await waitFor(() => expect(setCompanyStatus).toHaveBeenCalledExactlyOnceWith({ companyId: company._id, is_active: true }));
});

it("allows reactivation of an inactive default Branch whose ID is selected", async () => {
  setBranchStatus.mockResolvedValue({ branch });
  mount(<BranchMaster selectedCompany={company} branches={[{ ...branch, is_active: false, is_default: true }]} />);
  const user = userEvent.setup();
  await user.click(await openAction(user, branch.branch_name, "Reactivate"));
  await user.click(screen.getByRole("button", { name: "Reactivate branch" }));
  await waitFor(() => expect(setBranchStatus).toHaveBeenCalledExactlyOnceWith({ companyId: company._id, branchId: branch._id, is_active: true }));
});
