import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createHsnSac, fetchHsnSacs, setHsnSacStatus, updateHsnSac } from "@/api/hsnSacApi";

export const hsnSacKeys = { forCompany: (companyId) => ["companies", companyId, "hsn-sac"] };
export function useHsnSacsQuery(companyId, enabled) { return useQuery({ queryKey: hsnSacKeys.forCompany(companyId), queryFn: () => fetchHsnSacs(companyId), enabled }); }
export function useSaveHsnSacMutation(companyId, onSuccess) { const queryClient = useQueryClient(); return useMutation({ mutationFn: ({ mode, recordId, values }) => mode === "create" ? createHsnSac({ companyId, payload: values }) : updateHsnSac({ companyId, hsnSacId: recordId, payload: values }), onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: hsnSacKeys.forCompany(companyId) }); onSuccess(data); } }); }
export function useHsnSacStatusMutation(companyId, onSuccess) { const queryClient = useQueryClient(); return useMutation({ mutationFn: ({ id, isActive }) => setHsnSacStatus({ companyId, hsnSacId: id, is_active: isActive }), onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: hsnSacKeys.forCompany(companyId) }); onSuccess(data); } }); }
