import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "@/lib/api";
import { clearUser, clearWorkspace, setUser } from "@/store";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";

export default function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    api.get("/api/auth/me")
      .then(({ data }) => { if (active) dispatch(setUser(data.user)); })
      .catch(() => { if (active) { queryClient.clear(); dispatch(clearUser()); dispatch(clearWorkspace()); } })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, [dispatch, queryClient]);

  function authenticate(authenticatedUser) {
    queryClient.clear();
    dispatch(setUser(authenticatedUser));
  }

  function logout() {
    queryClient.clear();
    dispatch(clearUser());
    dispatch(clearWorkspace());
  }

  if (checkingSession) {
    return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Checking session…</main>;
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
