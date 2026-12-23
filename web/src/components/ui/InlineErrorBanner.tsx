"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";

type InlineErrorBannerProps = {
  message: string;
  onRetry?: () => void;
};

export function InlineErrorBanner({
  message,
  onRetry,
}: InlineErrorBannerProps) {
  return (
    <Card
      variant="warning"
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-status-danger">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </Card>
  );
}
