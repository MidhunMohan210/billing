import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CloudLoader } from "@/components/common/CloudLoader";
import AppRoutes from "@/routes/AppRoutes";
import workspaceReducer from "@/redux/slices/workspaceSlice";
import { fetchCompanies } from "@/api/companyApi";
import { fetchBranches } from "@/api/branchApi";
import { branchKeys } from "@/queries/branchQueries";
import { companyKeys } from "@/queries/companyQueries";

vi.mock("@/api/companyApi", () => ({ fetchCompanies: vi.fn(), createCompany: vi.fn(), updateCompany: vi.fn(), setCompanyStatus: vi.fn() }));
vi.mock("@/api/branchApi", () => ({ fetchBranches: vi.fn(), createBranch: vi.fn(), updateBranch: vi.fn(), setBranchStatus: vi.fn(), setDefaultBranch: vi.fn() }));

const companies = [
  { _id: "company-a", company_name: "Acme", is_active: true, role: "admin" },
  { _id: "company-b", company_name: "Beta", is_active: true, role: "admin" },
];
const mainBranch = { _id: "branch-a", branch_name: "Main Branch", is_default: true, is_active: true };
const betaBranch = { _id: "branch-b", branch_name: "Beta Branch", is_default: true, is_active: true };
let client;
let store;

beforeEach(() => {
  vi.resetAllMocks();
  fetchCompanies.mockResolvedValue({ companies, can_create_company: true });
  fetchBranches.mockImplementation(async (id) => id === "company-a" ? [mainBranch] : [betaBranch]);
});
afterEach(() => {
  vi.useRealTimers();
  client?.clear();
});

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

async function mount() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(companyKeys.all, { companies, can_create_company: true });
  client.setQueryData(branchKeys.forCompany("company-a"), [mainBranch]);
  store = configureStore({ reducer: { workspace: workspaceReducer }, preloadedState: {
    workspace: { selectedCompanyId: "company-a", selectedBranchId: "branch-a" },
  } });
  const view = render(<Provider store={store}><QueryClientProvider client={client}>
    <MemoryRouter initialEntries={["/dashboard/masters/branch"]}>
      <AppRoutes isAuthenticated user={{ name: "Asha" }} onLogout={vi.fn()} />
    </MemoryRouter>
  </QueryClientProvider></Provider>);
  await screen.findByRole("heading", { name: "Branches" });
  return view;
}

async function chooseDestination(companyName = "Beta", branchName = "Beta Branch") {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Switch workspace" }));
  await user.click(screen.getByRole("button", { name: companyName, exact: true }));
  await user.click(screen.getByRole("button", { name: "Select Branch" }));
  await user.click(await screen.findByRole("button", { name: branchName, exact: true }));
}

async function startSwitch() {
  vi.useFakeTimers();
  const button = screen.getByRole("button", { name: "Switch Workspace", exact: true });
  await act(async () => { fireEvent.click(button); fireEvent.click(button); });
}

it("gives each Cloud Loader instance unique SVG IDs and internal references", () => {
  const { container } = render(<><CloudLoader /><CloudLoader /></>);
  const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
  expect(ids).toHaveLength(6);
  expect(new Set(ids).size).toBe(ids.length);
  for (const svg of container.querySelectorAll("svg")) {
    const localIds = [...svg.querySelectorAll("[id]")].map((el) => el.id);
    for (const element of svg.querySelectorAll("[mask], [filter]")) {
      const reference = element.getAttribute("mask") ?? element.getAttribute("filter");
      expect(localIds).toContain(reference.slice(5, -1));
    }
  }
});

