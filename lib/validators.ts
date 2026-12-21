import { z } from "zod";
import {
  ADDRESS_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PRODUCT_STATUSES,
  REVIEW_STATUSES,
  SHIPMENT_STATUSES,
} from "./constants";

export const registerSchema = z.object({
  fname: z.string().trim().min(1, "First name is required").max(80),
  lname: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().email("Valid email is required").max(180).toLowerCase(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  fname: z.string().trim().min(1).max(80),
  lname: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const categorySchema = z.object({
  CAT_NAME: z.string().trim().min(1, "Category name is required").max(100),
  CAT_DESC: z.string().trim().max(1000).optional().nullable(),
  CAT_SLUG: z.string().trim().min(1, "Slug is required").max(120),
  CAT_ACTIVE: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
});

export const productSchema = z.object({
  PROD_NAME: z.string().trim().min(2, "Product name is required").max(180),
  PROD_SKU: z.string().trim().min(2, "SKU is required").max(64),
  PROD_DESC: z.string().trim().max(5000).optional().nullable(),
  PROD_IMAGE_URL: z.string().trim().max(500).optional().nullable(),
  PROD_PRICE: z.coerce.number().finite().min(0, "Price must be >= 0"),
  PROD_STATUS: z.enum(PRODUCT_STATUSES).default("active"),
  PROD_FEATURED: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
  CATEGORY_ID: z.coerce.number().int().positive("Select a valid category"),
});

export const cartAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  qty: z.coerce.number().int().min(1).max(99).default(1),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const cartUpdateSchema = z.object({
  qty: z.coerce.number().int().min(1).max(99),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const couponApplySchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code").max(50).toUpperCase(),
});

export const addressSchema = z.object({
  ADDR_LINE1: z.string().trim().min(4, "Street address is required").max(255),
  ADDR_CITY: z.string().trim().min(2, "City is required").max(100),
  ADDR_STATE: z.string().trim().min(2, "State / Province is required").max(100),
  ADDR_POSTAL: z.string().trim().min(2, "Postal code is required").max(30),
  ADDR_TYPE: z.enum(ADDRESS_TYPES).default("shipping"),
});

export const checkoutSchema = z.object({
  addressId: z.coerce.number().int().positive("Please select a shipping address"),
  carrierId: z.coerce.number().int().positive("Please select a shipping carrier"),
  paymentMethod: z.enum(PAYMENT_METHODS).default("cod"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const orderStatusSchema = z.object({
  ORD_STATUS: z.enum(ORDER_STATUSES),
  ORD_NOTES: z.string().trim().max(1000).optional().nullable(),
});

export const reviewCreateSchema = z.object({
  REV_RATING: z.coerce.number().int().min(1).max(5),
  REV_TITLE: z.string().trim().min(2, "Title is required").max(160),
  REV_BODY: z.string().trim().max(2000).optional().nullable(),
});

export const reviewModerateSchema = z.object({
  REVIEW_ID: z.coerce.number().int().positive(),
  REV_STATUS: z.enum(REVIEW_STATUSES),
});

export const warehouseSchema = z.object({
  WH_NAME: z.string().trim().min(2, "Warehouse name is required").max(120),
  WH_CITY: z.string().trim().min(2, "City is required").max(100),
  WH_PHONE: z.string().trim().max(30).optional().nullable(),
  WH_CAPACITY: z.coerce.number().int().min(0).default(0),
  WH_MANAGER: z.string().trim().max(120).optional().nullable(),
});

export const inventoryUpsertSchema = z.object({
  WAREHOUSE_ID: z.coerce.number().int().positive(),
  PRODUCT_ID: z.coerce.number().int().positive(),
  INV_QTY: z.coerce.number().int().min(0),
  INV_REORDER_LVL: z.coerce.number().int().min(0).default(10),
  INV_BIN: z.string().trim().max(40).optional().nullable(),
  recordCount: z.boolean().optional(),
});

export const supplierSchema = z.object({
  SUP_NAME: z.string().trim().min(2, "Supplier name is required").max(150),
  SUP_CONTACT: z.string().trim().max(120).optional().nullable(),
  SUP_EMAIL: z.string().trim().email().max(180).optional().or(z.literal("")).nullable(),
  SUP_PHONE: z.string().trim().max(30).optional().nullable(),
  SUP_COUNTRY: z.string().trim().max(100).optional().nullable(),
});

export const productSupplierSchema = z.object({
  PRODUCT_ID: z.coerce.number().int().positive(),
  SUPPLIER_ID: z.coerce.number().int().positive(),
  PS_COST: z.coerce.number().finite().min(0),
  PS_LEAD_DAYS: z.coerce.number().int().min(0).default(7),
  PS_MIN_ORDER: z.coerce.number().int().min(1).default(1),
  PS_PREFERRED: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
});

export const carrierSchema = z.object({
  CAR_NAME: z.string().trim().min(2).max(120),
  CAR_SERVICE: z.string().trim().min(2).max(100),
  CAR_PHONE: z.string().trim().max(30).optional().nullable(),
  CAR_TRACK_URL: z.string().trim().max(255).optional().nullable(),
  CAR_RATE: z.coerce.number().finite().min(0),
});

export const shipmentCreateSchema = z.object({
  ORDER_ID: z.coerce.number().int().positive(),
  CARRIER_ID: z.coerce.number().int().positive(),
  SHIP_TRACKING: z.string().trim().max(100).optional(),
  SHIP_STATUS: z.enum(SHIPMENT_STATUSES).default("packed"),
  SHIP_ESTIMATED: z.string().trim().optional().nullable(),
});

export const shipmentUpdateSchema = z.object({
  SHIP_STATUS: z.enum(SHIPMENT_STATUSES),
  SHIP_TRACKING: z.string().trim().min(2).max(100).optional(),
  SHIP_ESTIMATED: z.string().trim().optional().nullable(),
  SHIP_DELIVERED: z.string().trim().optional().nullable(),
  CARRIER_ID: z.coerce.number().int().positive().optional(),
});

export const paymentUpdateSchema = z.object({
  PAY_STATUS: z.enum(PAYMENT_STATUSES),
  PAY_REF: z.string().trim().min(3, "Verified reference is required to update payment status").max(160).optional(),
  verifiedConfirmation: z.boolean().optional(),
});

export const couponSchema = z.object({
  COUPON_CODE: z.string().trim().min(2).max(50).toUpperCase(),
  COUPON_DESC: z.string().trim().max(200).optional().nullable(),
  COUPON_TYPE: z.enum(["percent", "fixed"]).default("percent"),
  COUPON_VALUE: z.coerce.number().finite().positive(),
  COUPON_MIN_ORDER: z.coerce.number().finite().min(0).default(0),
  COUPON_MAX_USES: z.coerce.number().int().positive().optional().nullable(),
  COUPON_EXPIRES_AT: z.string().trim().optional().nullable(),
  COUPON_ACTIVE: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
});

export const customerAdminUpdateSchema = z.object({
  CUST_FNAME: z.string().trim().min(1).max(80),
  CUST_LNAME: z.string().trim().min(1).max(80),
  CUST_PHONE: z.string().trim().max(30).optional().nullable(),
  CUST_ROLE: z.enum(["customer", "admin"]),
  CUST_IS_ACTIVE: z.union([z.boolean(), z.number().int().min(0).max(1)]),
});
