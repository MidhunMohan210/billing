import { api } from "@/api/api";

export async function fetchBranches(companyId) {
  const { data } = await api.get(`/api/companies/${companyId}/branches`);
  return data.branches;
}

export async function createBranch({ companyId, payload }) {
  const { data } = await api.post(`/api/companies/${companyId}/branches`, payload);
  return data;
}

export async function updateBranch({ companyId, branchId, payload }) {
  const { data } = await api.patch(`/api/companies/${companyId}/branches/${branchId}`, payload);
  return data;
}

export async function setBranchStatus({ companyId, branchId, is_active }) {
  const { data } = await api.patch(`/api/companies/${companyId}/branches/${branchId}/status`, { is_active });
  return data;
}

export async function setDefaultBranch({ companyId, branchId }) {
  const { data } = await api.patch(`/api/companies/${companyId}/branches/${branchId}/default`, {});
  return data;
}
