import { api } from "@/api/api";

export async function registerUser(values) {
  const { data } = await api.post("/api/auth/register", values);
  return data.user;
}

export async function loginUser(values) {
  const { data } = await api.post("/api/auth/login", values);
  return data.user;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/api/auth/me");
  return data.user;
}

export async function logoutUser() {
  await api.post("/api/auth/logout");
}
