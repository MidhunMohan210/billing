import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it } from "vitest";
import { api } from "@/api/api";
import { clearUser } from "@/redux/slices/authSlice";
import { clearWorkspace, setSelectedCompanyId } from "@/redux/slices/workspaceSlice";
import { store } from "@/redux/store";
import App from "@/App.jsx";

const savedAdapter = api.defaults.adapter;
let queryClient;

function response(config, data) {
  return { config, data, status: 200, statusText: "OK", headers: {} };
}

function error(config, status) {
  return { config, response: { status, data: { message: "Authentication required" } } };
}

function renderApp(adapter) {
  api.defaults.adapter = adapter;
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/dashboard"]}><App /></MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(clearUser());
  store.dispatch(clearWorkspace());
});

afterEach(() => {
  api.defaults.adapter = savedAdapter;
  queryClient?.clear();
});

it("clears authentication on an authenticated API 401", async () => {
  renderApp(async (config) => {
    if (config.url === "/api/auth/me") return response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } });
    if (config.url === "/api/companies") return response(config, { companies: [] });
    throw error(config, 401);
  });
  expect(await screen.findByText("Create your company")).toBeInTheDocument();
  store.dispatch(setSelectedCompanyId("previous-user-company"));
  queryClient.setQueryData(["private"], { previousUser: true });
  await api.get("/api/protected").catch(() => {});
  expect(await screen.findByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(queryClient.getQueryData(["companies"])).toBeUndefined();
  expect(queryClient.getQueryData(["private"])).toBeUndefined();
  expect(store.getState().workspace.selectedCompanyId).toBeNull();
});

it("rejects stale responses after session invalidation", async () => {
  let releaseSlowRequest;
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [] }));
    if (config.url === "/api/slow") return new Promise((resolve) => { releaseSlowRequest = () => resolve(response(config, { oldUserData: true })); });
    return Promise.reject(error(config, 401));
  });
  expect(await screen.findByText("Create your company")).toBeInTheDocument();
  const slowResult = api.get("/api/slow").catch((requestError) => requestError);
  await waitFor(() => expect(releaseSlowRequest).toBeDefined());
  await api.get("/api/protected").catch(() => {});
  releaseSlowRequest();
  expect((await slowResult).code).toBe("ERR_AUTH_CHANGED");
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(queryClient.getQueryData(["companies"])).toBeUndefined();
});

it("keeps an authenticated user signed in after an ordinary network failure", async () => {
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [] }));
    return Promise.reject({ config, code: "ERR_NETWORK" });
  });
  expect(await screen.findByText("Create your company")).toBeInTheDocument();
  await api.get("/api/unavailable").catch(() => {});
  expect(store.getState().auth.isAuthenticated).toBe(true);
  expect(screen.getByText("Create your company")).toBeInTheDocument();
});

it("returns to login when the startup session check receives 401", async () => {
  renderApp((config) => Promise.reject(error(config, 401)));
  expect(await screen.findByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(screen.queryByText(/Could not verify your session/)).not.toBeInTheDocument();
});

it("offers retry when the initial session check has a network failure", async () => {
  let checks = 0;
  renderApp((config) => {
    if (config.url === "/api/auth/me" && checks++ === 0) return Promise.reject({ config, code: "ERR_NETWORK" });
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    return Promise.resolve(response(config, { companies: [] }));
  });
  expect(await screen.findByText(/Could not verify your session/)).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Create your company")).toBeInTheDocument();
});

it("shows logout failure on the company creation screen", async () => {
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [] }));
    return Promise.reject({ config, code: "ERR_NETWORK" });
  });
  await screen.findByText("Create your company");
  await userEvent.setup().click(screen.getByRole("button", { name: "Log out" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not log out");
  expect(store.getState().auth.isAuthenticated).toBe(true);
});

it("clears authentication and cached data after successful logout", async () => {
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [] }));
    return Promise.resolve(response(config, { message: "Logged out" }));
  });
  await screen.findByText("Create your company");
  queryClient.setQueryData(["private"], { previousUser: true });
  await userEvent.setup().click(screen.getByRole("button", { name: "Log out" }));
  expect(await screen.findByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(queryClient.getQueryData(["private"])).toBeUndefined();
});

it("shows logout failure on the workspace error screen", async () => {
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    return Promise.reject({ config, code: "ERR_NETWORK" });
  });
  expect(await screen.findByText("Could not load companies")).toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /Asha/ }));
  await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
  expect(await screen.findByText("Could not log out. Please try again.")).toBeInTheDocument();
});

it("shows logout failure in the workspace profile menu", async () => {
  renderApp((config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, {
      companies: [{ _id: "company1", company_name: "Acme", is_active: true, role: "admin" }],
    }));
    if (config.url === "/api/companies/company1/branches") return Promise.resolve(response(config, {
      branches: [{ _id: "branch1", branch_name: "Main Branch", is_default: true, is_active: true }],
    }));
    return Promise.reject({ config, code: "ERR_NETWORK" });
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /Asha/ }));
  await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not log out");
});
