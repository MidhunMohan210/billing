import { createSlice } from "@reduxjs/toolkit";

export const WORKSPACE_STORAGE_KEY = "retail-billing-workspace";

function loadWorkspace() {
  try {
    const value = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY));
    return {
      selectedCompanyId: typeof value?.selectedCompanyId === "string" ? value.selectedCompanyId : null,
      selectedBranchId: typeof value?.selectedBranchId === "string" ? value.selectedBranchId : null,
    };
  } catch {
    return { selectedCompanyId: null, selectedBranchId: null };
  }
}

const workspaceSlice = createSlice({
  name: "workspace",
  initialState: loadWorkspace(),
  reducers: {
    setSelectedCompanyId(state, action) {
      state.selectedCompanyId = action.payload;
    },
    setSelectedBranchId(state, action) {
      state.selectedBranchId = action.payload;
    },
    clearWorkspace(state) {
      state.selectedCompanyId = null;
      state.selectedBranchId = null;
    },
  },
});

export const { setSelectedCompanyId, setSelectedBranchId, clearWorkspace } = workspaceSlice.actions;
export default workspaceSlice.reducer;
