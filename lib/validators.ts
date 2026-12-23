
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

/* -------------------------------------------------------
   REUSABLE VALIDATION
------------------------------------------------------- */

// Allows an optional +, spaces and hyphens, with 7–15 digits.
const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+?(?=(?:[\s-]*\d){7,15}$)\d(?:[\d\s-]*\d)?$/,
    "Enter a valid phone number containing 7 to 15 digits."
  );

// Allows prices with a maximum of 2 decimal places.
const priceSchema = z.coerce
  .number()
  .finite("Enter a valid price.")
  .min(0, "Price cannot be negative.")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    "Price can have a maximum of 2 decimal places."
  );

// Allows an empty image field, a relative path, or a valid URL.
const imageUrlSchema = z
  .string()
  .trim()
  .max(500, "Image path is too long.")
  .refine(
    (value) =>
      value === "" ||
      value.startsWith("/") ||
      z.string().url().safeParse(value).success,
    "Enter a valid image URL or image path."
  )
  .optional()
  .nullable();

// Allows an empty URL or a valid URL.
const optionalUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL.")
  .optional()
  .nullable()
  .or(z.literal(""));

/* -------------------------------------------------------
   AUTHENTICATION
------------------------------------------------------- */

export const registerSchema = z.object({
  fname: z.string().trim().min(1, "First name is required.").max(80),
  lname: z.string().trim().min(1, "Last name is required.").max(80),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(180)
    .toLowerCase(),
  phone: phoneSchema.optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export const profileUpdateSchema = z.object({
  fname: z.string().trim().min(1, "First name is required.").max(80),
  lname: z.string().trim().min(1, "Last name is required.").max(80),
  phone: phoneSchema.optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(180)
    .toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Reset token is required."),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

/* -------------------------------------------------------
   CATEGORIES
------------------------------------------------------- */

export const categorySchema = z.object({
  CAT_NAME: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(100),

  CAT_DESC: z.string().trim().max(1000).optional().nullable(),

  CAT_SLUG: z
    .string()
    .trim()
    .min(1, "Category slug is required.")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers and single hyphens only."
    ),

  CAT_ACTIVE: z.union([
    z.boolean(),
    z.number().int().min(0).max(1),
  ]),
});

/* -------------------------------------------------------
   PRODUCTS
------------------------------------------------------- */

export const productSchema = z.object({
  PROD_NAME: z
    .string()
    .trim()
    .min(2, "Product name must contain at least 2 characters.")
    .max(180),

  PROD_SKU: z
    .string()
    .trim()
    .min(2, "SKU must contain at least 2 characters.")
    .max(64)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "SKU can contain only letters, numbers, hyphens and underscores."
    ),

  PROD_DESC: z.string().trim().max(5000).optional().nullable(),

  PROD_IMAGE_URL: imageUrlSchema,

  PROD_PRICE: priceSchema,

  PROD_STATUS: z.enum(PRODUCT_STATUSES),

  PROD_FEATURED: z.union([
    z.boolean(),
    z.number().int().min(0).max(1),
  ]),

  CAT_ID: z.coerce
    .number()
    .int("Category ID must be a whole number.")
    .positive("Select a valid category."),
});

/* -------------------------------------------------------
   CART
------------------------------------------------------- */

export const cartAddSchema = z.object({
  productId: z.coerce
    .number()
    .int()
    .positive("Select a valid product."),

  qty: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(99, "Maximum quantity is 99.")
    .default(1),

  notes: z.string().trim().max(255).optional().nullable(),
});

export const cartUpdateSchema = z.object({
  qty: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(99, "Maximum quantity is 99."),

  notes: z.string().trim().max(255).optional().nullable(),
});

/* -------------------------------------------------------
   COUPONS
------------------------------------------------------- */

export const couponApplySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Coupon code is required.")
    .max(50)
    .toUpperCase(),
});

/* -------------------------------------------------------
   ADDRESSES
------------------------------------------------------- */

