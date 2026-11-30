import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/",
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

export function installAuthInterceptors(getAuthGeneration, invalidateSession) {
  const requestId = api.interceptors.request.use((config) => {
    config.authGeneration = getAuthGeneration();
    return config;
  }, undefined, { synchronous: true });
  const responseId = api.interceptors.response.use(
    (response) => {
      if (response.config.authGeneration !== getAuthGeneration()) {
        return Promise.reject(Object.assign(new Error("Session changed"), { code: "ERR_AUTH_CHANGED" }));
      }
      return response;
    },
    (error) => {
      const isAuthFormRequest = ["/api/auth/login", "/api/auth/register"].includes(error.config?.url);
      if (error.config?.authGeneration === getAuthGeneration() &&
          error.response?.status === 401 && !isAuthFormRequest) {
        invalidateSession();
      }
      return Promise.reject(error);
    },
  );

  return () => {
    api.interceptors.request.eject(requestId);
    api.interceptors.response.eject(responseId);
  };
}
