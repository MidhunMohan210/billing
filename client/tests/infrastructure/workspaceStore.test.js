import { afterEach, expect, it } from "vitest";
import { store } from "@/redux/store";
import { clearWorkspace, setSelectedBranchId, setSelectedCompanyId, WORKSPACE_STORAGE_KEY } from "@/redux/slices/workspaceSlice";

afterEach(() => store.dispatch(clearWorkspace()));

it("persists workspace selection and clears it with the session", () => {
  store.dispatch(setSelectedCompanyId("company-1"));
  store.dispatch(setSelectedBranchId("branch-1"));
  expect(JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY))).toEqual({
    selectedCompanyId: "company-1",
    selectedBranchId: "branch-1",
  });

  store.dispatch(clearWorkspace());
  expect(JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY))).toEqual({
    selectedCompanyId: null,
    selectedBranchId: null,
  });
});
