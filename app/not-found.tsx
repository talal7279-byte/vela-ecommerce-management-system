import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">404</p>
      <h1 className="text-4xl font-bold tracking-tight text-ink">Page not found</h1>
      <p className="text-sm text-muted">
        The page you are looking for may have moved or no longer exists.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Return Home
      </Link>
    </div>
  );
}
