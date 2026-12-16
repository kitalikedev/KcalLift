"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/features/auth/AuthShell";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export default function SignupPage() {
  const { isSubmitting, formError, fieldErrors, signup } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await signup({
      display_name: displayName,
      email,
      password,
      confirm_password: confirmPassword,
    });
  };

  return (
    <AuthShell
      title="Create your athlete account"
      subtitle="Set up your profile and calculate personalized TDEE targets in 3 steps."
      formError={formError}
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            prefetch
            className="font-semibold text-accent hover:text-accent-hover"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Display Name"
          type="text"
          autoComplete="name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          error={fieldErrors.display_name}
          placeholder="Alex Morgan"
        />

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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            helperText="Minimum 8 characters."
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

        <Input
          label="Confirm Password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={fieldErrors.confirm_password}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Create Account &amp; Continue
        </Button>
      </form>
    </AuthShell>
  );
}
