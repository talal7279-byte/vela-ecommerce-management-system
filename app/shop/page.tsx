"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, SlidersHorizontal, PackageOpen, X } from "lucide-react";
import { Category, Product } from "@/types";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Button, EmptyState, PageLoader, ProductGridSkeleton } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";

function ShopCatalog() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [inStockOnly, setInStockOnly] = useState(searchParams.get("inStock") === "1");
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get("featured") === "1");
  const [mobileFilters, setMobileFilters] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    setSearch(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "");
    setSort(searchParams.get("sort") || "newest");
    setFeaturedOnly(searchParams.get("featured") === "1");
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/categories?activeOnly=1")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (category) params.set("category", category);
    if (sort) params.set("sort", sort);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (inStockOnly) params.set("inStock", "1");
    if (featuredOnly) params.set("featured", "1");

    try {
      const res = await fetch(`/api/products?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load products.");
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, sort, minPrice, maxPrice, inStockOnly, featuredOnly]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setFeaturedOnly(false);
    setSort("newest");
    router.replace("/shop");
  };

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-ink mb-3">
          Categories
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => setCategory("")}
            className={`w-full text-left rounded-lg px-3 py-1.5 text-sm transition-colors ${
              category === ""
                ? "bg-brand-50 text-brand-700 font-medium"
                : "text-muted hover:text-ink hover:bg-black/5"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.CATEGORY_ID}
              onClick={() => setCategory(c.CAT_SLUG)}
              className={`w-full flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors ${
                category === c.CAT_SLUG
                  ? "bg-brand-50 text-brand-700 font-medium"
                  : "text-muted hover:text-ink hover:bg-black/5"
              }`}
            >
              <span>{c.CAT_NAME}</span>
              <span className="text-xs opacity-70 tabular-nums">{c.product_count ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-6">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-ink mb-3">
          Price Range
        </h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min $"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm tabular-nums"
          />
          <span className="text-muted text-xs">—</span>
          <input
            type="number"
            min="0"
            placeholder="Max $"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="border-t border-line pt-6 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">Availability</h3>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-line text-brand-600 focus:ring-brand-500"
          />
          In stock only
        </label>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={(e) => setFeaturedOnly(e.target.checked)}
            className="rounded border-line text-brand-600 focus:ring-brand-500"
          />
          Featured only
        </label>
      </div>

      <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
        Reset Filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {category
              ? categories.find((c) => c.CAT_SLUG === category)?.CAT_NAME || "Catalog"
              : featuredOnly
              ? "Featured Products"
              : "All Products"}
          </h1>
          <p className="text-sm text-muted mt-1 tabular-nums">
            Showing {products.length} of {total} product{total === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or SKU..."
              className="w-full rounded-lg border border-line bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="newest">Sort: Latest</option>
            <option value="bestselling">Sort: Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="name">Name: A to Z</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileFilters((v) => !v)}
            className="lg:hidden py-2"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        {/* Mobile Filter Drawer */}
        {mobileFilters && (
          <div className="lg:hidden rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="font-semibold text-sm">Filters</span>
              <button onClick={() => setMobileFilters(false)}>
                <X className="h-4 w-4 text-muted" />
              </button>
            </div>
            {filterPanel}
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
              {error}
            </div>
          ) : loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageOpen className="h-6 w-6" />}
              title="No matching products"
              description="Try adjusting your search query or clearing your active category and price filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
              {products.map((p, idx) => (
                <div
                  key={p.PRODUCT_ID}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${Math.min(idx * 50, 350)}ms` }}
                >
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<PageLoader text="Loading shop..." />}>
      <ShopCatalog />
    </Suspense>
  );
}
