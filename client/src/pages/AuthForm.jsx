import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, ReceiptText } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AuthForm({ mode, onAuth }) {
  const registering = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setError("");

    if (registering && !form.name.trim()) return setError("Name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Enter a valid email.");
    if (registering && form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (registering && new TextEncoder().encode(form.password).length > 72) return setError("Password must be at most 72 bytes.");
    if (!form.password) return setError("Password is required.");

    setLoading(true);
    try {
      const payload = registering
        ? { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password }
        : { email: form.email.trim(), password: form.password };
      const { data } = await api.post(`/api/auth/${mode}`, payload);
      onAuth(data.user);
    } catch (requestError) {
      const status = requestError.response?.status;
      setError(
        status === 502 || status === 503
          ? "The API is unavailable. Check that the backend is running."
          : requestError.response?.data?.message || "Unable to connect. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-[#08111f]">
      <div className="grid min-h-dvh w-full grid-rows-[230px_1fr] md:grid-cols-[52%_48%] md:grid-rows-1">
        <section className="relative flex min-h-[230px] flex-col justify-between overflow-hidden p-7 text-white sm:p-10 md:min-h-dvh md:p-12" aria-label="Retail Billing introduction">
          <img src="/images/auth-building.png" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-[#061120]/35" aria-hidden="true" />
          <div className="relative flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-md bg-white text-[#102038]"><ReceiptText size={18} strokeWidth={2.25} /></span>
            <span>Retail Billing</span>
          </div>
          <div className="relative max-w-[440px]">
            <h2 className="text-[clamp(1.65rem,3vw,2.65rem)] font-semibold leading-[1.12] tracking-[-0.04em]">
              Smarter billing.<br />Smoother business.
            </h2>
            <p className="mt-4 max-w-[360px] text-sm leading-6 text-white/75">
              Keep sales simple and stay focused on the people behind every purchase.
            </p>
            <span className="mt-6 block h-0.5 w-8 rounded-full bg-white" aria-hidden="true" />
          </div>
        </section>

        <section className="flex items-center justify-center bg-white px-7 py-10 sm:px-12 md:px-9 lg:px-14" aria-label={registering ? "Registration" : "Login"}>
          <div className="w-full max-w-[365px]">
            <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.045em] text-[#171717]">
              {registering ? "Create your account" : "Welcome Back!"}
            </h1>
            <p className="mt-2 text-sm text-[#777]">
              {registering ? "Start making every sale easier." : "Log in to keep your business moving."}
            </p>

            <form onSubmit={submit} className="mt-8 space-y-4">
              {registering && <>
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-medium text-[#242424]">Name</Label>
                  <Input id="name" name="name" autoComplete="name" placeholder="Your full name" required maxLength={100} value={form.name} onChange={update} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-medium text-[#242424]">Phone (optional)</Label>
                  <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="Your phone number" maxLength={30} value={form.phone} onChange={update} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
                </div>
              </>}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-[#242424]">Email</Label>
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="Enter your email" required maxLength={254} value={form.email} onChange={update} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-[#242424]">Password</Label>
                <div className="relative">
                  <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} placeholder="Enter your password" required minLength={registering ? 8 : undefined} value={form.password} onChange={update} className="h-11 border-[#e7e7e7] pr-11 text-sm placeholder:text-[#b5b5b5]" />
                  <button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute inset-y-0 right-3 flex items-center text-[#8f8f8f] hover:text-[#242424]" aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="mt-2 h-11 w-full rounded-full bg-[#181818] text-sm font-medium text-white hover:bg-[#333]" disabled={loading}>
                {loading ? "Please wait…" : registering ? "Create account" : "Log in"}
              </Button>
            </form>

            <p className="mt-7 text-center text-xs text-[#777]">
              {registering ? "Already have an account? " : "Don’t have an account? "}
              <Link className="font-semibold text-[#171717] hover:underline" to={registering ? "/login" : "/register"}>
                {registering ? "Log in" : "Sign up here"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
