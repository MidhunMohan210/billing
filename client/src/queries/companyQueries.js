import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCompany, fetchCompanies, setCompanyStatus, updateCompany } from "@/api/companyApi";
import { branchKeys } from "@/queries/branchQueries";

export const companyKeys = {
  all: branchKeys.companyScope,
};

export function useCompaniesQuery() {
  return useQuery({ queryKey: companyKeys.all, queryFn: fetchCompanies });
}

export function useCreateCompanyMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCompany,
    onSuccess: (data) => {
      const companyId = String(data.company._id);
      queryClient.setQueryData(companyKeys.all, (current = { companies: [], can_create_company: false }) => ({
        ...current,
        can_create_company: true,
        companies: [...current.companies, { ...data.company, role: "admin" }],
      }));
      queryClient.setQueryData(branchKeys.forCompany(companyId), [data.main_branch]);
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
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
      queryClient.setQueryData(companyKeys.all, (current = { companies: [], can_create_company: false }) => ({
        ...current,
        companies: current.companies.map((item) => item._id === data.company._id ? { ...item, ...data.company } : item),
      }));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(data);
    },
  });
}

export function useUpdateCompanyMutation(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ companyId, payload }) => updateCompany({ companyId, payload }),
    onSuccess: (data) => {
      queryClient.setQueryData(companyKeys.all, (current = { companies: [], can_create_company: false }) => ({
        ...current,
        companies: current.companies.map((company) => company._id === data.company._id
          ? { ...company, ...data.company }
          : company),
      }));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      onSuccess(data);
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
      queryClient.setQueryData(companyKeys.all, (current = { companies: [], can_create_company: false }) => ({
        ...current,
        companies: current.companies.map((company) => company._id === result.data.company._id
          ? { ...company, ...result.data.company }
          : company),
      }));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.removeQueries({ queryKey: branchKeys.workspaceData });
      onSuccess(result);
    },
  });
}