it("keeps the loader visible for 1200ms after a fast transition and prevents interaction", async () => {
  await mount();
  await chooseDestination();
  const destination = deferred();
  fetchBranches.mockReturnValueOnce(destination.promise);
  await startSwitch();
  expect(fetchBranches.mock.calls.filter(([id]) => id === "company-b")).toHaveLength(2);
  await act(async () => destination.resolve([betaBranch]));
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveAccessibleName("Switching workspace");
  expect(within(dialog).getByText("Beta")).toBeInTheDocument();
  expect(within(dialog).getByText("Beta Branch")).toBeInTheDocument();
  expect(within(dialog).getByText("Preparing your workspace...")).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Masters" }).closest("[inert]")).not.toBeNull();
  expect(document.activeElement).toBe(dialog);
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.mouseDown(dialog.parentElement);
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Switching workspace");
  await act(async () => vi.advanceTimersByTimeAsync(1199));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Switching workspace");
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("row", { name: /Beta Branch/ })).toBeInTheDocument();
  expect(screen.queryByRole("row", { name: /Main Branch/ })).not.toBeInTheDocument();
  expect(store.getState().workspace).toEqual({ selectedCompanyId: "company-b", selectedBranchId: "branch-b" });
});

it("waits beyond 1200ms for destination data and cancels old workspace requests before committing", async () => {
  await mount();
  const oldRequest = deferred();
  const oldResult = client.fetchQuery({ queryKey: [...branchKeys.workspaceData, "company-a", "branch-a"], queryFn: () => oldRequest.promise }).catch(() => {});
  await chooseDestination();
  const destination = deferred();
  fetchBranches.mockReturnValueOnce(destination.promise);
  await startSwitch();
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Switching workspace");
  expect(store.getState().workspace.selectedCompanyId).toBe("company-a");
  await act(async () => destination.resolve([betaBranch]));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await act(async () => { oldRequest.resolve({ oldWorkspace: true }); await oldResult; });
  expect(client.getQueriesData({ queryKey: branchKeys.workspaceData })).toEqual([]);
  expect(screen.getByRole("row", { name: /Beta Branch/ })).toBeInTheDocument();
});

it("retains the original workspace on failure, respects minimum duration, and allows retry", async () => {
  await mount();
  await chooseDestination();
  fetchBranches.mockRejectedValueOnce(new Error("Offline"));
  await startSwitch();
  await act(async () => vi.advanceTimersByTimeAsync(1199));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Switching workspace");
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(screen.getByRole("alert")).toHaveTextContent("Could not switch workspace. Please try again.");
  expect(store.getState().workspace).toEqual({ selectedCompanyId: "company-a", selectedBranchId: "branch-a" });
  expect(screen.getByRole("row", { name: /Main Branch/ })).toBeInTheDocument();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Switch Workspace", exact: true })));
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(store.getState().workspace.selectedCompanyId).toBe("company-b");
});

it("rejects a destination branch that became inactive after selection", async () => {
  await mount();
  await chooseDestination();
  fetchBranches.mockResolvedValueOnce([{ ...betaBranch, is_active: false }]);
  await startSwitch();
  expect(within(screen.getByRole("dialog")).getByText("Beta Branch")).toBeInTheDocument();
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(screen.getByRole("alert")).toHaveTextContent("Could not switch workspace");
  expect(store.getState().workspace.selectedCompanyId).toBe("company-a");
});

it("does not start a transition for the already active workspace", async () => {
  await mount();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Switch workspace" }));
  await user.click(screen.getByRole("button", { name: "Select Branch" }));
  const button = await screen.findByRole("button", { name: "Switch Workspace", exact: true });
  expect(button).toBeDisabled();
  await user.click(button);
  expect(screen.queryByRole("heading", { name: "Switching workspace" })).not.toBeInTheDocument();
  expect(document.querySelector(".rb-cloud-loader")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("supports switching branches within the selected company", async () => {
  const secondBranch = { ...mainBranch, _id: "branch-a2", branch_name: "Second Branch", is_default: false };
  fetchBranches.mockResolvedValue([mainBranch, secondBranch]);
  await mount();
  await chooseDestination(/Acme/, "Second Branch");
  await startSwitch();
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(store.getState().workspace).toEqual({ selectedCompanyId: "company-a", selectedBranchId: "branch-a2" });
});

it("does not commit a late transition after the dashboard unmounts", async () => {
  const view = await mount();
  await chooseDestination();
  const destination = deferred();
  fetchBranches.mockReturnValueOnce(destination.promise);
  await startSwitch();
  view.unmount();
  await act(async () => { destination.resolve([betaBranch]); await vi.advanceTimersByTimeAsync(1200); });
  expect(store.getState().workspace).toEqual({ selectedCompanyId: "company-a", selectedBranchId: "branch-a" });
});
