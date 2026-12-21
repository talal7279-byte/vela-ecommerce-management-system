"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Check } from "lucide-react";
import { Product } from "@/types";
import { formatCurrency } from "@/lib/format";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/useToast";
import { RatingStars } from "./RatingStars";

export function ProductCard({
  product,
  initialWishlisted = false,
  onWishlistChange,
}: {
  product: Product;
  initialWishlisted?: boolean;
  onWishlistChange?: (saved: boolean) => void;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);

  const inStock = Number(product.stock_qty ?? 0) > 0;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast("Please sign in to add items to your cart.", "info");
      router.push(`/login?next=/products/${product.PRODUCT_ID}`);
      return;
    }
    setAdding(true);
    const res = await addToCart(product.PRODUCT_ID, 1);
    setAdding(false);
    if (!res.ok) {
      showToast(res.error || "Could not add item.", "error");
      return;
    }
    setAdded(true);
    showToast(`Added "${product.PROD_NAME}" to your cart.`, "success");
    setTimeout(() => setAdded(false), 1600);
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast("Please sign in to save items to your wishlist.", "info");
      router.push("/login");
      return;
    }
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.PRODUCT_ID }),
    });
    if (res.ok) {
      const data = await res.json();
      setWishlisted(data.saved);
      onWishlistChange?.(data.saved);
      showToast(data.saved ? "Saved to wishlist." : "Removed from wishlist.", "success");
    }
  };

  return (
    <div className="group flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1">
      <Link
        href={`/products/${product.PRODUCT_ID}`}
        className="relative aspect-square overflow-hidden rounded-2xl bg-[#EFECE6] border border-line/70 mb-3.5 transition-shadow duration-300 group-hover:shadow-card"
      >
        <img
          src={product.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
          alt={product.PROD_NAME}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {!inStock ? (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 border border-rose-200 backdrop-blur-sm">
              Out of stock
            </span>
          ) : Number(product.PROD_FEATURED) === 1 ? (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-brand-700 border border-brand-200 backdrop-blur-sm">
              Featured
            </span>
          ) : null}
        </div>

        <button
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-muted hover:text-rose-600 transition-colors border border-line/60 backdrop-blur-sm"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>

        <button
          onClick={handleAdd}
          disabled={!inStock || adding}
          className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2 rounded-xl bg-ink/90 py-2.5 text-xs font-medium text-white opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hover:bg-brand-600 disabled:opacity-40"
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" /> Added to cart
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" />
              {adding ? "Adding..." : inStock ? "Quick Add" : "Unavailable"}
            </>
          )}
        </button>
      </Link>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {product.CAT_NAME && (
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted mb-0.5">
              {product.CAT_NAME}
            </p>
          )}
          <Link
            href={`/products/${product.PRODUCT_ID}`}
            className="text-sm font-semibold text-ink hover:text-brand-700 transition-colors line-clamp-1"
          >
            {product.PROD_NAME}
          </Link>
        </div>
        <span className="text-sm font-semibold text-ink tabular-nums shrink-0">
          {formatCurrency(product.PROD_PRICE)}
        </span>
      </div>

      <div className="mt-1 flex items-center justify-between">
        <RatingStars rating={Number(product.avg_rating || 0)} count={Number(product.review_count || 0)} />
        <span className="text-[11px] text-muted tabular-nums">
          {inStock ? `${product.stock_qty} in stock` : "Restocking"}
        </span>
      </div>
    </div>
  );
}
