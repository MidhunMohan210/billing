import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createBranch, fetchBranches, setBranchStatus, setDefaultBranch, updateBranch } from "@/api/branchApi";

export const branchKeys = {
  companyScope: ["companies"],
  forCompany: (companyId) => ["companies", companyId, "branches"],
  workspaceData: ["workspace-data"],
};

export function useBranchesQuery(companyId, enabled) {
  return useQuery({
    queryKey: branchKeys.forCompany(companyId),
    queryFn: () => fetchBranches(companyId),
    enabled,
  });
}

export function useWorkspaceBranchCache() {
  const queryClient = useQueryClient();
  return {
    getBranches: (companyId) => queryClient.getQueryData(branchKeys.forCompany(companyId)) ?? [],
    prepareBranches: (companyId) => queryClient.fetchQuery({
      queryKey: branchKeys.forCompany(companyId),
      queryFn: () => fetchBranches(companyId),
      staleTime: 0,
    }),
    clearWorkspaceData: async () => {
      await queryClient.cancelQueries({ queryKey: branchKeys.workspaceData });
      queryClient.removeQueries({ queryKey: branchKeys.workspaceData });
    },
  };
}

export function useSaveBranchMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ mode, recordId, values }) => mode === "create"
      ? { mode, data: await createBranch({ companyId, payload: values }) }
      : { mode, data: await updateBranch({ companyId, branchId: recordId, payload: values }) },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: branchKeys.companyScope, exact: true });
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(result);
    },
  });
}

export function useBranchStatusMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ branchId, isActive }) => ({
      isActive,
      data: await setBranchStatus({ companyId, branchId, is_active: isActive }),
    }),
    onSuccess: (result) => {
      queryClient.setQueryData(branchKeys.forCompany(companyId), (current = []) =>
        current.map((branch) => branch._id === result.data.branch._id ? result.data.branch : branch),
      );
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(result);
    },
  });
}

export function useDefaultBranchMutation(companyId, onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (branchId) => setDefaultBranch({ companyId, branchId }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: branchKeys.forCompany(companyId) });
      onSuccess(data);
    },
  });
}
