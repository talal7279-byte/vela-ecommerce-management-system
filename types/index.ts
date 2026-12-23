// ============================================================================
// TypeScript Domain Models matching all 16 ERD Tables + Documented Extensions
// ============================================================================

export type UserRole = "customer" | "admin";
export type ProductStatus = "active" | "draft" | "archived" | "out_of_stock";
export type CartStatus = "active" | "converted" | "abandoned";
export type AddressType = "shipping" | "billing" | "both";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";
export type PaymentMethod = "cod" | "card" | "bank_transfer" | "online_gateway";
export type PaymentStatus = "pending" | "authorized" | "paid" | "failed" | "refunded";
export type ShipmentStatus =
  | "pending"
  | "packed"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "returned";
export type ReviewStatus = "pending" | "approved" | "rejected";
export type CouponType = "percent" | "fixed";

// 1. CATEGORY
export interface Category {
  CATEGORY_ID: number;
  CAT_NAME: string;
  CAT_DESC: string | null;
  CAT_SLUG: string;
  CAT_ACTIVE: number;
  product_count?: number;
}

// 2. CUSTOMER (+ auth extensions)
export interface Customer {
  CUSTOMER_ID: number;
  CUST_FNAME: string;
  CUST_LNAME: string;
  CUST_EMAIL: string;
  CUST_PHONE: string | null;
  CUST_JOIN_DATE: string;
  CUST_ROLE: UserRole;
  CUST_IS_ACTIVE: number;
  order_count?: number;
  total_spent?: number;
}

export interface SessionUser {
  id: number;
  email: string;
  fname: string;
  lname: string;
  role: UserRole;
}

// 3. ADDRESS
export interface Address {
  ADDRESS_ID: number;
  ADDR_LINE1: string;
  ADDR_CITY: string;
  ADDR_STATE: string;
  ADDR_POSTAL: string;
  ADDR_TYPE: AddressType;
  CUSTOMER_ID: number;
}

// 4. PRODUCT (+ image/featured/created extensions)
export interface Product {
  PRODUCT_ID: number;
  PROD_NAME: string;
  PROD_SKU: string;
  PROD_DESC: string | null;
  PROD_IMAGE_URL: string | null;
  PROD_PRICE: number;
  PROD_STATUS: ProductStatus;
  PROD_FEATURED: number;
  PROD_CREATED_AT: string;
  CATEGORY_ID: number;
  CAT_NAME?: string;
  CAT_SLUG?: string;
  stock_qty?: number;
  avg_rating?: number;
  review_count?: number;
  total_sold?: number;
}

// 5 & 6. CART / CART_ITEM
export interface CartItem {
  CART_ID: number;
  PRODUCT_ID: number;
  CI_QTY: number;
  CI_UNIT_PRICE: number;
  CI_ADDED_DATE: string;
  CI_NOTES: string | null;
  PROD_NAME: string;
  PROD_SKU: string;
  PROD_IMAGE_URL: string | null;
  PROD_PRICE: number;
  PROD_STATUS: ProductStatus;
  stock_qty: number;
  line_total: number;
}

export interface CartSummary {
  CART_ID: number | null;
  CART_COUPON: string | null;
  items: CartItem[];
  item_count: number;
  subtotal: number;
  discount: number;
  coupon_message?: string | null;
  total: number;
}

// 7 & 8. WAREHOUSE / INVENTORY
export interface Warehouse {
  WAREHOUSE_ID: number;
  WH_NAME: string;
  WH_CITY: string;
  WH_COUNTRY: string;
  WH_PHONE: string | null;
  WH_CAPACITY: number;
  WH_MANAGER: string | null;
  sku_count?: number;
  total_units?: number;
  low_stock_count?: number;
}

export interface InventoryRecord {
  WAREHOUSE_ID: number;
  PRODUCT_ID: number;
  INV_QTY: number;
  INV_REORDER_LVL: number;
  INV_BIN: string | null;
  INV_LAST_COUNT: string | null;
  WH_NAME?: string;
  WH_CITY?: string;
  PROD_NAME?: string;
  PROD_SKU?: string;
  PROD_PRICE?: number;
  is_low_stock?: boolean;
}

// 9 & 10. SUPPLIER / PRODUCT_SUPPLIER
export interface Supplier {
  SUPPLIER_ID: number;
  SUP_NAME: string;
  SUP_CONTACT: string | null;
  SUP_EMAIL: string | null;
  SUP_PHONE: string | null;
  SUP_COUNTRY: string | null;
  product_count?: number;
}

