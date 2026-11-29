import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import Login from "./Login.jsx";
import Register from "./Register.jsx";

vi.mock("@/lib/api", () => ({ api: { post: vi.fn() } }));

function renderRegister(onAuth = vi.fn()) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><Register onAuth={onAuth} /></MemoryRouter>
    </QueryClientProvider>,
  );
  return { onAuth, user: userEvent.setup() };
}

async function fillForm(user, overrides = {}) {
  const values = {
    name: "Asha Patel", phone: "9876543210", email: "asha@example.com", password: "secure-password-123", ...overrides,
  };
  for (const [field, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(field === "phone" ? "Phone" : field[0].toUpperCase() + field.slice(1)), value);
  }
}

beforeEach(() => vi.clearAllMocks());

describe("registration form", () => {
  it("shows every submitted validation error below its input and clears each valid field", async () => {
    const { user } = renderRegister();
    await user.click(screen.getByRole("button", { name: "Create account" }));

    const expectedErrors = [
      ["Name", "name-error", "Name is required."],
      ["Phone", "phone-error", "Enter a valid 10-digit Indian mobile number."],
      ["Email", "email-error", "Enter a valid email."],
      ["Password", "password-error", "Password must be at least 8 characters."],
    ];
    expect(screen.getAllByRole("alert")).toHaveLength(4);
    for (const [label, id, message] of expectedErrors) {
      const input = screen.getByLabelText(label);
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", id);
      expect(screen.getByText(message)).toHaveAttribute("id", id);
    }
    expect(api.post).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Name"), "Asha Patel");
    await user.type(screen.getByLabelText("Phone"), "9876543210");
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "secure-password-123");

    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    for (const [label] of expectedErrors) {
      expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "false");
    }
  });

  it("requires a valid Indian mobile number before calling the API", async () => {
    const { user } = renderRegister();
    await fillForm(user, { phone: "5876543210" });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid 10-digit Indian mobile number.");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("requires phone and enforces the existing password policy", async () => {
    const { user } = renderRegister();
    await fillForm(user, { phone: "" });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("10-digit Indian mobile number");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("rejects passwords over 72 UTF-8 bytes", async () => {
    const { user } = renderRegister();
    await fillForm(user, { password: "é".repeat(37) });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at most 72 bytes");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("rejects short passwords", async () => {
    const { user } = renderRegister();
    await fillForm(user, { password: "short" });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 8 characters");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("submits normalized values and automatically authenticates on success", async () => {
    const savedUser = { id: "1", name: "Asha Patel", email: "asha@example.com", phone: "9876543210" };
    api.post.mockResolvedValue({ data: { user: savedUser } });
    const { user, onAuth } = renderRegister();
    await fillForm(user, { name: "  Asha Patel  ", email: " ASHA@EXAMPLE.COM " });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/api/auth/register", {
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    }));
    await waitFor(() => expect(onAuth).toHaveBeenCalledWith(savedUser));
  });

  it("shows duplicate-email errors and permits another attempt", async () => {
    api.post.mockRejectedValueOnce({ response: { status: 409, data: { message: "Email is already registered" } } })
      .mockResolvedValueOnce({ data: { user: { id: "2" } } });
    const { user, onAuth } = renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    const duplicateError = await screen.findByText("Email is already registered");
    expect(duplicateError).toHaveAttribute("id", "email-error");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-describedby", "email-error");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "other@example.com");
    await waitFor(() => expect(screen.queryByText("Email is already registered")).not.toBeInTheDocument());
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "false");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(onAuth).toHaveBeenCalledWith({ id: "2" }));
  });

  it("shows duplicate-phone errors below the phone input", async () => {
    api.post.mockRejectedValue({
      response: { status: 409, data: { field: "phone", message: "Phone number is already registered" } },
    });
    const { user } = renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Phone number is already registered")).toHaveAttribute("id", "phone-error");
    expect(screen.getByLabelText("Phone")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "false");
  });

  it("disables submission while the request is pending and can reveal the password", async () => {
    let finish;
    api.post.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    const { user } = renderRegister();
    await fillForm(user);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Please wait…" })).toBeDisabled());
    finish({ data: { user: { id: "1" } } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled());
  });

  it("shows a connection error when the request fails without a response", async () => {
    api.post.mockRejectedValue(new Error("network"));
    const { user } = renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to connect. Please try again.");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "false");
  });

  it("shows the rate-limit response", async () => {
    api.post.mockRejectedValue({ response: { status: 429, data: { message: "Too many registration attempts. Please try again later." } } });
    const { user } = renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many registration attempts");
  });
});

it("keeps login limited to email and password", async () => {
  api.post.mockResolvedValue({ data: { user: { id: "1" } } });
  const queryClient = new QueryClient();
  const onAuth = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><Login onAuth={onAuth} /></MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  expect(screen.queryByLabelText("Phone")).not.toBeInTheDocument();
  await user.type(screen.getByLabelText("Email"), "ASHA@example.com");
  await user.type(screen.getByLabelText("Password"), "secure-password-123");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/api/auth/login", {
    email: "asha@example.com", password: "secure-password-123",
  }));
  await waitFor(() => expect(onAuth).toHaveBeenCalledWith({ id: "1" }));
});

it("shows and clears login errors at their fields", async () => {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><Login onAuth={vi.fn()} /></MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(screen.getByLabelText("Email")).toHaveAttribute("aria-describedby", "email-error");
  expect(screen.getByLabelText("Password")).toHaveAttribute("aria-describedby", "password-error");
  expect(screen.getByText("Enter a valid email.")).toHaveAttribute("id", "email-error");
  expect(screen.getByText("Password is required.")).toHaveAttribute("id", "password-error");

  await user.type(screen.getByLabelText("Email"), "asha@example.com");
  await user.type(screen.getByLabelText("Password"), "secure-password-123");
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "false");
  expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "false");
});

it("rejects login passwords over 72 UTF-8 bytes", async () => {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><Login onAuth={vi.fn()} /></MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "asha@example.com");
  await user.type(screen.getByLabelText("Password"), "é".repeat(37));
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("at most 72 bytes");
  expect(api.post).not.toHaveBeenCalled();
});
