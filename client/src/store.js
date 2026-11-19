import { configureStore, createSlice } from "@reduxjs/toolkit";

const WORKSPACE_STORAGE_KEY = "retail-billing-workspace";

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

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, isAuthenticated: false },
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
    },
    clearUser(state) {
      state.user = null;
      state.isAuthenticated = false;
    },
  },
});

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

export const { setUser, clearUser } = authSlice.actions;
export const { setSelectedCompanyId, setSelectedBranchId, clearWorkspace } = workspaceSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    workspace: workspaceSlice.reducer,
  },
});

store.subscribe(() => {
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(store.getState().workspace));
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
});