export interface ProductSupplier {
  PRODUCT_ID: number;
  SUPPLIER_ID: number;
  PS_COST: number;
  PS_LEAD_DAYS: number;
  PS_MIN_ORDER: number;
  PS_PREFERRED: number;
  PROD_NAME?: string;
  PROD_SKU?: string;
  SUP_NAME?: string;
  SUP_COUNTRY?: string;
}

// 11. REVIEW
export interface Review {
  REVIEW_ID: number;
  REV_RATING: number;
  REV_TITLE: string;
  REV_BODY: string | null;
  REV_STATUS: ReviewStatus;
  REV_DATE: string;
  CUSTOMER_ID: number;
  PRODUCT_ID: number;
  CUST_FNAME?: string;
  CUST_LNAME?: string;
  PROD_NAME?: string;
}

// 12, 13, 14. ORDERS / ORDER_ITEM / PAYMENT
export interface OrderItem {
  ORDER_ID: number;
  PRODUCT_ID: number;
  OI_QTY: number;
  OI_UNIT_PRICE: number;
  OI_DISCOUNT: number;
  OI_LINE_TOTAL: number;
  PROD_NAME?: string;
  PROD_SKU?: string;
  PROD_IMAGE_URL?: string | null;
}

export interface Payment {
  ORDER_ID: number;
  PAY_METHOD: PaymentMethod;
  PAY_AMOUNT: number;
  PAY_DATE: string;
  PAY_STATUS: PaymentStatus;
  PAY_REF: string | null;
  ORD_STATUS?: OrderStatus;
  CUST_FNAME?: string;
  CUST_LNAME?: string;
  CUST_EMAIL?: string;
}

// 15 & 16. SHIPMENT / CARRIER
export interface Carrier {
  CARRIER_ID: number;
  CAR_NAME: string;
  CAR_SERVICE: string;
  CAR_PHONE: string | null;
  CAR_TRACK_URL: string | null;
  CAR_RATE: number;
}

export interface Shipment {
  SHIP_ID: number;
  SHIP_DATE: string;
  SHIP_TRACKING: string;
  SHIP_STATUS: ShipmentStatus;
  SHIP_ESTIMATED: string | null;
  SHIP_DELIVERED: string | null;
  ORDER_ID: number;
  CARRIER_ID: number;
  CAR_NAME?: string;
  CAR_SERVICE?: string;
  CAR_TRACK_URL?: string | null;
  ORD_STATUS?: OrderStatus;
  CUST_FNAME?: string;
  CUST_LNAME?: string;
}

export interface Order {
  ORDER_ID: number;
  ORD_DATE: string;
  ORD_STATUS: OrderStatus;
  ORD_DISCOUNT: number;
  ORD_SHIPPING: number;
  ORD_TOTAL: number;
  ORD_NOTES: string | null;
  ORD_COUPON: string | null;
  CUSTOMER_ID: number;
  ADDRESS_ID: number;
  CUST_FNAME?: string;
  CUST_LNAME?: string;
  CUST_EMAIL?: string;
  ADDR_LINE1?: string;
  ADDR_CITY?: string;
  ADDR_STATE?: string;
  ADDR_POSTAL?: string;
  item_count?: number;
  PAY_METHOD?: PaymentMethod | null;
  PAY_STATUS?: PaymentStatus | null;
  PAY_REF?: string | null;
  items?: OrderItem[];
  payment?: Payment | null;
  shipments?: Shipment[];
}

// Supporting extension types
export interface Coupon {
  COUPON_CODE: string;
  COUPON_DESC: string | null;
  COUPON_TYPE: CouponType;
  COUPON_VALUE: number;
  COUPON_MIN_ORDER: number;
  COUPON_MAX_USES: number | null;
  COUPON_USED_COUNT: number;
  COUPON_EXPIRES_AT: string | null;
  COUPON_ACTIVE: number;
}

export interface DashboardStats {
  total_sales: number;
  total_orders: number;
  total_customers: number;
  total_products: number;
  low_stock_count: number;
  pending_orders: number;
  recent_orders: Order[];
  low_stock_items: InventoryRecord[];
  sales_by_month: { month: string; revenue: number; orders: number }[];
  orders_by_status: { status: string; count: number }[];
  top_products: { PRODUCT_ID: number; PROD_NAME: string; units_sold: number; revenue: number }[];
}
