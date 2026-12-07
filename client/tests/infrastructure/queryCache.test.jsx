import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { createBranch, setBranchStatus } from "@/api/branchApi";
import { createCompany, setCompanyStatus } from "@/api/companyApi";
import { branchKeys, useBranchStatusMutation, useSaveBranchMutation } from "@/queries/branchQueries";
import { companyKeys, useCompanyStatusMutation, useCreateCompanyMutation } from "@/queries/companyQueries";

vi.mock("@/api/branchApi", () => ({ createBranch: vi.fn(), setBranchStatus: vi.fn() }));
vi.mock("@/api/companyApi", () => ({
  createCompany: vi.fn(),
  fetchCompanies: vi.fn(),
  setCompanyStatus: vi.fn(),
  updateCompany: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

it("updates only the selected company's branch cache", async () => {
  const queryClient = new QueryClient();
  const firstBranch = { _id: "branch-a", is_active: true };
  const secondBranch = { _id: "branch-b", is_active: true };
  queryClient.setQueryData(branchKeys.forCompany("company-a"), [firstBranch]);
  queryClient.setQueryData(branchKeys.forCompany("company-b"), [secondBranch]);
  setBranchStatus.mockResolvedValue({ branch: { ...firstBranch, is_active: false } });

  const { result } = renderHook(() => useBranchStatusMutation("company-a", () => {}), {
    wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });

  await act(async () => {
    await result.current.mutateAsync({ branchId: "branch-a", isActive: false });
  });

  expect(queryClient.getQueryData(branchKeys.forCompany("company-a"))).toEqual([
    { _id: "branch-a", is_active: false },
  ]);
  expect(queryClient.getQueryData(branchKeys.forCompany("company-b"))).toEqual([secondBranch]);
  expect(queryClient.getQueryState(branchKeys.forCompany("company-b")).isInvalidated).toBe(false);
});

it("invalidates the company list and only the affected branch list after a branch save", async () => {
  const queryClient = new QueryClient();
  const companies = [{ _id: "company-a" }, { _id: "company-b" }];
  const firstBranches = [{ _id: "branch-a" }];
  const secondBranches = [{ _id: "branch-b" }];
  queryClient.setQueryData(branchKeys.companyScope, companies);
  queryClient.setQueryData(branchKeys.forCompany("company-a"), firstBranches);
  queryClient.setQueryData(branchKeys.forCompany("company-b"), secondBranches);
  createBranch.mockResolvedValue({ branch: { _id: "new-branch" } });

  const { result } = renderHook(() => useSaveBranchMutation("company-a", () => {}), {
    wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });

  await act(async () => {
    await result.current.mutateAsync({ mode: "create", values: { branch_name: "New Branch" } });
  });

  expect(createBranch).toHaveBeenCalledWith({
    companyId: "company-a",
    payload: { branch_name: "New Branch" },
  });
  expect(queryClient.getQueryState(branchKeys.companyScope).isInvalidated).toBe(true);
  expect(queryClient.getQueryState(branchKeys.forCompany("company-a")).isInvalidated).toBe(true);
  expect(queryClient.getQueryState(branchKeys.forCompany("company-b")).isInvalidated).toBe(false);
  expect(queryClient.getQueryData(branchKeys.forCompany("company-b"))).toEqual(secondBranches);
});

it("caches a created company with its admin role and default branch", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(companyKeys.all, { companies: [], can_create_company: true });
  createCompany.mockResolvedValue({
    company: { _id: "company-a", company_name: "Acme" },
    main_branch: { _id: "branch-a", branch_name: "Main Branch", is_default: true },
  });

  const { result } = renderHook(() => useCreateCompanyMutation(() => {}), {
    wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });

  await act(async () => {
    await result.current.mutateAsync({ company_name: "Acme" });
  });

  expect(queryClient.getQueryData(companyKeys.all)).toMatchObject({
    can_create_company: true,
    companies: [{ _id: "company-a", role: "admin" }],
  });
  expect(queryClient.getQueryData(branchKeys.forCompany("company-a"))).toEqual([
    { _id: "branch-a", branch_name: "Main Branch", is_default: true },
  ]);
});

it("removes workspace data and updates only the changed company after a status change", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(companyKeys.all, {
    companies: [{ _id: "company-a", is_active: true }, { _id: "company-b", is_active: true }],
    can_create_company: true,
  });
  queryClient.setQueryData([...branchKeys.workspaceData, "company-a"], { openInvoice: "invoice-a" });
  setCompanyStatus.mockResolvedValue({ company: { _id: "company-a", is_active: false } });

  const { result } = renderHook(() => useCompanyStatusMutation(() => {}), {
    wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });

  await act(async () => {
    await result.current.mutateAsync({ companyId: "company-a", isActive: false });
  });

  expect(queryClient.getQueryData(companyKeys.all).companies).toEqual([
    { _id: "company-a", is_active: false },
    { _id: "company-b", is_active: true },
  ]);
  expect(queryClient.getQueryData([...branchKeys.workspaceData, "company-a"])).toBeUndefined();
});
