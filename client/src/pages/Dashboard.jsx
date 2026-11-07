import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export default function Dashboard({ user, onLogout }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setLoading(true);
    setError("");
    try {
      await api.post("/api/auth/logout");
      onLogout();
    } catch {
      setError("Could not log out. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p>Welcome, {user.name}.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button variant="outline" onClick={logout} disabled={loading}>{loading ? "Logging out…" : "Log out"}</Button>
    </main>
  );
}