export const addressSchema = z.object({
  ADDR_LINE1: z
    .string()
    .trim()
    .min(4, "Street address must contain at least 4 characters.")
    .max(255)
    .regex(
      /^[a-zA-Z0-9\s,./#-]+$/,
      "Street address can contain only letters, numbers, spaces, and , . / # -"
    ),

  ADDR_CITY: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(100)
    .regex(
      /^[a-zA-Z\s'-]+$/,
      "City can contain only letters, spaces, hyphens and apostrophes."
    ),

  ADDR_STATE: z
    .string()
    .trim()
    .min(2, "State / Province is required.")
    .max(100)
    .regex(
      /^[a-zA-Z\s'-]+$/,
      "State / Province can contain only letters, spaces, hyphens and apostrophes."
    ),

  ADDR_POSTAL: z
    .string()
    .trim()
    .min(2, "Postal code is required.")
    .max(30)
    .regex(
      /^[a-zA-Z0-9\s-]+$/,
      "Postal code can contain only letters, numbers, spaces and hyphens."
    ),

  ADDR_TYPE: z.enum(ADDRESS_TYPES).default("shipping"),
});

/* -------------------------------------------------------
   CHECKOUT AND ORDERS
------------------------------------------------------- */

export const checkoutSchema = z.object({
  addressId: z.coerce
    .number()
    .int()
    .positive("Select a valid delivery address."),

  carrierId: z.coerce
    .number()
    .int()
    .positive("Select a valid shipping carrier."),

  paymentMethod: z.enum(PAYMENT_METHODS).default("cod"),

  notes: z.string().trim().max(1000).optional().nullable(),
});

export const orderStatusSchema = z.object({
  ORD_STATUS: z.enum(ORDER_STATUSES),

  notes: z.string().trim().max(1000).optional().nullable(),
});

/* -------------------------------------------------------
   REVIEWS
------------------------------------------------------- */

export const reviewCreateSchema = z.object({
  rating: z.coerce
    .number()
    .int("Rating must be a whole number.")
    .min(1, "Minimum rating is 1.")
    .max(5, "Maximum rating is 5."),

  title: z
    .string()
    .trim()
    .min(2, "Review title must contain at least 2 characters.")
    .max(160),

  body: z.string().trim().max(2000).optional().nullable(),
});

export const reviewModerateSchema = z.object({
  REVIEW_ID: z.coerce.number().int().positive(),

  REV_STATUS: z.enum(REVIEW_STATUSES),
});

/* -------------------------------------------------------
   WAREHOUSES
------------------------------------------------------- */



/* -------------------------------------------------------
   WAREHOUSES
------------------------------------------------------- */

export const warehouseSchema = z.object({
  WH_NAME: z
    .string()
    .trim()
    .min(2, "Warehouse name is required.")
    .max(120)
    .regex(
      /^(?=.*\p{L})[\p{L}\p{M}0-9\s-]+$/u,
      "Warehouse name must contain at least one letter and can include numbers, spaces and hyphens."
    ),

  WH_CITY: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(100)
    .regex(
      /^[\p{L}\p{M}\s.'’-]+$/u,
      "Enter a valid city name."
    ),

  WH_PHONE: phoneSchema.optional().nullable().or(z.literal("")),

  WH_CAPACITY: z.coerce
    .number()
    .int("Capacity must be a whole number.")
    .min(0, "Capacity cannot be negative."),

  WH_MANAGER: z
    .string()
    .trim()
    .max(120)
    .regex(
      /^[\p{L}\p{M}\s'-]*$/u,
      "Manager name can contain only letters, spaces, hyphens and apostrophes."
    )
    .optional()
    .nullable(),

  WH_COUNTRY: z
    .string()
    .trim()
    .min(2, "Country is required.")
    .max(100)
    .regex(
      /^[\p{L}\p{M}\s.'’-]+$/u,
      "Enter a valid country name."
    ),
});

/* -------------------------------------------------------
   INVENTORY
------------------------------------------------------- */

export const inventoryUpsertSchema = z.object({
  WH_ID: z.coerce.number().int().positive("Select a valid warehouse."),

  PROD_ID: z.coerce.number().int().positive("Select a valid product."),

  INV_QTY: z.coerce
    .number()
    .int("Inventory quantity must be a whole number.")
    .min(0, "Inventory quantity cannot be negative."),

  INV_REORDER_LEVEL: z.coerce
    .number()
    .int()
    .min(0, "Reorder level cannot be negative.")
    .default(10),

  INV_BIN: z.string().trim().max(40).optional().nullable(),

  recordCount: z.boolean().optional(),
});

/* -------------------------------------------------------
   SUPPLIERS
------------------------------------------------------- */

export const supplierSchema = z.object({
  SUP_NAME: z
    .string()
    .trim()
    .min(2, "Supplier name must contain at least 2 characters.")
    .max(150),

  SUP_CONTACT: z.string().trim().max(120).optional().nullable(),

  SUP_EMAIL: z
    .string()
    .trim()
    .email("Enter a valid supplier email.")
    .max(180)
    .optional()
    .nullable()
    .or(z.literal("")),

  SUP_PHONE: phoneSchema.optional().nullable().or(z.literal("")),

  SUP_COUNTRY: z
    .string()
    .trim()
    .max(100)
    .regex(
      /^[\p{L}\p{M}\s.'’-]*$/u,
      "Enter a valid country name."
    )
    .optional()
    .nullable()
    .or(z.literal("")),
});
/* -------------------------------------------------------
   PRODUCT SUPPLIERS
------------------------------------------------------- */

export const productSupplierSchema = z.object({
  PROD_ID: z.coerce.number().int().positive(),

  SUP_ID: z.coerce.number().int().positive(),

  PS_COST: priceSchema,

  PS_LEAD_DAYS: z.coerce
    .number()
    .int("Lead days must be a whole number.")
    .min(0, "Lead days cannot be negative.")
    .default(7),

  PS_MIN_ORDER: z.coerce
    .number()
    .int("Minimum order must be a whole number.")
    .min(1, "Minimum order must be at least 1.")
    .default(1),

  PS_PREFERRED: z.union([
    z.boolean(),
    z.number().int().min(0).max(1),
  ]),
});

/* -------------------------------------------------------
   CARRIERS
------------------------------------------------------- */

export const carrierSchema = z.object({
  CAR_NAME: z
    .string()
    .trim()
    .min(2, "Carrier name must contain at least 2 characters.")
    .max(120),

  CAR_SERVICE: z
    .string()
    .trim()
    .min(2, "Service name must contain at least 2 characters.")
    .max(100),

  CAR_PHONE: phoneSchema.optional().nullable().or(z.literal("")),

  CAR_TRACKING_URL: optionalUrlSchema,

  CAR_RATE: priceSchema,
});

/* -------------------------------------------------------
   SHIPMENTS
------------------------------------------------------- */

export const shipmentCreateSchema = z.object({
  ORD_ID: z.coerce.number().int().positive(),

  CAR_ID: z.coerce.number().int().positive(),

  SHIP_TRACKING: z.string().trim().max(100).optional().nullable(),

  SHIP_STATUS: z.enum(SHIPMENT_STATUSES).default("packed"),

  SHIP_ESTIMATED_DATE: z.string().trim().optional().nullable(),
});

export const shipmentUpdateSchema = z.object({
  SHIP_STATUS: z.enum(SHIPMENT_STATUSES),

  SHIP_TRACKING: z
    .string()
    .trim()
    .min(2, "Tracking number must contain at least 2 characters.")
    .max(100)
    .optional()
    .nullable(),

  SHIP_ESTIMATED_DATE: z.string().trim().optional().nullable(),

  SHIP_DELIVERED_DATE: z.string().trim().optional().nullable(),

  CAR_ID: z.coerce.number().int().positive().optional(),
});

/* -------------------------------------------------------
   PAYMENTS
------------------------------------------------------- */

export const paymentUpdateSchema = z.object({
  PAY_STATUS: z.enum(PAYMENT_STATUSES),

  PAY_REFERENCE: z
    .string()
    .trim()
    .min(3, "Payment reference must contain at least 3 characters.")
    .max(160)
    .optional()
    .nullable(),

  verifiedConfirmation: z.boolean().optional(),
});

/* -------------------------------------------------------
   COUPON MANAGEMENT
------------------------------------------------------- */

export const couponSchema = z
  .object({
    COUPON_CODE: z
      .string()
      .trim()
      .min(2, "Coupon code must contain at least 2 characters.")
      .max(50)
      .regex(
        /^[a-zA-Z0-9_-]+$/,
        "Coupon code can contain only letters, numbers, hyphens and underscores."
      )
      .toUpperCase(),

    COUPON_DESC: z.string().trim().max(200).optional().nullable(),

    COUPON_TYPE: z.enum(["percent", "fixed"]).default("percent"),

    COUPON_VALUE: z.coerce
      .number()
      .finite()
      .positive("Coupon discount must be greater than zero."),

    COUPON_MIN_ORDER: z.coerce
      .number()
      .finite()
      .min(0, "Minimum order cannot be negative.")
      .default(0),

    COUPON_MAX_USES: z.coerce
      .number()
      .int("Maximum uses must be a whole number.")
      .positive("Maximum uses must be greater than zero.")
      .optional()
      .nullable(),

    COUPON_EXPIRES_AT: z.string().trim().optional().nullable(),

    COUPON_ACTIVE: z
      .union([
        z.boolean(),
        z.number().int().min(0).max(1),
      ])
      .optional(),
  })
  .refine(
    (data) =>
      data.COUPON_TYPE !== "percent" || data.COUPON_VALUE <= 99,
    {
      message: "Percentage discount cannot exceed 99%.",
      path: ["COUPON_VALUE"],
    }
  );

/* -------------------------------------------------------
   ADMIN CUSTOMER MANAGEMENT
------------------------------------------------------- */

export const customerAdminUpdateSchema = z.object({
  CUST_FNAME: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(80),

  CUST_LNAME: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(80),

  CUST_PHONE: phoneSchema.optional().nullable().or(z.literal("")),

  CUST_ROLE: z.enum(["customer", "admin"]),

  CUST_ACTIVE: z.union([
    z.boolean(),
    z.number().int().min(0).max(1),
  ]),
});
