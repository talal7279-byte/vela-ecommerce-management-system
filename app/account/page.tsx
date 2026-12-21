"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { Button, Input, PageLoader } from "@/components/ui";
import { formatDate } from "@/lib/format";

export default function AccountProfilePage() {
  const { user, loading, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ fname: "", lname: "", phone: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        fname: user.fname || "",
        lname: user.lname || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update profile.", "error");
        return;
      }
      await refreshUser();
      showToast("Profile updated successfully.", "success");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!user) return null;

  return (
    <div className="rounded-2xl border border-line bg-white p-6 sm:p-8 space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="text-2xl font-bold text-ink">My Profile</h1>
        <p className="text-sm text-muted mt-0.5">
          Member since {formatDate(user.joinDate)} &middot; Role:{" "}
          <span className="capitalize font-medium text-ink">{user.role}</span>
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 max-w-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="First Name"
            required
            value={form.fname}
            onChange={(e) => setForm({ ...form, fname: e.target.value })}
          />
          <Input
            label="Last Name"
            required
            value={form.lname}
            onChange={(e) => setForm({ ...form, lname: e.target.value })}
          />
        </div>
        <Input label="Email Address" value={user.email} disabled className="bg-canvas text-muted" />
        <Input
          label="Phone Number"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="+92-300-0000000"
        />
        <Button type="submit" loading={saving}>
          Save Changes
        </Button>
      </form>
    </div>
  );
}
