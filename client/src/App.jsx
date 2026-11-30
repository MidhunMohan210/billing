import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { installAuthInterceptors } from "@/api/api";
import { fetchCurrentUser } from "@/api/authApi";
import { useClearSessionQueries } from "@/queries/authQueries";
import { Button } from "@/components/ui/button";
import { clearUser, setUser } from "@/redux/slices/authSlice";
import { clearWorkspace } from "@/redux/slices/workspaceSlice";
import AppRoutes from "@/routes/AppRoutes";

export default function App() {
  const dispatch = useDispatch();
  const clearSessionQueries = useClearSessionQueries();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [sessionCheck, setSessionCheck] = useState(0);
  const authGeneration = useRef(0);

  const invalidateSession = useCallback(() => {
    authGeneration.current += 1;
    clearSessionQueries();
    dispatch(clearUser());
    dispatch(clearWorkspace());
  }, [clearSessionQueries, dispatch]);

  useEffect(() => {
    const removeInterceptors = installAuthInterceptors(() => authGeneration.current, invalidateSession);
    return () => {
      authGeneration.current += 1;
      removeInterceptors();
    };
  }, [invalidateSession]);

  useEffect(() => {
    let active = true;
    const generation = authGeneration.current;
    fetchCurrentUser()
      .then((user) => {
        if (active && generation === authGeneration.current) dispatch(setUser(user));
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
    clearSessionQueries();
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

  return <AppRoutes isAuthenticated={isAuthenticated} user={user} onAuth={authenticate} onLogout={logout} />;
}
