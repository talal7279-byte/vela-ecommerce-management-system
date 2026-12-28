
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fname: "",
    lname: "",
    email: "",
    phone: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Validate form before sending it to the backend
  const validateForm = () => {
    const errors: Record<string, string> = {};

    const nameRegex = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

    if (!form.fname.trim()) {
      errors.fname = "First name is required.";
    } else if (!nameRegex.test(form.fname.trim())) {
      errors.fname = "Use letters only. Numbers and special characters are not allowed.";
    }

    if (!form.lname.trim()) {
      errors.lname = "Last name is required.";
    } else if (!nameRegex.test(form.lname.trim())) {
      errors.lname = "Use letters only. Numbers and special characters are not allowed.";
    }

    if (!form.email.trim()) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (form.phone.trim() && !/^\+?[0-9\s()-]{7,20}$/.test(form.phone.trim())) {
      errors.phone = "Enter a valid phone number.";
    }

    if (form.password.length < 8) {
      errors.password = "Password must contain at least 8 characters.";
    } else if (
      !/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/[0-9]/.test(form.password) ||
      !/[^A-Za-z0-9]/.test(form.password)
    ) {
      errors.password =
        "Password must include uppercase, lowercase, a number, and a special character.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      await refreshUser();

      showToast("Account created! Welcome to Vela.", "success");

      router.push("/account");
      router.refresh();
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-line bg-white p-8 shadow-card space-y-6 animate-scale-in">

        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Create Account
          </h1>

          <p className="text-sm text-muted">
            Shop faster, save addresses, and track deliveries in real time.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Input
                label="First Name"
                required
                value={form.fname}
                onChange={(e) => {
                  setForm({ ...form, fname: e.target.value });
                  setFieldErrors({ ...fieldErrors, fname: "" });
                }}
              />

              {fieldErrors.fname && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.fname}
                </p>
              )}
            </div>

            <div>
              <Input
                label="Last Name"
                required
                value={form.lname}
                onChange={(e) => {
                  setForm({ ...form, lname: e.target.value });
                  setFieldErrors({ ...fieldErrors, lname: "" });
                }}
              />

              {fieldErrors.lname && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.lname}
                </p>
              )}
            </div>
          </div>

          <div>
            <Input
              label="Email Address"
              type="email"
              required
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                setFieldErrors({ ...fieldErrors, email: "" });
              }}
            />

            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <Input
              label="Phone (Optional)"
              value={form.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
                setFieldErrors({ ...fieldErrors, phone: "" });
              }}
              placeholder="+92-300-0000000"
            />

            {fieldErrors.phone && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div>
            <Input
              label="Password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => {
                setForm({ ...form, password: e.target.value });
                setFieldErrors({ ...fieldErrors, password: "" });
              }}
              placeholder="Minimum 8 characters"
            />

            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.password}
              </p>
            )}

            <p className="mt-1 text-xs text-muted">
              Use uppercase, lowercase, a number, and a special character.
            </p>
          </div>

          <Button
            type="submit"
            size="lg"
            loading={loading}
            className="w-full"
          >
            Create Account
          </Button>

        </form>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-700 hover:underline"
          >
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}
