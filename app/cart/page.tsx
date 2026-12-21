"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, Tag, ArrowRight, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/useToast";
import { formatCurrency } from "@/lib/format";
import { Button, EmptyState, PageLoader } from "@/components/ui";

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, loading, updateQty, removeItem, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useToast();
  const [couponCode, setCouponCode] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);

  const handleQty = async (productId: number, qty: number) => {
    if (qty < 1) return;
    const res = await updateQty(productId, qty);
    if (!res.ok) showToast(res.error || "Could not update quantity.", "error");
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponBusy(true);
    const res = await applyCoupon(couponCode.trim());
    setCouponBusy(false);
    if (!res.ok) {
      showToast(res.error || "Invalid coupon.", "error");
      return;
    }
    setCouponCode("");
    showToast("Coupon applied!", "success");
  };

  if (authLoading || loading) return <PageLoader text="Loading your cart..." />;

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Sign in to view your cart"
          description="Your cart is persisted securely in MySQL across devices and sessions."
          action={
            <Link href="/login?next=/cart">
              <Button>Sign In</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your cart is empty"
          description="Discover thoughtfully designed essentials and add them to your cart."
          action={
            <Link href="/shop">
              <Button>
                Browse Products <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold tracking-tight text-ink mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Items */}
        <div className="lg:col-span-8 divide-y divide-line border-t border-b border-line">
          {cart.items.map((item, idx) => (
            <div
              key={item.PRODUCT_ID}
              style={{ animationDelay: `${Math.min(idx * 50, 250)}ms` }}
              className="animate-fade-in-up flex gap-5 py-6"
            >
              <Link
                href={`/products/${item.PRODUCT_ID}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#EFECE6] border border-line"
              >
                <img
                  src={item.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
                  alt={item.PROD_NAME}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/products/${item.PRODUCT_ID}`}
                      className="text-base font-semibold text-ink hover:text-brand-700"
                    >
                      {item.PROD_NAME}
                    </Link>
                    <p className="text-xs font-mono text-muted mt-0.5">{item.PROD_SKU}</p>
                  </div>
                  <span className="text-base font-semibold text-ink tabular-nums">
                    {formatCurrency(item.line_total)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <div className="inline-flex items-center rounded-lg border border-line bg-white">
                    <button
                      onClick={() => handleQty(item.PRODUCT_ID, item.CI_QTY - 1)}
                      disabled={item.CI_QTY <= 1}
                      className="p-2 text-muted hover:text-ink disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium tabular-nums">
                      {item.CI_QTY}
                    </span>
                    <button
                      onClick={() => handleQty(item.PRODUCT_ID, item.CI_QTY + 1)}
                      className="p-2 text-muted hover:text-ink"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => removeItem(item.PRODUCT_ID)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-line bg-white p-6 space-y-5">
            <h2 className="text-lg font-semibold text-ink">Order Summary</h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-medium text-ink flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-brand-700" />
                Discount Coupon
              </label>
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="WELCOME10"
                  className="flex-1 rounded-lg border border-line bg-canvas px-3 py-2 text-sm uppercase font-mono focus:border-brand-600 focus:outline-none"
                />
                <Button type="submit" variant="outline" size="sm" loading={couponBusy}>
                  Apply
                </Button>
              </div>
              {cart.CART_COUPON && (
                <div className="flex items-center justify-between text-xs rounded-lg bg-brand-50 text-brand-800 px-3 py-1.5 border border-brand-200">
                  <span>{cart.coupon_message || cart.CART_COUPON}</span>
                  <button
                    type="button"
                    onClick={() => removeCoupon()}
                    aria-label="Remove coupon"
                    className="hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal ({cart.item_count} items)</span>
                <span className="font-medium text-ink tabular-nums">
                  {formatCurrency(cart.subtotal)}
                </span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-brand-700">
                  <span>Coupon Discount</span>
                  <span className="font-medium tabular-nums">-{formatCurrency(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Shipping</span>
                <span className="text-xs text-muted">Calculated at checkout</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatCurrency(cart.total)}</span>
              </div>
            </div>

            <Link href="/checkout" className="block">
              <Button size="lg" className="w-full">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <p className="text-[11px] text-center text-muted">
              Try <code className="font-mono">WELCOME10</code> or <code className="font-mono">SAVE25</code>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
