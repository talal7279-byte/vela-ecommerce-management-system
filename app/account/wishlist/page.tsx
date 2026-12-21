"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "@/types";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Button, EmptyState, PageLoader } from "@/components/ui";

export default function WishlistPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">My Wishlist</h1>
        <p className="text-sm text-muted">Saved items ready to move to your cart anytime.</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white">
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here."
            action={
              <Link href="/shop">
                <Button>Explore Products</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((p) => (
            <ProductCard
              key={p.PRODUCT_ID}
              product={p}
              initialWishlisted={true}
              onWishlistChange={(saved) => {
                if (!saved) setItems((prev) => prev.filter((x) => x.PRODUCT_ID !== p.PRODUCT_ID));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
