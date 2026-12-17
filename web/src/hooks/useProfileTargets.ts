"use client";

import { useEffect, useState } from "react";
import { kcalliftApi } from "@/services/api";
import type { UserProfile } from "@/types/api";

const listeners = new Set<() => void>();

export function notifyProfileUpdated(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function useProfileTargets() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const bump = () => setRevision((r) => r + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await kcalliftApi.profile.get();
      if (!cancelled && !res.error && res.data) {
        setProfile(res.data);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [revision]);

  return {
    profile,
    isLoading: profile === null,
  };
}
