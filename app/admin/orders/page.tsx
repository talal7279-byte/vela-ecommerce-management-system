"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Order } from "@/types";
import { ORDER_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge, PageLoader } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = filter ? `&status=${filter}` : "";
      const res = await fetch(`/api/orders?scope=all${qs}`, { cache: "no-store" });
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const quickStatus = async (orderId: number, status: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ORD_STATUS: status }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to update order.", "error");
    else {
      showToast(data.message || "Order updated.", "success");
      await load();
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Orders</h1>
          <p className="text-sm text-muted">Process, fulfill, inspect line items, or cancel customer orders.</p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Total</th>
                <th className="px-6 py-3 font-medium text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.ORDER_ID} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5">
                    <span className="font-mono font-semibold text-ink">#{o.ORDER_ID}</span>
                    <div className="text-xs text-muted">{formatDate(o.ORD_DATE)}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-ink">
                      {o.CUST_FNAME} {o.CUST_LNAME}
                    </p>
                    <p className="text-xs text-muted">{o.ADDR_CITY}</p>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">{o.item_count || 0}</td>
                  <td className="px-4 py-3.5">
                    {o.PAY_STATUS ? <Badge status={o.PAY_STATUS} /> : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={o.ORD_STATUS}
                      onChange={(e) => quickStatus(o.ORDER_ID, e.target.value)}
                      className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium capitalize"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                    {formatCurrency(o.ORD_TOTAL)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      href={`/admin/orders/${o.ORDER_ID}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
