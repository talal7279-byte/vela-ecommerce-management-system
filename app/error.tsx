"use client";

import React from "react";
import { Button } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
      <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
      <p className="text-sm text-muted">
        {error.message || "An unexpected error occurred while loading this view."}
      </p>
      <Button onClick={reset}>Try Again</Button>
    </div>
  );
}
