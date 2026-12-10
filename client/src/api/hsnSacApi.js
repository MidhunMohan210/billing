import { api } from "@/api/api";

export async function fetchHsnSacs(companyId) { const { data } = await api.get(`/api/companies/${companyId}/hsn-sac`); return data.hsn_sacs; }
export async function createHsnSac({ companyId, payload }) { const { data } = await api.post(`/api/companies/${companyId}/hsn-sac`, payload); return data; }
export async function updateHsnSac({ companyId, hsnSacId, payload }) { const { data } = await api.patch(`/api/companies/${companyId}/hsn-sac/${hsnSacId}`, payload); return data; }
export async function setHsnSacStatus({ companyId, hsnSacId, is_active }) { const { data } = await api.patch(`/api/companies/${companyId}/hsn-sac/${hsnSacId}/status`, { is_active }); return data; }
