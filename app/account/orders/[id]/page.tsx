"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Truck, MapPin, CreditCard } from "lucide-react";
import { Order } from "@/types";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Badge, Button, ConfirmDialog, PageLoader } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        setOrder(null);
        return;
      }
      const data = await res.json();
      setOrder(data.order);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.ORDER_ID}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ORD_STATUS: "cancelled" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not cancel order.", "error");
        return;
      }
      showToast("Order cancelled and inventory restored.", "success");
      setCancelOpen(false);
      await load();
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!order) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center space-y-3">
        <h1 className="text-xl font-bold text-ink">Order not found</h1>
        <Link href="/account/orders" className="text-sm text-brand-700 hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const canCancel = ["pending", "confirmed"].includes(order.ORD_STATUS);
  const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;
  const activeStepIdx = STEPS.indexOf(order.ORD_STATUS as (typeof STEPS)[number]);

  return (
    <div className="space-y-6">
      <Link
        href="/account/orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Orders
      </Link>

      <div className="rounded-2xl border border-line bg-white p-6 space-y-6 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-mono text-ink">Order #{order.ORDER_ID}</h1>
              <Badge status={order.ORD_STATUS} />
            </div>
            <p className="text-sm text-muted mt-1">Placed {formatDateTime(order.ORD_DATE)}</p>
          </div>
          {canCancel && (
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              Cancel Order
            </Button>
          )}
        </div>

        {/* Visual Order Progress Timeline */}
        {order.ORD_STATUS !== "cancelled" && (
          <div className="py-2">
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((step, idx) => {
                const done = activeStepIdx >= idx;
                const current = activeStepIdx === idx;
                return (
                  <div key={step} className="space-y-2">
                    <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          done ? "w-full bg-brand-600" : "w-0"
                        } ${current ? "animate-pulse" : ""}`}
                      />
                    </div>
                    <p
                      className={`text-[11px] font-medium capitalize text-center ${
                        done ? "text-brand-700" : "text-muted"
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="divide-y divide-line">
          {order.items?.map((item) => (
            <div key={item.PRODUCT_ID} className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex items-center gap-3.5">
                <img
                  src={item.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
                  alt={item.PROD_NAME || "Product"}
                  className="h-14 w-14 rounded-xl border border-line object-cover bg-[#EFECE6]"
                />
                <div>
                  <Link
                    href={`/products/${item.PRODUCT_ID}`}
                    className="text-sm font-semibold text-ink hover:text-brand-700"
                  >
                    {item.PROD_NAME}
                  </Link>
                  <p className="text-xs text-muted tabular-nums">
                    Qty {item.OI_QTY} &times; {formatCurrency(item.OI_UNIT_PRICE)}
                    {Number(item.OI_DISCOUNT) > 0 && ` (-${formatCurrency(item.OI_DISCOUNT)} disc.)`}
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold text-ink tabular-nums">
                {formatCurrency(item.OI_LINE_TOTAL)}
              </span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-line pt-4 max-w-xs ml-auto space-y-1.5 text-sm">
          {Number(order.ORD_DISCOUNT) > 0 && (
            <div className="flex justify-between text-brand-700">
              <span>Discount {order.ORD_COUPON ? `(${order.ORD_COUPON})` : ""}</span>
              <span className="tabular-nums">-{formatCurrency(order.ORD_DISCOUNT)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted">Shipping</span>
            <span className="tabular-nums">{formatCurrency(order.ORD_SHIPPING)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-ink pt-1.5 border-t border-line">
            <span>Order Total</span>
            <span className="tabular-nums">{formatCurrency(order.ORD_TOTAL)}</span>
          </div>
        </div>
      </div>

      {/* Shipping & Payment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-line bg-white p-5 space-y-2 text-sm">
          <h3 className="font-semibold text-ink flex items-center gap-2">
            <MapPin className="h-4 w-4 text-brand-700" /> Shipping Address
          </h3>
          <p className="text-ink">{order.ADDR_LINE1}</p>
          <p className="text-muted">
            {order.ADDR_CITY}, {order.ADDR_STATE} {order.ADDR_POSTAL}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5 space-y-2 text-sm">
          <h3 className="font-semibold text-ink flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-700" /> Payment Details
          </h3>
          {order.payment ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-muted">Status:</span>
                <Badge status={order.payment.PAY_STATUS} />
              </div>
              <p className="text-muted">
                Method:{" "}
                <span className="text-ink font-medium">
                  {PAYMENT_METHOD_LABELS[order.payment.PAY_METHOD] || order.payment.PAY_METHOD}
                </span>
              </p>
              <p className="text-xs font-mono text-muted">Ref: {order.payment.PAY_REF || "—"}</p>
            </>
          ) : (
            <p className="text-muted">No payment record found.</p>
          )}
        </div>
      </div>

      {/* Shipment Tracking */}
      <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
        <h3 className="font-semibold text-ink flex items-center gap-2">
          <Truck className="h-4 w-4 text-brand-700" /> Shipment Tracking
        </h3>
        {!order.shipments || order.shipments.length === 0 ? (
          <p className="text-sm text-muted">
            Your order has not been dispatched yet. A tracking number will appear once shipped.
          </p>
        ) : (
          <div className="space-y-3">
            {order.shipments.map((s) => (
              <div
                key={s.SHIP_ID}
                className="rounded-xl border border-line bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-ink">
                      {s.SHIP_TRACKING}
                    </span>
                    <Badge status={s.SHIP_STATUS} />
                  </div>
                  <p className="text-xs text-muted">
                    {s.CAR_NAME} &middot; {s.CAR_SERVICE} &middot; Dispatched{" "}
                    {formatDateTime(s.SHIP_DATE)}
                  </p>
                </div>
                <div className="text-xs text-muted space-y-0.5 sm:text-right">
                  {s.SHIP_ESTIMATED && <p>Est. Delivery: {formatDateTime(s.SHIP_ESTIMATED)}</p>}
                  {s.SHIP_DELIVERED && (
                    <p className="text-brand-700 font-medium">
                      Delivered: {formatDateTime(s.SHIP_DELIVERED)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Order?"
        message={`Cancelling Order #${order.ORDER_ID} will automatically restore all item quantities back to warehouse inventory.`}
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
