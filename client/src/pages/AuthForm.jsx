import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, ReceiptText } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const email = z.string().trim().toLowerCase().max(254, "Enter a valid email.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email.");
const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100, "Name must be at most 100 characters."),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email,
  password: z.string().min(8, "Password must be at least 8 characters.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password must be at most 72 bytes."),
});
const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password must be at most 72 bytes."),
});

export default function AuthForm({ mode, onAuth }) {
  const registering = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState("");
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(registering ? registerSchema : loginSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { name: "", email: "", phone: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: async (values) => {
      const { data } = await api.post(`/api/auth/${mode}`, values);
      return data.user;
    },
    onSuccess: (user) => onAuth(user),
    onError: (requestError) => {
      if (registering && requestError.response?.status === 409) {
        const field = requestError.response.data?.field === "phone" ? "phone" : "email";
        setError(field, { type: "server", message: requestError.response.data?.message || `${field === "phone" ? "Phone number" : "Email"} is already registered` });
        return;
      }
      setApiError(
        [502, 503].includes(requestError.response?.status)
          ? "The API is unavailable. Check that the backend is running."
          : requestError.response?.data?.message || "Unable to connect. Please try again.",
      );
    },
  });

  function changeField() {
    if (mutation.isError) mutation.reset();
    if (apiError) setApiError("");
  }

  function submit(values) {
    if (mutation.isPending) return;
    mutation.mutate(values);
  }

  return (
    <main className="min-h-dvh bg-[#08111f]">
      <div className="grid min-h-dvh w-full grid-rows-[207px_1fr] md:grid-cols-[52%_48%] md:grid-rows-1">
        <section className="relative flex min-h-[207px] flex-col justify-between overflow-hidden p-7 text-white sm:p-10 md:min-h-dvh md:p-12" aria-label="Retail Billing introduction">
          <img src="/images/auth-building.png" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-[#061120]/35" aria-hidden="true" />
          <div className="relative flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-md bg-white text-[#102038]"><ReceiptText size={16} strokeWidth={2.25} /></span>
            <span>Retail Billing</span>
          </div>
          <div className="relative max-w-[396px]">
            <h2 className="text-[clamp(1.65rem,3vw,2.65rem)] font-semibold leading-[1.12] tracking-[-0.04em]">
              Smarter billing.<br />Smoother business.
            </h2>
            <p className="mt-4 max-w-[324px] text-sm leading-6 text-white/75">
              Keep sales simple and stay focused on the people behind every purchase.
            </p>
            <span className="mt-6 block h-0.5 w-8 rounded-full bg-white" aria-hidden="true" />
          </div>
        </section>

        <section className="flex items-center justify-center bg-white px-7 py-10 sm:px-12 md:px-9 lg:px-14" aria-label={registering ? "Registration" : "Login"}>
          <div className="w-full max-w-[329px]">
            <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.045em] text-[#171717]">
              {registering ? "Create your account" : "Welcome Back!"}
            </h1>
            <p className="mt-2 text-sm text-[#777]">
              {registering ? "Start making every sale easier." : "Log in to keep your business moving."}
            </p>

            <form onSubmit={handleSubmit(submit)} noValidate className="mt-8 space-y-4">
              {registering && <>
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-medium text-[#242424]">Name</Label>
                  <Input id="name" autoComplete="name" placeholder="Your full name" required maxLength={100} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} {...register("name", { onChange: changeField })} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
                  {errors.name && <p id="name-error" role="alert" className="text-xs text-destructive">{errors.name.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-medium text-[#242424]">Phone</Label>
                  <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="Your phone number" required maxLength={10} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} {...register("phone", { onChange: changeField })} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
                  {errors.phone && <p id="phone-error" role="alert" className="text-xs text-destructive">{errors.phone.message}</p>}
                </div>
              </>}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-[#242424]">Email</Label>
                <Input id="email" type="email" autoComplete="email" placeholder="Enter your email" required maxLength={254} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} {...register("email", { onChange: changeField })} className="h-11 border-[#e7e7e7] text-sm placeholder:text-[#b5b5b5]" />
                {errors.email && <p id="email-error" role="alert" className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-[#242424]">Password</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} placeholder="Enter your password" required minLength={registering ? 8 : undefined} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} {...register("password", { onChange: changeField })} className="h-11 border-[#e7e7e7] pr-11 text-sm placeholder:text-[#b5b5b5]" />
                  <button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute inset-y-0 right-3 flex items-center text-[#8f8f8f] hover:text-[#242424]" aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <p id="password-error" role="alert" className="text-xs text-destructive">{errors.password.message}</p>}
              </div>
              {apiError && <p role="alert" className="text-sm text-destructive">{apiError}</p>}
              <Button type="submit" className="mt-2 h-11 w-full rounded-full bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90" disabled={mutation.isPending}>
                {mutation.isPending ? "Please wait…" : registering ? "Create account" : "Log in"}
              </Button>
            </form>

            <p className="mt-7 text-center text-xs text-[#777]">
              {registering ? "Already have an account? " : "Don’t have an account? "}
              <Link className="font-semibold text-primary hover:underline" to={registering ? "/login" : "/register"}>
                {registering ? "Log in" : "Sign up here"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
