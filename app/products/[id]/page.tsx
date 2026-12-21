"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Warehouse,
} from "lucide-react";
import { Product, Review } from "@/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button, Input, PageLoader, Textarea } from "@/components/ui";
import { RatingStars } from "@/components/storefront/RatingStars";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/useToast";

interface WarehouseStock {
  WAREHOUSE_ID: number;
  WH_NAME: string;
  WH_CITY: string;
  INV_QTY: number;
  INV_BIN: string | null;
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [warehouses, setWarehouses] = useState<WarehouseStock[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [submittingRev, setSubmittingRev] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        setProduct(null);
        return;
      }
      const data = await res.json();
      setProduct(data.product);
      setWarehouses(data.warehouses || []);
      setReviews(data.reviews || []);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!user) {
      showToast("Please sign in to add items to your cart.", "info");
      router.push(`/login?next=/products/${product.PRODUCT_ID}`);
      return;
    }
    setAdding(true);
    const res = await addToCart(product.PRODUCT_ID, qty);
    setAdding(false);
    if (!res.ok) {
      showToast(res.error || "Failed to add item.", "error");
      return;
    }
    showToast(`Added ${qty} x "${product.PROD_NAME}" to cart.`, "success");
  };

  const handleWishlist = async () => {
    if (!product) return;
    if (!user) {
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
      showToast(data.saved ? "Saved to wishlist." : "Removed from wishlist.", "success");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user) {
      router.push(`/login?next=/products/${product.PRODUCT_ID}`);
      return;
    }
    setSubmittingRev(true);
    try {
      const res = await fetch(`/api/products/${product.PRODUCT_ID}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ REV_RATING: rating, REV_TITLE: revTitle, REV_BODY: revBody }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to post review.", "error");
        return;
      }
      showToast(data.message || "Review submitted!", "success");
      setRevTitle("");
      setRevBody("");
      setRating(5);
      await loadProduct();
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) return <PageLoader text="Loading product details..." />;
  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-ink">Product not found</h1>
        <Link href="/shop" className="text-sm font-medium text-brand-700 hover:underline">
          Back to catalog
        </Link>
      </div>
    );
  }

  const stock = Number(product.stock_qty ?? 0);
  const inStock = stock > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Image */}
        <div className="lg:col-span-6 animate-fade-in-up">
          <div className="group aspect-square overflow-hidden rounded-3xl bg-[#EFECE6] border border-line shadow-card">
            <img
              src={product.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
              alt={product.PROD_NAME}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Link
                href={`/shop?category=${product.CAT_SLUG}`}
                className="text-xs font-semibold uppercase tracking-widest text-brand-700 hover:underline"
              >
                {product.CAT_NAME}
              </Link>
              <span className="text-xs font-mono text-muted">SKU: {product.PROD_SKU}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              {product.PROD_NAME}
            </h1>
            <div className="flex items-center gap-4 pt-1">
              <RatingStars
                rating={Number(product.avg_rating || 0)}
                count={Number(product.review_count || 0)}
                size="md"
              />
              <span className="text-xs text-muted tabular-nums">
                {product.total_sold || 0} sold
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-4">
            <span className="text-3xl font-bold text-ink tabular-nums">
              {formatCurrency(product.PROD_PRICE)}
            </span>
            {inStock ? (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-brand-700">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-600" />
                </span>
                {stock} available across {warehouses.filter((w) => w.INV_QTY > 0).length} warehouse(s)
              </span>
            ) : (
              <span className="text-sm font-medium text-rose-600">Out of stock</span>
            )}
          </div>

          <p className="text-base text-muted leading-relaxed">
            {product.PROD_DESC || "No description provided for this item."}
          </p>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-xl border border-line bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 text-muted hover:text-ink"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                className="p-3 text-muted hover:text-ink"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              onClick={handleAddToCart}
              disabled={!inStock}
              loading={adding}
              className="flex-1 min-w-[200px] py-3"
            >
              <ShoppingBag className="h-4 w-4" />
              {inStock ? "Add to Cart" : "Out of Stock"}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={handleWishlist}
              aria-label="Save to wishlist"
              className="py-3 px-4"
            >
              <Heart className="h-4 w-4" />
            </Button>
          </div>

          {/* Warehouse Availability Breakdown */}
          {warehouses.length > 0 && (
            <div className="border-t border-line pt-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-ink">
                <Warehouse className="h-4 w-4 text-brand-700" />
                Warehouse Stock Availability
              </div>
              <div className="divide-y divide-line rounded-xl border border-line bg-white overflow-hidden">
                {warehouses.map((w) => (
                  <div
                    key={w.WAREHOUSE_ID}
                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-medium text-ink">{w.WH_NAME}</span>
                      <span className="text-muted"> &middot; {w.WH_CITY}</span>
                    </div>
                    <span
                      className={`font-medium tabular-nums ${
                        w.INV_QTY > 0 ? "text-brand-700" : "text-rose-600"
                      }`}
                    >
                      {w.INV_QTY} unit{w.INV_QTY === 1 ? "" : "s"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section className="border-t border-line pt-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-ink">Customer Reviews</h2>
          <p className="text-sm text-muted">
            Share your experience with {product.PROD_NAME}. All ratings are stored in MySQL and
            moderated in the admin portal.
          </p>

          <form
            onSubmit={handleReviewSubmit}
            className="rounded-2xl border border-line bg-white p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-ink">Write a Review</h3>
            <div>
              <span className="text-xs font-medium text-ink block mb-1.5">Your Rating</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-6 w-6 transition-colors ${
                        star <= rating
                          ? "fill-amberwarm-500 text-amberwarm-500"
                          : "text-zinc-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <Input
              label="Headline"
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Summarize your thoughts"
            />
            <Textarea
              label="Review"
              rows={4}
              value={revBody}
              onChange={(e) => setRevBody(e.target.value)}
              placeholder="What did you like or dislike?"
            />
            <Button type="submit" loading={submittingRev} className="w-full">
              {user ? "Submit Review" : "Sign in to Review"}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">
              No reviews yet. Be the first to review this product!
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.REVIEW_ID}
                className="rounded-2xl border border-line bg-white p-6 space-y-2"
              >
                <div className="flex items-center justify-between gap-4">
                  <RatingStars rating={rev.REV_RATING} size="sm" />
                  <span className="text-xs text-muted">{formatDate(rev.REV_DATE)}</span>
                </div>
                <h4 className="text-base font-semibold text-ink">{rev.REV_TITLE}</h4>
                {rev.REV_BODY && (
                  <p className="text-sm text-muted leading-relaxed">{rev.REV_BODY}</p>
                )}
                <p className="text-xs font-medium text-ink pt-1">
                  — {rev.CUST_FNAME} {rev.CUST_LNAME}
                </p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
