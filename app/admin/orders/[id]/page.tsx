"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Truck, CreditCard, ShieldCheck } from "lucide-react";
import { Carrier, Order } from "@/types";
import { ORDER_STATUSES, PAYMENT_METHOD_LABELS, SHIPMENT_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Badge, Button, Input, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);

  const [payRef, setPayRef] = useState("");
  const [verifiedCheck, setVerifiedCheck] = useState(false);

  const [shipCarrier, setShipCarrier] = useState("");
  const [shipStatus, setShipStatus] = useState("packed");
  const [shipEst, setShipEst] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, cRes] = await Promise.all([
        fetch(`/api/orders/${params.id}`, { cache: "no-store" }),
        fetch("/api/carriers", { cache: "no-store" }),
      ]);
      const oData = await oRes.json();
      const cData = await cRes.json();
      setOrder(oData.order || null);
      setPayRef(oData.order?.payment?.PAY_REF || "");
      const list: Carrier[] = cData.carriers || [];
      setCarriers(list);
      if (list.length > 0 && !shipCarrier) setShipCarrier(String(list[0].CARRIER_ID));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateOrderStatus = async (status: string) => {
    if (!order) return;
    const res = await fetch(`/api/orders/${order.ORDER_ID}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ORD_STATUS: status }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Update failed.", "error");
    else {
      showToast(data.message || "Order status updated.", "success");
      await load();
    }
  };

  const confirmPayment = async () => {
    if (!order) return;
    const res = await fetch(`/api/admin/payments/${order.ORDER_ID}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        PAY_STATUS: "paid",
        PAY_REF: payRef,
        verifiedConfirmation: verifiedCheck,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Payment verification failed.", "error");
    else {
      showToast("Payment marked verified & paid.", "success");
      await load();
    }
  };

  const createShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    const res = await fetch("/api/admin/shipments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ORDER_ID: order.ORDER_ID,
        CARRIER_ID: Number(shipCarrier),
        SHIP_STATUS: shipStatus,
        SHIP_ESTIMATED: shipEst || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to create shipment.", "error");
    else {
      showToast(`Shipment created: ${data.SHIP_TRACKING}`, "success");
      await load();
    }
  };

  if (loading) return <PageLoader />;
  if (!order) return <div className="p-10 text-center text-muted">Order not found.</div>;

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to Orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono text-ink">Order #{order.ORDER_ID}</h1>
            <Badge status={order.ORD_STATUS} />
          </div>
          <p className="text-sm text-muted mt-1">
            {order.CUST_FNAME} {order.CUST_LNAME} ({order.CUST_EMAIL}) &middot; {formatDateTime(order.ORD_DATE)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={order.ORD_STATUS} onChange={(e) => updateOrderStatus(e.target.value)}>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-line font-semibold text-sm text-ink">Order Items</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-left text-xs text-muted">
              <th className="px-6 py-2.5 font-medium">Product</th>
              <th className="px-4 py-2.5 font-medium text-right">Unit Price</th>
              <th className="px-4 py-2.5 font-medium text-right">Qty</th>
              <th className="px-4 py-2.5 font-medium text-right">Discount</th>
              <th className="px-6 py-2.5 font-medium text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {order.items?.map((i) => (
              <tr key={i.PRODUCT_ID}>
                <td className="px-6 py-3">
                  <p className="font-medium text-ink">{i.PROD_NAME}</p>
                  <p className="text-xs font-mono text-muted">{i.PROD_SKU}</p>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(i.OI_UNIT_PRICE)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{i.OI_QTY}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted">{formatCurrency(i.OI_DISCOUNT)}</td>
                <td className="px-6 py-3 text-right font-semibold tabular-nums">{formatCurrency(i.OI_LINE_TOTAL)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-line px-6 py-4 flex justify-end">
          <div className="w-64 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted">Discount</span><span className="tabular-nums">-{formatCurrency(order.ORD_DISCOUNT)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Shipping</span><span className="tabular-nums">{formatCurrency(order.ORD_SHIPPING)}</span></div>
            <div className="flex justify-between font-bold text-base pt-1 border-t border-line"><span>Total</span><span className="tabular-nums">{formatCurrency(order.ORD_TOTAL)}</span></div>
          </div>
        </div>
      </div>

      {/* Payment Verification & Shipment Creation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-700" /> Payment Verification
          </h2>
          {order.payment && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Method:</span>
                <span className="font-medium">{PAYMENT_METHOD_LABELS[order.payment.PAY_METHOD] || order.payment.PAY_METHOD}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Amount:</span>
                <span className="font-semibold tabular-nums">{formatCurrency(order.payment.PAY_AMOUNT)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Current Status:</span>
                <Badge status={order.payment.PAY_STATUS} />
              </div>

              {order.payment.PAY_STATUS !== "paid" && (
                <div className="border-t border-line pt-4 space-y-3">
                  <Input
                    label="Verified Receipt / Transaction Reference"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="e.g. COD-RECEIPT-8841 or BANK-TXN-9921"
                  />
                  <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifiedCheck}
                      onChange={(e) => setVerifiedCheck(e.target.checked)}
                      className="mt-0.5 rounded text-brand-600"
                    />
                    <span>
                      I confirm payment funds have been verified externally before marking this
                      payment as <strong>paid</strong>.
                    </span>
                  </label>
                  <Button
                    onClick={confirmPayment}
                    disabled={!verifiedCheck || payRef.trim().length < 4}
                    className="w-full"
                  >
                    <ShieldCheck className="h-4 w-4" /> Verify &amp; Mark Paid
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Truck className="h-4 w-4 text-brand-700" /> Shipments
          </h2>

          {order.shipments && order.shipments.length > 0 && (
            <div className="space-y-2">
              {order.shipments.map((s) => (
                <div key={s.SHIP_ID} className="rounded-xl border border-line bg-canvas p-3 text-sm flex items-center justify-between">
                  <div>
                    <p className="font-mono font-semibold text-ink">{s.SHIP_TRACKING}</p>
                    <p className="text-xs text-muted">{s.CAR_NAME} &middot; {s.CAR_SERVICE}</p>
                  </div>
                  <Badge status={s.SHIP_STATUS} />
                </div>
              ))}
            </div>
          )}

          <form onSubmit={createShipment} className="border-t border-line pt-4 space-y-3">
            <p className="text-xs font-semibold text-ink">Create New Shipment</p>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Carrier" value={shipCarrier} onChange={(e) => setShipCarrier(e.target.value)}>
                {carriers.map((c) => (
                  <option key={c.CARRIER_ID} value={c.CARRIER_ID}>{c.CAR_NAME}</option>
                ))}
              </Select>
              <Select label="Status" value={shipStatus} onChange={(e) => setShipStatus(e.target.value)}>
                {SHIPMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                ))}
              </Select>
            </div>
            <Input
              label="Estimated Delivery (optional)"
              type="date"
              value={shipEst}
              onChange={(e) => setShipEst(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="w-full">
              Generate Tracking &amp; Create Shipment
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
