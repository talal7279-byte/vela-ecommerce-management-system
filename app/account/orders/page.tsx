"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ArrowRight } from "lucide-react";
import { Order } from "@/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge, Button, EmptyState, PageLoader } from "@/components/ui";

export default function OrdersHistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader text="Loading order history..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Order History</h1>
        <p className="text-sm text-muted">Track fulfillment progress, payment status, and shipments.</p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white">
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No orders yet"
            description="Once you place an order, it will appear here with live tracking updates."
            action={
              <Link href="/shop">
                <Button>Start Shopping</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order, idx) => (
            <Link
              key={order.ORDER_ID}
              href={`/account/orders/${order.ORDER_ID}`}
              style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
              className="animate-fade-in-up flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 hover:border-brand-300 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-semibold text-ink">
                    Order #{order.ORDER_ID}
                  </span>
                  <Badge status={order.ORD_STATUS} />
                  {order.PAY_STATUS && (
                    <Badge status={order.PAY_STATUS} label={`Pay: ${order.PAY_STATUS}`} />
                  )}
                </div>
                <p className="text-xs text-muted">
                  Placed on {formatDate(order.ORD_DATE)} &middot; {order.item_count || 0} item(s)
                  &middot; {order.ADDR_CITY}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-base font-bold text-ink tabular-nums">
                  {formatCurrency(order.ORD_TOTAL)}
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
