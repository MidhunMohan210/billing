import { api } from "@/api/api";

export async function fetchCompanies() {
  const { data } = await api.get("/api/companies");
  return data.companies;
}

export async function createCompany(payload) {
  const { data } = await api.post("/api/companies", payload);
  return data;
}

export async function updateCompany({ companyId, payload }) {
  const { data } = await api.patch(`/api/companies/${companyId}`, payload);
  return data;
}

export async function setCompanyStatus({ companyId, is_active }) {
  const { data } = await api.patch(`/api/companies/${companyId}/status`, { is_active });
  return data;
}
