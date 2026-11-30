import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "@/api/api";
import Login from "@/pages/auth/Login.jsx";

vi.mock("@/api/api", () => ({ api: { post: vi.fn() } }));

beforeEach(() => vi.resetAllMocks());

it("keeps login limited to email and password", async () => {
  api.post.mockResolvedValue({ data: { user: { id: "1" } } });
  const queryClient = new QueryClient();
  const onAuth = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Login onAuth={onAuth} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  expect(screen.queryByLabelText("Phone")).not.toBeInTheDocument();
  await user.type(screen.getByLabelText("Email"), "ASHA@example.com");
  await user.type(screen.getByLabelText("Password"), "secure-password-123");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith("/api/auth/login", {
      email: "asha@example.com",
      password: "secure-password-123",
    }),
  );
  await waitFor(() => expect(onAuth).toHaveBeenCalledWith({ id: "1" }));
});

it("shows and clears login errors at their fields", async () => {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Login onAuth={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(screen.getByLabelText("Email")).toHaveAttribute(
    "aria-describedby",
    "email-error",
  );
  expect(screen.getByLabelText("Password")).toHaveAttribute(
    "aria-describedby",
    "password-error",
  );
  expect(screen.getByText("Enter a valid email.")).toHaveAttribute(
    "id",
    "email-error",
  );
  expect(screen.getByText("Password is required.")).toHaveAttribute(
    "id",
    "password-error",
  );

  await user.type(screen.getByLabelText("Email"), "asha@example.com");
  await user.type(screen.getByLabelText("Password"), "secure-password-123");
  await waitFor(() =>
    expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
  );
  expect(screen.getByLabelText("Email")).toHaveAttribute(
    "aria-invalid",
    "false",
  );
  expect(screen.getByLabelText("Password")).toHaveAttribute(
    "aria-invalid",
    "false",
  );
});

it("rejects login passwords over 72 UTF-8 bytes", async () => {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Login onAuth={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "asha@example.com");
  await user.type(screen.getByLabelText("Password"), "é".repeat(37));
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "at most 72 bytes",
  );
  expect(api.post).not.toHaveBeenCalled();
});
