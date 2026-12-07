import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, it } from "vitest";
import { api } from "@/api/api";
import App from "@/App.jsx";
import { clearUser } from "@/redux/slices/authSlice";
import { clearWorkspace } from "@/redux/slices/workspaceSlice";
import { store } from "@/redux/store";

const savedAdapter = api.defaults.adapter;
let queryClient;

function response(config, data) {
  return { config, data, status: 200, statusText: "OK", headers: {} };
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="route-path">{location.pathname}</output>;
}

function renderApp(path, adapter) {
  api.defaults.adapter = adapter;
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <App />
          <LocationProbe />
        </MemoryRouter>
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

it("redirects a protected master route to login when the session is missing", async () => {
  renderApp("/dashboard/masters/branch", (config) =>
    Promise.reject({ config, response: { status: 401, data: { message: "Authentication required" } } }),
  );

  expect(await screen.findByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
  expect(screen.getByTestId("route-path")).toHaveTextContent("/login");
});

it("keeps the requested dashboard URL while showing onboarding without a company", async () => {
  renderApp("/dashboard/masters/branch", (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [] }));
    throw new Error(`Unexpected request: ${config.url}`);
  });

  expect(await screen.findByText("Create your company")).toBeInTheDocument();
  expect(screen.getByTestId("route-path")).toHaveTextContent("/dashboard/masters/branch");
});

it("shows onboarding only when the backend allows company creation", async () => {
  renderApp("/dashboard", (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [], can_create_company: true }));
    throw new Error(`Unexpected request: ${config.url}`);
  });
  expect(await screen.findByText("Create your company")).toBeInTheDocument();
});

it("hides company creation from users without active admin access", async () => {
  renderApp("/dashboard", (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, { companies: [], can_create_company: false }));
    throw new Error(`Unexpected request: ${config.url}`);
  });
  expect(await screen.findByText(/do not have permission to create a company/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /create company and main branch/i })).not.toBeInTheDocument();
});

it("shows the Company Master create button only for users permitted by the backend", async () => {
  renderApp("/dashboard/masters/company", (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, {
      companies: [{ _id: "company-a", company_name: "Acme", is_active: true, role: "user" }],
      can_create_company: false,
    }));
    if (config.url === "/api/companies/company-a/branches") return Promise.resolve(response(config, {
      branches: [{ _id: "branch-a", branch_name: "Main Branch", is_default: true, is_active: true }],
    }));
    throw new Error(`Unexpected request: ${config.url}`);
  });
  expect(await screen.findByRole("heading", { name: "Companies" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create company" })).not.toBeInTheDocument();
});

it("renders nested master routes and switches workspace without changing the route", async () => {
  renderApp("/dashboard/masters/company", (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha", email: "asha@example.com" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, {
      companies: [
        { _id: "company-a", company_name: "Acme", is_active: true, role: "admin" },
        { _id: "company-b", company_name: "Beta", is_active: true, role: "admin" },
      ],
    }));
    if (config.url === "/api/companies/company-a/branches") return Promise.resolve(response(config, {
      branches: [{ _id: "branch-a", branch_name: "Main Branch", is_default: true, is_active: true }],
    }));
    if (config.url === "/api/companies/company-b/branches") return Promise.resolve(response(config, {
      branches: [{ _id: "branch-b", branch_name: "Beta Branch", is_default: true, is_active: true }],
    }));
    throw new Error(`Unexpected request: ${config.url}`);
  });
  const user = userEvent.setup();

  expect(await screen.findByRole("heading", { name: "Companies" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Masters" }));
  await user.click(screen.getByRole("button", { name: "Branch" }));
  expect(await screen.findByRole("heading", { name: "Branches" })).toBeInTheDocument();
  expect(screen.getByTestId("route-path")).toHaveTextContent("/dashboard/masters/branch");

  await user.click(screen.getByRole("button", { name: "Switch workspace" }));
  await user.click(screen.getByRole("button", { name: "Beta" }));
  await user.click(screen.getByRole("button", { name: "Select Branch" }));
  await user.click(await screen.findByRole("button", { name: "Beta Branch" }));
  await user.click(screen.getByRole("button", { name: "Switch Workspace" }));

  await waitFor(() => expect(store.getState().workspace).toEqual({
    selectedCompanyId: "company-b",
    selectedBranchId: "branch-b",
  }));
  expect(screen.getByTestId("route-path")).toHaveTextContent("/dashboard/masters/branch");
  await waitFor(() => expect(screen.queryByRole("heading", { name: "Switching workspace" })).not.toBeInTheDocument(), { timeout: 2500 });
  expect(screen.getByRole("heading", { name: "Branches" })).toBeInTheDocument();
});

it.each([
  ["/dashboard/masters/category", "Categories"],
  ["/dashboard/sales", "Sales"],
  ["/dashboard/unknown", "Companies"],
])("renders %s at its existing URL", async (path, heading) => {
  renderApp(path, (config) => {
    if (config.url === "/api/auth/me") return Promise.resolve(response(config, { user: { id: "user-1", name: "Asha" } }));
    if (config.url === "/api/companies") return Promise.resolve(response(config, {
      companies: [{ _id: "company-a", company_name: "Acme", is_active: true, role: "admin" }],
    }));
    if (config.url === "/api/companies/company-a/branches") return Promise.resolve(response(config, {
      branches: [{ _id: "branch-a", branch_name: "Main Branch", is_default: true, is_active: true }],
    }));
    throw new Error(`Unexpected request: ${config.url}`);
  });

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.getByTestId("route-path")).toHaveTextContent(path);
});
