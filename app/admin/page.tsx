"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { DashboardStats } from "@/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge, DashboardSkeleton } from "@/components/ui";
import { OrderStatusChart, SalesChart } from "@/components/admin/SalesChart";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load dashboard.");
        setStats(d);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {error}
      </div>
    );
  }
  if (!stats) return null;

  const kpis = [
    { label: "Total Sales", value: formatCurrency(stats.total_sales), icon: DollarSign, tone: "text-brand-700 bg-brand-50" },
    { label: "Total Orders", value: stats.total_orders.toLocaleString(), icon: ShoppingBag, tone: "text-sky-700 bg-sky-50" },
    { label: "Customers", value: stats.total_customers.toLocaleString(), icon: Users, tone: "text-indigo-700 bg-indigo-50" },
    { label: "Products", value: stats.total_products.toLocaleString(), icon: Package, tone: "text-slate-700 bg-slate-100" },
    { label: "Low Stock SKUs", value: stats.low_stock_count.toLocaleString(), icon: AlertTriangle, tone: "text-amber-700 bg-amber-50" },
    { label: "Pending Orders", value: stats.pending_orders.toLocaleString(), icon: Clock, tone: "text-rose-700 bg-rose-50" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Dashboard Overview</h1>
          <p className="text-sm text-muted">
            Live SQL metrics across orders, customers, inventory, and warehouses.
          </p>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors self-start"
        >
          Manage Catalog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(({ label, value, icon: Icon, tone }, idx) => (
          <div
            key={label}
            style={{ animationDelay: `${idx * 55}ms` }}
            className="animate-fade-in-up rounded-2xl border border-line bg-white p-4 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
          >
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${tone}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-muted">{label}</p>
              <p className="text-xl font-bold text-ink tabular-nums mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-line bg-white p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink">Monthly Sales Revenue</h2>
            <p className="text-xs text-muted">Excludes cancelled orders</p>
          </div>
          <SalesChart data={stats.sales_by_month} />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-line bg-white p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink">Orders by Status</h2>
            <p className="text-xs text-muted">Current distribution</p>
          </div>
          <OrderStatusChart data={stats.orders_by_status} />
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-7 rounded-2xl border border-line bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs text-muted">
                  <th className="px-6 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stats.recent_orders.map((o) => (
                  <tr key={o.ORDER_ID} className="hover:bg-canvas/50 transition-colors">
                    <td className="px-6 py-3.5">
                      <Link
                        href={`/admin/orders/${o.ORDER_ID}`}
                        className="font-mono font-semibold text-brand-700 hover:underline"
                      >
                        #{o.ORDER_ID}
                      </Link>
                      <div className="text-[11px] text-muted">{formatDate(o.ORD_DATE)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">
                        {o.CUST_FNAME} {o.CUST_LNAME}
                      </p>
                      <p className="text-xs text-muted">{o.CUST_EMAIL}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={o.ORD_STATUS} />
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-ink">
                      {formatCurrency(o.ORD_TOTAL)}
                    </td>
                  </tr>
                ))}
                {stats.recent_orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-muted">
                      No orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="lg:col-span-5 rounded-2xl border border-line bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Low-Stock Alerts</h2>
            <Link
              href="/admin/inventory?lowStock=1"
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              Manage stock
            </Link>
          </div>
          <div className="divide-y divide-line">
            {stats.low_stock_items.map((item) => (
              <div
                key={`${item.WAREHOUSE_ID}-${item.PRODUCT_ID}`}
                className="flex items-center justify-between px-6 py-3.5 text-sm"
              >
                <div className="min-w-0 pr-3">
                  <p className="font-medium text-ink truncate">{item.PROD_NAME}</p>
                  <p className="text-xs text-muted">
                    {item.WH_NAME} &middot; Bin {item.INV_BIN || "—"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                    {item.INV_QTY} / {item.INV_REORDER_LVL}
                  </span>
                </div>
              </div>
            ))}
            {stats.low_stock_items.length === 0 && (
              <div className="px-6 py-8 text-center text-sm text-muted">
                All SKUs are above reorder thresholds.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-semibold text-ink mb-4">Top-Selling Products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {stats.top_products.map((tp) => (
            <div key={tp.PRODUCT_ID} className="rounded-xl border border-line bg-canvas/60 p-4">
              <p className="text-sm font-semibold text-ink line-clamp-1">{tp.PROD_NAME}</p>
              <p className="text-xs text-muted mt-1 tabular-nums">{tp.units_sold} units sold</p>
              <p className="text-base font-bold text-brand-700 mt-2 tabular-nums">
                {formatCurrency(tp.revenue)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
