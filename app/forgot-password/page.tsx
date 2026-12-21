"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Input } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setPreviewUrl(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || data.error);
      if (data.previewResetUrl) setPreviewUrl(data.previewResetUrl);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-line bg-white p-8 shadow-card space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Reset Password</h1>
          <p className="text-sm text-muted">
            Enter your account email and we will generate a single-use reset token.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button type="submit" loading={loading} className="w-full">
            Request Reset Link
          </Button>
        </form>

        {message && (
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900 space-y-2">
            <p>{message}</p>
            {previewUrl && (
              <Link
                href={previewUrl}
                className="inline-block font-semibold text-brand-700 underline text-xs"
              >
                Development Preview: Open Reset Password Link &rarr;
              </Link>
            )}
          </div>
        )}

        <p className="text-center text-sm">
          <Link href="/login" className="text-muted hover:text-ink">
            &larr; Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
