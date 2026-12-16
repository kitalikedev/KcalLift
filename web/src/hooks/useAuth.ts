"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { setDemoModeEnabled } from "@/hooks/useDemoMode";
import { loginSchema, signupSchema, type LoginInput, type SignupInput } from "@/lib/validators";
import { kcalliftApi } from "@/services/api";

export type FieldErrors = Record<string, string>;

export function useAuth() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearErrors = useCallback(() => {
    setFormError(null);
    setFieldErrors({});
  }, []);

  const login = useCallback(
    async (values: LoginInput) => {
      clearErrors();
      const parsed = loginSchema.safeParse(values);
      if (!parsed.success) {
        const nextErrors: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "");
          if (key && !nextErrors[key]) nextErrors[key] = issue.message;
        }
        setFieldErrors(nextErrors);
        return false;
      }

      setIsSubmitting(true);
      try {
        const res = await kcalliftApi.auth.login(parsed.data);
        if (res.error) {
          setFormError(res.error.message);
          if (res.error.fields) setFieldErrors(res.error.fields);
          return false;
        }
        router.push(res.data.onboarding_completed ? "/dashboard" : "/onboarding");
        return true;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearErrors, router],
  );

  const loginDemo = useCallback(async () => {
    clearErrors();
    setIsDemoLoading(true);
    try {
      const res = await kcalliftApi.auth.loginDemo();
      if (res.error) {
        setFormError(res.error.message);
        return false;
      }
      setDemoModeEnabled(true);
      router.push("/dashboard");
      return true;
    } finally {
      setIsDemoLoading(false);
    }
  }, [clearErrors, router]);

  const signup = useCallback(
    async (values: SignupInput) => {
      clearErrors();
      const parsed = signupSchema.safeParse(values);
      if (!parsed.success) {
        const nextErrors: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "");
          if (key && !nextErrors[key]) nextErrors[key] = issue.message;
        }
        setFieldErrors(nextErrors);
        return false;
      }

      setIsSubmitting(true);
      try {
        const res = await kcalliftApi.auth.signup(parsed.data);
        if (res.error) {
          setFormError(res.error.message);
          if (res.error.fields) setFieldErrors(res.error.fields);
          return false;
        }
        router.push("/onboarding");
        return true;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearErrors, router],
  );

  return {
    isSubmitting,
    isDemoLoading,
    formError,
    fieldErrors,
    clearErrors,
    login,
    loginDemo,
    signup,
  };
}
