import { api } from "@/api/api";

export async function fetchTaxes(companyId) {
  const { data } = await api.get(`/api/companies/${companyId}/taxes`);
  return data.taxes;
}

export async function createTax({ companyId, payload }) {
  const { data } = await api.post(`/api/companies/${companyId}/taxes`, payload);
  return data;
}

export async function updateTax({ companyId, taxId, payload }) {
  const { data } = await api.patch(`/api/companies/${companyId}/taxes/${taxId}`, payload);
  return data;
}

export async function setTaxStatus({ companyId, taxId, is_active }) {
  const { data } = await api.patch(`/api/companies/${companyId}/taxes/${taxId}/status`, { is_active });
  return data;
}

export async function setDefaultTax({ companyId, taxId }) {
  const { data } = await api.patch(`/api/companies/${companyId}/taxes/${taxId}/default`, {});
  return data;
}
