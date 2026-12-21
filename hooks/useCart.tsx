"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CartSummary } from "@/types";
import { useAuth } from "./useAuth";

const EMPTY_CART: CartSummary = {
  CART_ID: null,
  CART_COUPON: null,
  items: [],
  item_count: 0,
  subtotal: 0,
  discount: 0,
  coupon_message: null,
  total: 0,
};

interface CartContextValue {
  cart: CartSummary;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, qty?: number, notes?: string) => Promise<{ ok: boolean; error?: string; status?: number }>;
  updateQty: (productId: number, qty: number) => Promise<{ ok: boolean; error?: string }>;
  removeItem: (productId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) setCart(await res.json());
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (productId: number, qty = 1, notes?: string) => {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, qty, notes }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || "Could not add item.", status: res.status };
    setCart(data);
    return { ok: true };
  }, []);

  const updateQty = useCallback(async (productId: number, qty: number) => {
    const res = await fetch(`/api/cart/items/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qty }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || "Could not update quantity." };
    setCart(data);
    return { ok: true };
  }, []);

  const removeItem = useCallback(async (productId: number) => {
    const res = await fetch(`/api/cart/items/${productId}`, { method: "DELETE" });
    if (res.ok) setCart(await res.json());
  }, []);

  const applyCoupon = useCallback(async (code: string) => {
    const res = await fetch("/api/cart/coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || "Invalid coupon code." };
    setCart(data);
    return { ok: true };
  }, []);

  const removeCoupon = useCallback(async () => {
    const res = await fetch("/api/cart/coupon", { method: "DELETE" });
    if (res.ok) setCart(await res.json());
  }, []);

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addToCart, updateQty, removeItem, applyCoupon, removeCoupon }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
