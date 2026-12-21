"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Payment } from "@/types";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Badge, Button, Input, Modal, PageLoader } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Payment | null>(null);
  const [payRef, setPayRef] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payments", { cache: "no-store" });
      const data = await res.json();
      setPayments(data.payments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/admin/payments/${selected.ORDER_ID}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        PAY_STATUS: "paid",
        PAY_REF: payRef,
        verifiedConfirmation: confirmed,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Verification failed.", "error");
    else {
      showToast("Payment verified and recorded as paid.", "success");
      setSelected(null);
      await load();
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Payments</h1>
        <p className="text-sm text-muted">
          Audit payment history. Online and COD payments are never marked paid without verified confirmation.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-6 py-3 font-medium text-right">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((p) => (
                <tr key={p.ORDER_ID} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5">
                    <Link href={`/admin/orders/${p.ORDER_ID}`} className="font-mono font-semibold text-brand-700 hover:underline">
                      #{p.ORDER_ID}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">{p.CUST_FNAME} {p.CUST_LNAME}</td>
                  <td className="px-4 py-3.5 text-muted">{PAYMENT_METHOD_LABELS[p.PAY_METHOD] || p.PAY_METHOD}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted">{p.PAY_REF || "—"}</td>
                  <td className="px-4 py-3.5 text-xs text-muted">{formatDateTime(p.PAY_DATE)}</td>
                  <td className="px-4 py-3.5"><Badge status={p.PAY_STATUS} /></td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{formatCurrency(p.PAY_AMOUNT)}</td>
                  <td className="px-6 py-3.5 text-right">
                    {p.PAY_STATUS === "pending" || p.PAY_STATUS === "authorized" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelected(p);
                          setPayRef(p.PAY_REF || "");
                          setConfirmed(false);
                        }}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Verify
                      </Button>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={`Verify Payment — Order #${selected?.ORDER_ID}`}
      >
        <form onSubmit={handleVerify} className="space-y-4">
          <p className="text-sm text-muted">
            Amount due: <strong className="text-ink tabular-nums">{formatCurrency(selected?.PAY_AMOUNT)}</strong>
          </p>
          <Input
            label="Receipt / Bank / Gateway Reference"
            required
            minLength={4}
            value={payRef}
            onChange={(e) => setPayRef(e.target.value)}
          />
          <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 rounded text-brand-600"
            />
            <span>I confirm payment receipt has been independently verified.</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" disabled={!confirmed || payRef.trim().length < 4}>Mark Paid</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
