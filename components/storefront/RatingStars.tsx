"use client";

import React from "react";
import { Star } from "lucide-react";

export function RatingStars({
  rating,
  count,
  size = "sm",
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const rounded = Math.round(rating || 0);
  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${iconClass} ${
              i <= rounded ? "fill-amberwarm-500 text-amberwarm-500" : "text-zinc-200 fill-zinc-100"
            }`}
          />
        ))}
      </div>
      {typeof count === "number" && (
        <span className="text-xs text-muted tabular-nums">({count})</span>
      )}
    </div>
  );
}
