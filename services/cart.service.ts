import { PoolConnection } from "mysql2/promise";
import { executeSql, queryOne, queryRows } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { CartItem, CartSummary, Coupon } from "@/types";

export async function getOrCreateActiveCart(
  customerId: number,
  conn?: PoolConnection
): Promise<{ CART_ID: number; CART_COUPON: string | null }> {
  const existing = await queryOne<{ CART_ID: number; CART_COUPON: string | null }>(
    `SELECT CART_ID, CART_COUPON FROM CART
     WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active'
     ORDER BY CART_UPDATED DESC LIMIT 1`,
    [customerId],
    conn
  );
  if (existing) return existing;

  const res = await executeSql(
    `INSERT INTO CART (CUSTOMER_ID, CART_STATUS) VALUES (?, 'active')`,
    [customerId],
    conn
  );
  return { CART_ID: res.insertId, CART_COUPON: null };
}

export async function evaluateCoupon(
  code: string | null,
  subtotal: number,
  conn?: PoolConnection
): Promise<{ valid: boolean; discount: number; message: string | null; coupon: Coupon | null }> {
  if (!code) return { valid: false, discount: 0, message: null, coupon: null };

  const coupon = await queryOne<Coupon>(
    `SELECT * FROM COUPON WHERE COUPON_CODE = ?`,
    [code.toUpperCase()],
    conn
  );
  if (!coupon || !coupon.COUPON_ACTIVE) {
    return { valid: false, discount: 0, message: "Coupon code is invalid or inactive.", coupon: null };
  }
  if (coupon.COUPON_EXPIRES_AT && new Date(coupon.COUPON_EXPIRES_AT.replace(" ", "T")) < new Date()) {
    return { valid: false, discount: 0, message: "This coupon has expired.", coupon: null };
  }
  if (coupon.COUPON_MAX_USES !== null && coupon.COUPON_USED_COUNT >= coupon.COUPON_MAX_USES) {
    return { valid: false, discount: 0, message: "This coupon has reached its usage limit.", coupon: null };
  }
  if (subtotal < Number(coupon.COUPON_MIN_ORDER)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of $${Number(coupon.COUPON_MIN_ORDER).toFixed(2)} required for ${coupon.COUPON_CODE}.`,
      coupon: null,
    };
  }

  let discount =
    coupon.COUPON_TYPE === "percent"
      ? (subtotal * Number(coupon.COUPON_VALUE)) / 100
      : Number(coupon.COUPON_VALUE);
  discount = Math.min(Number(discount.toFixed(2)), subtotal);

  return {
    valid: true,
    discount,
    message: `Applied ${coupon.COUPON_CODE} (${
      coupon.COUPON_TYPE === "percent"
        ? `${Number(coupon.COUPON_VALUE)}% off`
        : `$${Number(coupon.COUPON_VALUE).toFixed(2)} off`
    })`,
    coupon,
  };
}

export async function getCartSummary(
  customerId: number,
  conn?: PoolConnection
): Promise<CartSummary> {
  const cart = await queryOne<{ CART_ID: number; CART_COUPON: string | null }>(
    `SELECT CART_ID, CART_COUPON FROM CART
     WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active'
     ORDER BY CART_UPDATED DESC LIMIT 1`,
    [customerId],
    conn
  );

  if (!cart) {
    return {
      CART_ID: null,
      CART_COUPON: null,
      items: [],
      item_count: 0,
      subtotal: 0,
      discount: 0,
      coupon_message: null,
      total: 0,
    };
  }

  const items = await queryRows<CartItem>(
    `SELECT
       ci.CART_ID, ci.PRODUCT_ID, ci.CI_QTY, ci.CI_UNIT_PRICE, ci.CI_ADDED_DATE, ci.CI_NOTES,
       p.PROD_NAME, p.PROD_SKU, p.PROD_IMAGE_URL, p.PROD_PRICE, p.PROD_STATUS,
       COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty,
       ROUND(ci.CI_QTY * p.PROD_PRICE, 2) AS line_total
     FROM CART_ITEM ci
     JOIN PRODUCT p ON p.PRODUCT_ID = ci.PRODUCT_ID
     WHERE ci.CART_ID = ?
     ORDER BY ci.CI_ADDED_DATE DESC`,
    [cart.CART_ID],
    conn
  );

  const subtotal = Number(items.reduce((sum, i) => sum + Number(i.line_total), 0).toFixed(2));
  const itemCount = items.reduce((sum, i) => sum + Number(i.CI_QTY), 0);
  const couponEval = await evaluateCoupon(cart.CART_COUPON, subtotal, conn);
  const total = Math.max(0, Number((subtotal - couponEval.discount).toFixed(2)));

  return {
    CART_ID: cart.CART_ID,
    CART_COUPON: couponEval.valid ? cart.CART_COUPON : cart.CART_COUPON,
    items,
    item_count: itemCount,
    subtotal,
    discount: couponEval.discount,
    coupon_message: couponEval.message,
    total,
  };
}

export async function addItemToCart(
  
  customerId: number,
  productId: number,
  qty: number,
  notes?: string | null
): Promise<CartSummary> {
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
    throw new AppError("Quantity must be a whole number between 1 and 99.", 400);
  }
  const product = await queryOne<{
    PRODUCT_ID: number;
    PROD_PRICE: number;
    PROD_STATUS: string;
    stock_qty: number;
  }>(
    `SELECT p.PRODUCT_ID, p.PROD_PRICE, p.PROD_STATUS,
            COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty
     FROM PRODUCT p WHERE p.PRODUCT_ID = ?`,
    [productId]
  );

  if (!product || product.PROD_STATUS !== "active") {
    throw new AppError("This product is currently unavailable.", 404);
  }
  if (product.stock_qty <= 0) {
    throw new AppError("This product is currently out of stock.", 400);
  }

  const cart = await getOrCreateActiveCart(customerId);
  const existing = await queryOne<{ CI_QTY: number }>(
    `SELECT CI_QTY FROM CART_ITEM WHERE CART_ID = ? AND PRODUCT_ID = ?`,
    [cart.CART_ID, productId]
  );

  const newQty = (existing?.CI_QTY || 0) + qty;
  if (newQty > product.stock_qty) {
    throw new AppError(`Only ${product.stock_qty} unit(s) available in stock.`, 400);
  }

  // Upsert leverages composite PK (CART_ID, PRODUCT_ID) to prevent duplicate cart rows
  await executeSql(
    `INSERT INTO CART_ITEM (CART_ID, PRODUCT_ID, CI_QTY, CI_UNIT_PRICE, CI_NOTES)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       CI_QTY = VALUES(CI_QTY),
       CI_UNIT_PRICE = VALUES(CI_UNIT_PRICE),
       CI_NOTES = COALESCE(VALUES(CI_NOTES), CI_NOTES)`,
    [cart.CART_ID, productId, newQty, product.PROD_PRICE, notes ?? null]
  );
  await executeSql(`UPDATE CART SET CART_UPDATED = NOW() WHERE CART_ID = ?`, [cart.CART_ID]);

  return getCartSummary(customerId);
}
