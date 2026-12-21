"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { Input, type InputProps } from "./Input";

export type PasswordInputProps = Omit<InputProps, "type"> & {
  visible?: boolean;
  onToggleVisible?: () => void;
};

export function PasswordInput({
  visible,
  onToggleVisible,
  className,
  ...props
}: PasswordInputProps) {
  const [internalVisible, setInternalVisible] = useState(false);
  const isVisible = visible ?? internalVisible;
  const toggle = onToggleVisible ?? (() => setInternalVisible((v) => !v));

  return (
    <div className="relative">
      <Input
        {...props}
        type={isVisible ? "text" : "password"}
        className={cn("pr-12", className)}
      />
      <button
        type="button"
        aria-label={isVisible ? "Hide password" : "Show password"}
        onClick={toggle}
        className="absolute top-[26px] right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-text-muted hover:text-text-primary"
      >
        {isVisible ? (
          <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
