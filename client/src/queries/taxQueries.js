import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTax, fetchTaxes, setDefaultTax, setTaxStatus, updateTax } from "@/api/taxApi";

export const taxKeys = {
  forCompany: (companyId) => ["companies", companyId, "taxes"],
};

export function useTaxesQuery(companyId, enabled) {
  return useQuery({
    queryKey: taxKeys.forCompany(companyId),
    queryFn: () => fetchTaxes(companyId),
    enabled,
  });
}

export function useSaveTaxMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ mode, recordId, values }) => mode === "create"
      ? { mode, data: await createTax({ companyId, payload: values }) }
      : { mode, data: await updateTax({ companyId, taxId: recordId, payload: values }) },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: taxKeys.forCompany(companyId) });
      onSuccess(result);
    },
  });
}

export function useTaxStatusMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taxId, isActive }) => setTaxStatus({ companyId, taxId, is_active: isActive }),
    onSuccess: (data) => {
      queryClient.setQueryData(taxKeys.forCompany(companyId), (current = []) =>
        current.map((tax) => tax._id === data.tax._id ? data.tax : tax),
      );
      onSuccess(data);
    },
  });
}

export function useDefaultTaxMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taxId) => setDefaultTax({ companyId, taxId }),
    onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: taxKeys.forCompany(companyId) }); onSuccess(data); },
  });
}
