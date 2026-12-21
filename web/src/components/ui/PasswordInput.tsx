"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "./Input";

export type PasswordInputProps = Omit<InputProps, "type" | "endAdornment"> & {
  visible?: boolean;
  onToggleVisible?: () => void;
};

export function PasswordInput({
  visible,
  onToggleVisible,
  ...props
}: PasswordInputProps) {
  const [internalVisible, setInternalVisible] = useState(false);
  const isVisible = visible ?? internalVisible;
  const toggle = onToggleVisible ?? (() => setInternalVisible((v) => !v));

  return (
    <Input
      {...props}
      type={isVisible ? "text" : "password"}
      endAdornment={
        <button
          type="button"
          aria-label={isVisible ? "Hide password" : "Show password"}
          onClick={toggle}
          className="absolute right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-text-muted hover:text-text-primary"
        >
          {isVisible ? (
            <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}
