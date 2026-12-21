"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-line bg-white mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold text-ink">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                V
              </span>
              Vela
            </Link>
            <p className="text-sm text-muted leading-relaxed">
              Thoughtfully engineered audio, workspace, and everyday objects backed by real-time
              multi-warehouse fulfillment.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink mb-3">Shop</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/shop" className="hover:text-ink transition-colors">All Products</Link></li>
              <li><Link href="/shop?category=audio-sound" className="hover:text-ink transition-colors">Audio &amp; Sound</Link></li>
              <li><Link href="/shop?category=workspace-desk" className="hover:text-ink transition-colors">Workspace &amp; Desk</Link></li>
              <li><Link href="/shop?category=home-living" className="hover:text-ink transition-colors">Home &amp; Living</Link></li>
              <li><Link href="/shop?category=carry-travel" className="hover:text-ink transition-colors">Carry &amp; Travel</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/account" className="hover:text-ink transition-colors">Profile</Link></li>
              <li><Link href="/account/orders" className="hover:text-ink transition-colors">Orders &amp; Tracking</Link></li>
              <li><Link href="/account/addresses" className="hover:text-ink transition-colors">Shipping Addresses</Link></li>
              <li><Link href="/account/wishlist" className="hover:text-ink transition-colors">Wishlist</Link></li>
              <li><Link href="/cart" className="hover:text-ink transition-colors">Shopping Cart</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink mb-3">Store Info</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>Multi-warehouse stock tracking</li>
              <li>Cash on Delivery &amp; verified payments</li>
              <li>Coupons: <code className="font-mono text-xs text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded">WELCOME10</code></li>
              <li><Link href="/admin" className="hover:text-ink transition-colors">Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-line mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>&copy; {new Date().getFullYear()} Vela Goods. Full-Stack E-Commerce Management System.</p>
          <p>Next.js &middot; React &middot; Tailwind CSS &middot; MySQL 16-Table ERD</p>
        </div>
      </div>
    </footer>
  );
}
