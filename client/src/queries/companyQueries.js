import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCompany, fetchCompanies, setCompanyStatus, updateCompany } from "@/api/companyApi";
import { branchKeys } from "@/queries/branchQueries";

export const companyKeys = {
  all: branchKeys.companyScope,
};

export function useCompaniesQuery() {
  return useQuery({ queryKey: companyKeys.all, queryFn: fetchCompanies });
}

export function useSetupCompanyMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCompany,
    onSuccess: (data) => {
      const companyId = String(data.company._id);
      queryClient.setQueryData(companyKeys.all, (companies = []) => [...companies, data.company]);
      queryClient.setQueryData(branchKeys.forCompany(companyId), [data.main_branch]);
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(data);
    },
  });
}

export function useReactivateCompanyMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setCompanyStatus,
    onSuccess: (data) => {
      const companyId = String(data.company._id);
      queryClient.setQueryData(companyKeys.all, (current = []) => current.map((item) => item._id === data.company._id ? { ...item, ...data.company } : item));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(data);
    },
  });
}

export function useSaveCompanyMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ mode, recordId, values }) => mode === "create"
      ? { mode, data: await createCompany(values) }
      : { mode, data: await updateCompany({ companyId: recordId, payload: values }) },
    onSuccess: (result) => {
      if (result.mode === "create") {
        const companyId = String(result.data.company._id);
        queryClient.setQueryData(companyKeys.all, (current = []) => [
          ...current,
          { ...result.data.company, role: "admin" },
        ]);
        queryClient.setQueryData(branchKeys.forCompany(companyId), [result.data.main_branch]);
      }
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      onSuccess(result);
    },
  });
}

export function useCompanyStatusMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ companyId, isActive }) => ({
      isActive,
      data: await setCompanyStatus({ companyId, is_active: isActive }),
    }),
    onSuccess: (result) => {
      queryClient.setQueryData(companyKeys.all, (current = []) =>
        current.map((company) => company._id === result.data.company._id
          ? { ...company, ...result.data.company }
          : company),
      );
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      onSuccess(result);
    },
  });
}
