import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Layers,
  Sparkles,
  Headphones,
  Monitor,
  Lamp,
  Briefcase,
  Watch,
  Cpu,
  Tag,
} from "lucide-react";
import { listCategories, listProducts } from "@/services/catalog.service";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Category, Product } from "@/types";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "audio-sound": Headphones,
  "workspace-desk": Monitor,
  "home-living": Lamp,
  "carry-travel": Briefcase,
  timepieces: Watch,
  "smart-tech": Cpu,
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let categories: Category[] = [];
  let featured: Product[] = [];
  let latest: Product[] = [];
  let bestSelling: Product[] = [];
  let dbUnavailable = false;

  try {
    const [cats, featRes, latRes, bestRes] = await Promise.all([
      listCategories(true),
      listProducts({ featuredOnly: true, limit: 4 }),
      listProducts({ sort: "newest", limit: 4 }),
      listProducts({ sort: "bestselling", limit: 4 }),
    ]);
    categories = cats;
    featured = featRes.products;
    latest = latRes.products;
    bestSelling = bestRes.products;
  } catch {
    dbUnavailable = true;
  }

  return (
    <div className="space-y-20 pb-8">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="relative overflow-hidden rounded-3xl bg-[#111518] text-white px-6 py-14 sm:px-14 sm:py-20 shadow-card">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(31,111,80,0.42),transparent_55%)] pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-600/15 blur-3xl pointer-events-none" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-emerald-200 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Live Multi-Warehouse Inventory
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
                Objects crafted for calm, focused living.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                Explore studio audio, architectural desk essentials, and everyday carry goods —
                backed by real-time stock visibility and tracked courier delivery.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600 hover:-translate-y-0.5 transition-all duration-200 shadow-lg shadow-brand-900/30"
                >
                  Explore Collection
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/shop?sort=bestselling"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 hover:-translate-y-0.5 transition-all duration-200"
                >
                  Best Sellers
                </Link>
              </div>
            </div>

            <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-4 animate-fade-in-up delay-200">
              <img
                src="/images/prod-headphones.svg"
                alt="Sonora ANC Studio Headphones"
                className="rounded-2xl shadow-2xl border border-white/10 animate-float-slow"
              />
              <img
                src="/images/prod-watch.svg"
                alt="Meridian Automatic Field Watch"
                className="rounded-2xl shadow-2xl border border-white/10 translate-y-6 animate-float-slow-delayed"
              />
            </div>
          </div>
        </div>
      </section>

      {dbUnavailable && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            <h2 className="font-semibold text-base mb-1">Database setup required</h2>
            <p className="leading-relaxed">
              The storefront loads all products, categories, inventory, and orders directly from
              MySQL (no mock data is used). Configure <code className="font-mono text-xs bg-white/80 px-1.5 py-0.5 rounded">.env.local</code> with your MySQL credentials, then run{" "}
              <code className="font-mono text-xs bg-white/80 px-1.5 py-0.5 rounded">npm run db:setup</code> and refresh.
            </p>
          </div>
        </section>
      )}

      {/* Trust Row */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-line py-8">
          {[
            {
              icon: Truck,
              title: "Tracked Courier Delivery",
              desc: "Multiple carrier options with real tracking numbers and estimated delivery windows.",
            },
            {
              icon: Layers,
              title: "Multi-Warehouse Stock",
              desc: "Accurate availability aggregated live across Karachi, Lahore, and Islamabad hubs.",
            },
            {
              icon: ShieldCheck,
              title: "Verified Payments & Checkout",
              desc: "Atomic MySQL transactions protect inventory, order totals, and payment status.",
            },
          ].map(({ icon: Icon, title, desc }, idx) => (
            <div
              key={title}
              style={{ animationDelay: `${idx * 80}ms` }}
              className="animate-fade-in-up group flex items-start gap-4 rounded-2xl p-3 -m-3 hover:bg-white/70 transition-colors duration-200"
            >
              <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink">{title}</h3>
                <p className="text-sm text-muted mt-0.5 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                Browse
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-sm font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat, idx) => {
              const CatIcon = CATEGORY_ICONS[cat.CAT_SLUG] || Tag;
              return (
                <Link
                  key={cat.CATEGORY_ID}
                  href={`/shop?category=${cat.CAT_SLUG}`}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="animate-fade-in-up group rounded-2xl border border-line bg-white p-5 hover:border-brand-400 hover:-translate-y-1 hover:shadow-card transition-all duration-200"
                >
                  <div className="h-9 w-9 rounded-xl bg-canvas border border-line/80 text-brand-700 flex items-center justify-center mb-3 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-colors duration-200">
                    <CatIcon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-ink group-hover:text-brand-700 transition-colors">
                    {cat.CAT_NAME}
                  </h3>
                  <p className="text-xs text-muted mt-1 tabular-nums">
                    {cat.product_count ?? 0} product{cat.product_count === 1 ? "" : "s"}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                Curated
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
                Featured Products
              </h2>
            </div>
            <Link
              href="/shop?featured=1"
              className="text-sm font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              See featured <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {featured.map((p, idx) => (
              <div key={p.PRODUCT_ID} className="animate-fade-in-up" style={{ animationDelay: `${idx * 65}ms` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSelling.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                Popular
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
                Best-Selling Essentials
              </h2>
            </div>
            <Link
              href="/shop?sort=bestselling"
              className="text-sm font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Shop best sellers <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {bestSelling.map((p, idx) => (
              <div key={p.PRODUCT_ID} className="animate-fade-in-up" style={{ animationDelay: `${idx * 65}ms` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Latest Arrivals */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                Just In
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
                Latest Arrivals
              </h2>
            </div>
            <Link
              href="/shop?sort=newest"
              className="text-sm font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Browse latest <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {latest.map((p, idx) => (
              <div key={p.PRODUCT_ID} className="animate-fade-in-up" style={{ animationDelay: `${idx * 65}ms` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Coupon Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-brand-200 bg-brand-50 px-8 py-10 sm:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
              First Order Offer
            </p>
            <h3 className="text-2xl font-bold text-ink mt-1">
              Save 10% with code{" "}
              <code className="font-mono text-brand-700 bg-white px-2.5 py-0.5 rounded-lg border border-brand-200">
                WELCOME10
              </code>
            </h3>
            <p className="text-sm text-muted mt-1.5">
              Apply at checkout on orders over $50. Database-validated coupon tracking built in.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 transition-colors shrink-0"
          >
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
