"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Truck, ShieldCheck, CreditCard, Plus } from "lucide-react";
import { Address, Carrier, PaymentMethod } from "@/types";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/useToast";
import { Button, Input, Modal, PageLoader, Select, Textarea } from "@/components/ui";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<number>(0);
  const [selectedCarrier, setSelectedCarrier] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const [addrModal, setAddrModal] = useState(false);
  const [newAddr, setNewAddr] = useState({
    ADDR_LINE1: "",
    ADDR_CITY: "",
    ADDR_STATE: "",
    ADDR_POSTAL: "",
    ADDR_TYPE: "shipping",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([
        fetch("/api/addresses", { cache: "no-store" }),
        fetch("/api/carriers", { cache: "no-store" }),
      ]);
      const aData = await aRes.json();
      const cData = await cRes.json();
      const addrList: Address[] = aData.addresses || [];
      const carList: Carrier[] = cData.carriers || [];
      setAddresses(addrList);
      setCarriers(carList);
      if (addrList.length > 0 && !selectedAddress) setSelectedAddress(addrList[0].ADDRESS_ID);
      if (carList.length > 0 && !selectedCarrier) setSelectedCarrier(carList[0].CARRIER_ID);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAddr),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not save address.", "error");
      return;
    }
    showToast("Address added.", "success");
    setAddrModal(false);
    setNewAddr({ ADDR_LINE1: "", ADDR_CITY: "", ADDR_STATE: "", ADDR_POSTAL: "", ADDR_TYPE: "shipping" });
    await loadData();
    setSelectedAddress(data.ADDRESS_ID);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress || !selectedCarrier) {
      showToast("Please select a shipping address and carrier.", "error");
      return;
    }
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addressId: selectedAddress,
          carrierId: selectedCarrier,
          paymentMethod,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Checkout failed.", "error");
        return;
      }
      await refreshCart();
      showToast(`Order #${data.orderId} placed successfully!`, "success");
      router.push(`/account/orders/${data.orderId}`);
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <PageLoader text="Preparing checkout..." />;

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-ink">Your cart is empty</h1>
        <p className="text-sm text-muted">Add items to your cart before proceeding to checkout.</p>
        <Link href="/shop">
          <Button>Return to Shop</Button>
        </Link>
      </div>
    );
  }

  const chosenCarrier = carriers.find((c) => c.CARRIER_ID === selectedCarrier);
  const shippingFee = Number(chosenCarrier?.CAR_RATE || 0);
  const finalTotal = Math.max(0, Number((cart.subtotal - cart.discount + shippingFee).toFixed(2)));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Checkout</h1>
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border transition-colors ${selectedAddress ? "bg-brand-50 border-brand-200 text-brand-700" : "bg-white border-line text-muted"}`}>
            1. Address
          </span>
          <span className="text-zinc-300">/</span>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border transition-colors ${selectedCarrier ? "bg-brand-50 border-brand-200 text-brand-700" : "bg-white border-line text-muted"}`}>
            2. Carrier
          </span>
          <span className="text-zinc-300">/</span>
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 border bg-brand-50 border-brand-200 text-brand-700">
            3. Payment
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Address */}
          <section className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-700" />
                1. Shipping Address
              </h2>
              <Button variant="outline" size="sm" onClick={() => setAddrModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Add Address
              </Button>
            </div>

            {addresses.length === 0 ? (
              <p className="text-sm text-muted">
                No saved addresses yet. Add one to complete checkout.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((a) => (
                  <label
                    key={a.ADDRESS_ID}
                    className={`rounded-xl border p-4 cursor-pointer transition-all ${
                      selectedAddress === a.ADDRESS_ID
                        ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-600"
                        : "border-line hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddress === a.ADDRESS_ID}
                        onChange={() => setSelectedAddress(a.ADDRESS_ID)}
                        className="mt-1 text-brand-600"
                      />
                      <div className="text-sm">
                        <p className="font-medium text-ink">{a.ADDR_LINE1}</p>
                        <p className="text-muted">
                          {a.ADDR_CITY}, {a.ADDR_STATE} {a.ADDR_POSTAL}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-brand-700 mt-1">
                          {a.ADDR_TYPE}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* Step 2: Carrier */}
          <section className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-700" />
              2. Delivery Carrier &amp; Rate
            </h2>
            <div className="space-y-2.5">
              {carriers.map((c) => (
                <label
                  key={c.CARRIER_ID}
                  className={`flex items-center justify-between rounded-xl border p-4 cursor-pointer transition-all ${
                    selectedCarrier === c.CARRIER_ID
                      ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-600"
                      : "border-line hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="carrier"
                      checked={selectedCarrier === c.CARRIER_ID}
                      onChange={() => setSelectedCarrier(c.CARRIER_ID)}
                      className="text-brand-600"
                    />
                    <div className="text-sm">
                      <p className="font-medium text-ink">{c.CAR_NAME}</p>
                      <p className="text-muted">{c.CAR_SERVICE}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    {formatCurrency(c.CAR_RATE)}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Step 3: Payment */}
          <section className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand-700" />
              3. Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ["cod", "Cash on Delivery", "Pay when your package arrives."],
                  ["bank_transfer", "Bank Transfer", "Remains pending until verified."],
                  ["card", "Card / Online Gateway", "Verified via Stripe when configured."],
                ] as const
              ).map(([method, title, desc]) => (
                <label
                  key={method}
                  className={`rounded-xl border p-4 cursor-pointer transition-all ${
                    paymentMethod === method
                      ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-600"
                      : "border-line hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      className="mt-1 text-brand-600"
                    />
                    <div className="text-sm">
                      <p className="font-medium text-ink">{title}</p>
                      <p className="text-xs text-muted mt-0.5">{desc}</p>
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="rounded-xl bg-canvas border border-line px-4 py-3 text-xs text-muted flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
              <span>
                All orders are created with payment status <strong>pending</strong> and are never
                marked as paid without verified payment confirmation or webhook verification.
              </span>
            </div>

            <Textarea
              label="Order Notes (Optional)"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions, gate code, gift note..."
            />
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-line bg-white p-6 space-y-5">
            <h2 className="text-lg font-semibold text-ink">Order Summary</h2>
            <div className="divide-y divide-line max-h-72 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.PRODUCT_ID} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
                      alt={item.PROD_NAME}
                      className="h-12 w-12 rounded-lg object-cover border border-line bg-[#EFECE6]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{item.PROD_NAME}</p>
                      <p className="text-xs text-muted tabular-nums">Qty {item.CI_QTY}</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-ink tabular-nums shrink-0">
                    {formatCurrency(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="tabular-nums">{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-brand-700">
                  <span>Discount ({cart.CART_COUPON})</span>
                  <span className="tabular-nums">-{formatCurrency(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Shipping ({chosenCarrier?.CAR_NAME || "—"})</span>
                <span className="tabular-nums">{formatCurrency(shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(finalTotal)}</span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full"
              loading={placing}
              disabled={!selectedAddress || !selectedCarrier}
              onClick={handlePlaceOrder}
            >
              Place Order &middot; {formatCurrency(finalTotal)}
            </Button>
          </div>
        </aside>
      </div>

      {/* Add Address Modal */}
      <Modal
        open={addrModal}
        onClose={() => setAddrModal(false)}
        title="Add Shipping Address"
      >
        <form onSubmit={handleSaveAddress} className="space-y-4">
          <Input
            label="Street Address"
            required
            value={newAddr.ADDR_LINE1}
            onChange={(e) => setNewAddr({ ...newAddr, ADDR_LINE1: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              required
              value={newAddr.ADDR_CITY}
              onChange={(e) => setNewAddr({ ...newAddr, ADDR_CITY: e.target.value })}
            />
            <Input
              label="State / Province"
              required
              value={newAddr.ADDR_STATE}
              onChange={(e) => setNewAddr({ ...newAddr, ADDR_STATE: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Postal Code"
              required
              value={newAddr.ADDR_POSTAL}
              onChange={(e) => setNewAddr({ ...newAddr, ADDR_POSTAL: e.target.value })}
            />
            <Select
              label="Address Type"
              value={newAddr.ADDR_TYPE}
              onChange={(e) => setNewAddr({ ...newAddr, ADDR_TYPE: e.target.value })}
            >
              <option value="shipping">Shipping</option>
              <option value="billing">Billing</option>
              <option value="both">Both</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setAddrModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Address</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
