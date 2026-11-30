import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/redux/slices/authSlice";
import workspaceReducer, { WORKSPACE_STORAGE_KEY } from "@/redux/slices/workspaceSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspace: workspaceReducer,
  },
});

store.subscribe(() => {
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(store.getState().workspace));
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
});
