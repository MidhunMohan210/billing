import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AppRoutes from "@/routes/AppRoutes";
import { PageLoader } from "@/components/common/PageLoader";
import { PageError } from "@/components/common/PageError";
import workspaceReducer from "@/redux/slices/workspaceSlice";
import { fetchCompanies } from "@/api/companyApi";
import { fetchBranches } from "@/api/branchApi";
import { companyKeys } from "@/queries/companyQueries";
import { branchKeys } from "@/queries/branchQueries";

vi.mock("@/api/companyApi", () => ({ fetchCompanies: vi.fn(), createCompany: vi.fn(), updateCompany: vi.fn(), setCompanyStatus: vi.fn() }));
vi.mock("@/api/branchApi", () => ({ fetchBranches: vi.fn(), createBranch: vi.fn(), updateBranch: vi.fn(), setBranchStatus: vi.fn(), setDefaultBranch: vi.fn() }));

const company = { _id: "company-1", company_name: "Asha Store", role: "admin", is_active: true };
const branches = [{ _id: "branch-1", branch_name: "Main Branch", is_active: true, is_default: true }];
const companyData = { companies: [company], can_create_company: true };
let client;

beforeEach(() => {
  vi.resetAllMocks();
  fetchCompanies.mockResolvedValue(companyData);
  fetchBranches.mockResolvedValue(branches);
});
afterEach(() => client?.clear());

function mount(master, { cachedCompanies = false } = {}) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (cachedCompanies) client.setQueryData(companyKeys.all, companyData);
  const store = configureStore({ reducer: { workspace: workspaceReducer }, preloadedState: {
    workspace: { selectedCompanyId: company._id, selectedBranchId: branches[0]._id },
  } });
  render(<Provider store={store}><QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[`/dashboard/masters/${master}`]}>
      <AppRoutes isAuthenticated user={{ name: "Asha" }} onLogout={vi.fn()} />
    </MemoryRouter>
  </QueryClientProvider></Provider>);
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

it("supports an accessible loader with or without a visible message", () => {
  const { rerender } = render(<PageLoader />);
  expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  rerender(<PageLoader message="Loading companies…" />);
  expect(screen.getByRole("status", { name: "Loading companies…" })).toHaveTextContent("Loading companies…");
});

it("supports customizable error text and retry", async () => {
  const retry = vi.fn();
  render(<PageError title="Could not load records" description="Please retry the request." onRetry={retry} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Could not load records");
  expect(screen.getByText("Please retry the request.")).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledOnce();
});

it.each(["company", "branch"])("keeps the shell visible during the initial company fetch on %s", async (master) => {
  const request = deferred();
  fetchCompanies.mockReturnValue(request.promise);
  mount(master);
  expect(screen.getByRole("status", { name: "Loading companies…" })).toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "Main modules" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Masters" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Switch workspace" })).toBeInTheDocument();
  await act(async () => request.resolve(companyData));
  expect(await screen.findByRole("heading", { name: master === "company" ? "Companies" : "Branches" })).toBeInTheDocument();
});

it("shows initial Company fetch errors inside the shell and retries the existing query", async () => {
  fetchCompanies.mockRejectedValueOnce({ response: { data: { message: "Company service unavailable" } } });
  mount("company");
  expect(await screen.findByRole("heading", { name: "Could not load companies" })).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("Company service unavailable");
  expect(screen.getByRole("button", { name: "Masters" })).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Companies" })).toBeInTheDocument();
  expect(fetchCompanies).toHaveBeenCalledTimes(2);
});

it("shows the initial Branch loader, then its error and retry state inside the shell", async () => {
  const request = deferred();
  fetchBranches.mockReturnValueOnce(request.promise);
  mount("branch", { cachedCompanies: true });
  expect(screen.getByRole("status", { name: "Loading branches…" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Switch workspace" })).toBeInTheDocument();
  await act(async () => request.reject(new Error("Network unavailable")));
  expect(await screen.findByRole("heading", { name: "Could not load branches" })).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("Check your connection and try again.");
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Branches" })).toBeInTheDocument();
  expect(fetchBranches).toHaveBeenCalledTimes(2);
});

it("keeps the Company Master usable while the independent Branch fetch loads and fails", async () => {
  const request = deferred();
  fetchBranches.mockReturnValueOnce(request.promise);
  mount("company", { cachedCompanies: true });
  expect(await screen.findByRole("heading", { name: "Companies" })).toBeInTheDocument();
  await act(async () => request.reject(new Error("Network unavailable")));
  await waitFor(() => expect(client.getQueryState(branchKeys.forCompany(company._id)).status).toBe("error"));
  expect(screen.getByRole("heading", { name: "Companies" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it.each([
  ["company", "Companies", "company"],
  ["branch", "Branches", "company"],
  ["branch", "Branches", "branch"],
])("preserves %s content through a background %s query refetch and failure (%s)", async (master, heading, query) => {
  mount(master);
  await screen.findByRole("heading", { name: heading });
  const request = deferred();
  const key = query === "company" ? companyKeys.all : branchKeys.forCompany(company._id);
  (query === "company" ? fetchCompanies : fetchBranches).mockReturnValueOnce(request.promise);
  let refetch;
  act(() => { refetch = client.refetchQueries({ queryKey: key, exact: true }); });
  expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await act(async () => { request.reject(new Error("Background request failed")); await refetch; });
  await waitFor(() => expect(client.getQueryState(key).status).toBe("error"));
  expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.getByRole("table")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
