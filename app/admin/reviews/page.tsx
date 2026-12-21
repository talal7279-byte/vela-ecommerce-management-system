"use client";

import React, { useEffect, useState } from "react";
import { Check, X, Trash2 } from "lucide-react";
import { Review } from "@/types";
import { formatDate } from "@/lib/format";
import { Badge, PageLoader } from "@/components/ui";
import { RatingStars } from "@/components/storefront/RatingStars";
import { useToast } from "@/hooks/useToast";

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      const data = await res.json();
      setReviews(data.reviews || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const moderate = async (id: number, status: "approved" | "rejected") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ REVIEW_ID: id, REV_STATUS: status }),
    });
    if (res.ok) {
      showToast(`Review ${status}.`, "success");
      await load();
    }
  };

  const remove = async (id: number) => {
    const res = await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Review deleted.", "success");
      await load();
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Reviews Moderation</h1>
        <p className="text-sm text-muted">Approve, reject, or remove customer product reviews and ratings.</p>
      </div>

      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.REVIEW_ID} className="rounded-2xl border border-line bg-white p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <RatingStars rating={r.REV_RATING} size="sm" />
                <Badge status={r.REV_STATUS} />
                <span className="text-xs font-medium text-brand-700">{r.PROD_NAME}</span>
                <span className="text-xs text-muted">{formatDate(r.REV_DATE)}</span>
              </div>
              <h3 className="font-semibold text-ink">{r.REV_TITLE}</h3>
              {r.REV_BODY && <p className="text-sm text-muted leading-relaxed">{r.REV_BODY}</p>}
              <p className="text-xs text-muted">By {r.CUST_FNAME} {r.CUST_LNAME}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {r.REV_STATUS !== "approved" && (
                <button
                  onClick={() => moderate(r.REVIEW_ID, "approved")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
              )}
              {r.REV_STATUS !== "rejected" && (
                <button
                  onClick={() => moderate(r.REVIEW_ID, "rejected")}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              )}
              <button
                onClick={() => remove(r.REVIEW_ID)}
                className="p-2 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50"
                aria-label="Delete review"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
