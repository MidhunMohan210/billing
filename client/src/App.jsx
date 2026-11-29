import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { clearUser, clearWorkspace, setUser } from "@/store";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";

export default function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [sessionCheck, setSessionCheck] = useState(0);
  const authGeneration = useRef(0);

  const invalidateSession = useCallback(() => {
    authGeneration.current += 1;
    void queryClient.cancelQueries();
    queryClient.clear();
    dispatch(clearUser());
    dispatch(clearWorkspace());
  }, [dispatch, queryClient]);

  useEffect(() => {
    const requestId = api.interceptors.request.use((config) => {
      config.authGeneration = authGeneration.current;
      return config;
    }, undefined, { synchronous: true });
    const responseId = api.interceptors.response.use(
      (response) => {
        if (response.config.authGeneration !== authGeneration.current) {
          return Promise.reject(Object.assign(new Error("Session changed"), { code: "ERR_AUTH_CHANGED" }));
        }
        return response;
      },
      (error) => {
        const isAuthFormRequest = ["/api/auth/login", "/api/auth/register"].includes(error.config?.url);
        if (error.config?.authGeneration === authGeneration.current &&
            error.response?.status === 401 && !isAuthFormRequest) {
          invalidateSession();
        }
        return Promise.reject(error);
      },
    );
    return () => {
      authGeneration.current += 1;
      api.interceptors.request.eject(requestId);
      api.interceptors.response.eject(responseId);
    };
  }, [invalidateSession]);

  useEffect(() => {
    let active = true;
    const generation = authGeneration.current;
    api.get("/api/auth/me")
      .then(({ data }) => {
        if (active && generation === authGeneration.current) dispatch(setUser(data.user));
      })
      .catch((error) => {
        if (active && generation === authGeneration.current &&
            error.response?.status !== 401 && error.code !== "ERR_AUTH_CHANGED") {
          setSessionError(true);
        }
      })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, [dispatch, sessionCheck]);

  function authenticate(authenticatedUser) {
    authGeneration.current += 1;
    void queryClient.cancelQueries();
    queryClient.clear();
    dispatch(clearWorkspace());
    dispatch(setUser(authenticatedUser));
  }

  function logout() {
    invalidateSession();
  }

  if (checkingSession) {
    return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Checking session…</main>;
  }
  if (sessionError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <p>Could not verify your session. Check your connection and try again.</p>
        <Button type="button" onClick={() => {
          setSessionError(false);
          setCheckingSession(true);
          setSessionCheck((value) => value + 1);
        }}>Try again</Button>
      </main>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login onAuth={authenticate} />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register onAuth={authenticate} />} />
      <Route path="/dashboard/*" element={isAuthenticated ? <Dashboard user={user} onLogout={logout} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
