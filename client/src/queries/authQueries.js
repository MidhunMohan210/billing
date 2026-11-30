import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser, logoutUser, registerUser } from "@/api/authApi";

export function useClearSessionQueries() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);
}

export function useAuthFormMutation(registering, onSuccess, onError) {
  return useMutation({
    mutationFn: registering ? registerUser : loginUser,
    onSuccess: (user) => onSuccess(user),
    onError: (error) => onError(error),
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logoutUser,
    onSuccess: () => queryClient.clear(),
  });
}
