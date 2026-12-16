"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/features/auth/AuthShell";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const {
    isSubmitting,
    isDemoLoading,
    formError,
    fieldErrors,
    login,
    loginDemo,
  } = useAuth();

  const [email, setEmail] = useState("alex@kcallift.app");
  const [password, setPassword] = useState("DemoPass123!");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await login({ email, password });
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to sync your meals, macros, and weekly workout split."
      formError={formError}
      footer={
        <>
          New to KcalLift?{" "}
          <Link
            href="/signup"
            prefetch
            className="font-semibold text-accent hover:text-accent-hover"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          placeholder="alex@kcallift.app"
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            className="pr-12"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((v) => !v)}
            className="absolute top-[26px] right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-text-muted hover:text-text-primary"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <div className="relative py-1 text-center text-xs text-text-muted">
        <span className="bg-bg-surface px-2">or explore instantly</span>
      </div>

      <Button
        variant="secondary"
        fullWidth
        isLoading={isDemoLoading}
        onClick={loginDemo}
      >
        <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
        Continue as Demo Athlete
      </Button>
    </AuthShell>
  );
}
