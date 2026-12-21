export const PRODUCT_STATUSES = ["active", "draft", "archived", "out_of_stock"] as const;
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export const PAYMENT_METHODS = ["cod", "card", "bank_transfer", "online_gateway"] as const;
export const PAYMENT_STATUSES = [
  "pending",
  "authorized",
  "paid",
  "failed",
  "refunded",
] as const;
export const SHIPMENT_STATUSES = [
  "pending",
  "packed",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "returned",
] as const;
export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export const ADDRESS_TYPES = ["shipping", "billing", "both"] as const;

export const STATUS_BADGE_STYLES: Record<string, string> = {
  // Orders / General
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-sky-50 text-sky-800 border-sky-200",
  processing: "bg-indigo-50 text-indigo-800 border-indigo-200",
  packed: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-blue-50 text-blue-800 border-blue-200",
  in_transit: "bg-blue-50 text-blue-800 border-blue-200",
  out_for_delivery: "bg-cyan-50 text-cyan-800 border-cyan-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  returned: "bg-rose-50 text-rose-800 border-rose-200",
  // Payments
  authorized: "bg-sky-50 text-sky-800 border-sky-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  failed: "bg-rose-50 text-rose-800 border-rose-200",
  refunded: "bg-slate-100 text-slate-700 border-slate-200",
  // Products & Reviews
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  archived: "bg-zinc-100 text-zinc-600 border-zinc-200",
  out_of_stock: "bg-rose-50 text-rose-800 border-rose-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  card: "Credit / Debit Card",
  bank_transfer: "Bank Transfer",
  online_gateway: "Online Payment Gateway",
};
