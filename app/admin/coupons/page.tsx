"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Coupon } from "@/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge, Button, Input, Modal, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    COUPON_CODE: "",
    COUPON_DESC: "",
    COUPON_TYPE: "percent",
    COUPON_VALUE: "10",
    COUPON_MIN_ORDER: "0",
    COUPON_MAX_USES: "100",
    COUPON_EXPIRES_AT: "2028-12-31",
    COUPON_ACTIVE: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons", { cache: "no-store" });
      const data = await res.json();
      setCoupons(data.coupons || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        COUPON_VALUE: Number(form.COUPON_VALUE),
        COUPON_MIN_ORDER: Number(form.COUPON_MIN_ORDER),
        COUPON_MAX_USES: form.COUPON_MAX_USES ? Number(form.COUPON_MAX_USES) : null,
        COUPON_EXPIRES_AT: form.COUPON_EXPIRES_AT ? `${form.COUPON_EXPIRES_AT} 23:59:59` : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to create coupon.", "error");
    else {
      showToast("Coupon created.", "success");
      setOpen(false);
      await load();
    }
  };

  const handleDelete = async (code: string) => {
    await fetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" });
    showToast("Coupon deleted.", "success");
    await load();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Discount Coupons</h1>
          <p className="text-sm text-muted">Extension table backing CART.CART_COUPON validation and limits.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add Coupon
        </Button>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
              <th className="px-6 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Min Order</th>
              <th className="px-4 py-3 font-medium">Uses</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {coupons.map((c) => (
              <tr key={c.COUPON_CODE}>
                <td className="px-6 py-3.5">
                  <span className="font-mono font-bold text-brand-700">{c.COUPON_CODE}</span>
                  <p className="text-xs text-muted">{c.COUPON_DESC}</p>
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums">
                  {c.COUPON_TYPE === "percent" ? `${c.COUPON_VALUE}%` : formatCurrency(c.COUPON_VALUE)}
                </td>
                <td className="px-4 py-3.5 tabular-nums">{formatCurrency(c.COUPON_MIN_ORDER)}</td>
                <td className="px-4 py-3.5 tabular-nums">
                  {c.COUPON_USED_COUNT} / {c.COUPON_MAX_USES ?? "∞"}
                </td>
                <td className="px-4 py-3.5 text-xs text-muted">{formatDate(c.COUPON_EXPIRES_AT)}</td>
                <td className="px-4 py-3.5">
                  <Badge status={c.COUPON_ACTIVE ? "active" : "archived"} label={c.COUPON_ACTIVE ? "Active" : "Inactive"} />
                </td>
                <td className="px-6 py-3.5 text-right">
                  <button onClick={() => handleDelete(c.COUPON_CODE)} className="p-1.5 text-muted hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Coupon">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Coupon Code" required value={form.COUPON_CODE} onChange={(e) => setForm({ ...form, COUPON_CODE: e.target.value.toUpperCase() })} placeholder="SUMMER20" />
          <Input label="Description" value={form.COUPON_DESC} onChange={(e) => setForm({ ...form, COUPON_DESC: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={form.COUPON_TYPE} onChange={(e) => setForm({ ...form, COUPON_TYPE: e.target.value })}>
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed ($)</option>
            </Select>
            <Input label="Value" type="number" step="0.01" min="0.01" required value={form.COUPON_VALUE} onChange={(e) => setForm({ ...form, COUPON_VALUE: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Min Order ($)" type="number" min="0" value={form.COUPON_MIN_ORDER} onChange={(e) => setForm({ ...form, COUPON_MIN_ORDER: e.target.value })} />
            <Input label="Max Uses" type="number" min="1" value={form.COUPON_MAX_USES} onChange={(e) => setForm({ ...form, COUPON_MAX_USES: e.target.value })} />
            <Input label="Expires On" type="date" value={form.COUPON_EXPIRES_AT} onChange={(e) => setForm({ ...form, COUPON_EXPIRES_AT: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Coupon</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
