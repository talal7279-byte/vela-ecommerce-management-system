import { executeSql, queryOne, queryRows, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { createStripePaymentIntent, getOnlinePaymentGatewayStatus } from "@/lib/payment-provider";
import { Order, OrderItem, OrderStatus, Payment, PaymentMethod, Shipment } from "@/types";
import { evaluateCoupon } from "./cart.service";

export async function placeOrderFromCart(params: {
  customerId: number;
  customerEmail: string;
  addressId: number;
  carrierId: number;
  paymentMethod: PaymentMethod;
  notes?: string | null;
}) {
  const result = await withTransaction(async (conn) => {
    // 1. Validate address belongs to customer
    const address = await queryOne<{ ADDRESS_ID: number }>(
      `SELECT ADDRESS_ID FROM ADDRESS WHERE ADDRESS_ID = ? AND CUSTOMER_ID = ?`,
      [params.addressId, params.customerId],
      conn
    );
    if (!address) {
      throw new AppError("Selected shipping address was not found.", 400);
    }

    // 2. Validate carrier & get authoritative shipping rate
    const carrier = await queryOne<{ CARRIER_ID: number; CAR_RATE: number; CAR_NAME: string }>(
      `SELECT CARRIER_ID, CAR_RATE, CAR_NAME FROM CARRIER WHERE CARRIER_ID = ?`,
      [params.carrierId],
      conn
    );
    if (!carrier) {
      throw new AppError("Selected shipping carrier was not found.", 400);
    }

    // 3. Lock active cart
    const cart = await queryOne<{ CART_ID: number; CART_COUPON: string | null }>(
      `SELECT CART_ID, CART_COUPON FROM CART
       WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active'
       ORDER BY CART_UPDATED DESC LIMIT 1 FOR UPDATE`,
      [params.customerId],
      conn
    );
    if (!cart) {
      throw new AppError("Your shopping cart is empty.", 400);
    }

    // 4. Fetch cart items with authoritative current product prices
    const items = await queryRows<{
      PRODUCT_ID: number;
      CI_QTY: number;
      PROD_NAME: string;
      PROD_PRICE: number;
      PROD_STATUS: string;
    }>(
      `SELECT ci.PRODUCT_ID, ci.CI_QTY, p.PROD_NAME, p.PROD_PRICE, p.PROD_STATUS
       FROM CART_ITEM ci
       JOIN PRODUCT p ON p.PRODUCT_ID = ci.PRODUCT_ID
       WHERE ci.CART_ID = ?`,
      [cart.CART_ID],
      conn
    );
    if (items.length === 0) {
      throw new AppError("Your shopping cart is empty.", 400);
    }

    // 5. Verify & deduct inventory atomically across warehouses (highest-stock first)
    let subtotal = 0;
    for (const item of items) {
      if (item.PROD_STATUS !== "active") {
        throw new AppError(`"${item.PROD_NAME}" is no longer available.`, 400);
      }

      const warehouses = await queryRows<{ WAREHOUSE_ID: number; INV_QTY: number }>(
        `SELECT WAREHOUSE_ID, INV_QTY FROM INVENTORY
         WHERE PRODUCT_ID = ? AND INV_QTY > 0
         ORDER BY INV_QTY DESC FOR UPDATE`,
        [item.PRODUCT_ID],
        conn
      );

      const available = warehouses.reduce((s, w) => s + Number(w.INV_QTY), 0);
      if (available < item.CI_QTY) {
        throw new AppError(
          `Insufficient stock for "${item.PROD_NAME}" (${available} available, ${item.CI_QTY} requested).`,
          400
        );
      }

      let remaining = item.CI_QTY;
      for (const wh of warehouses) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, Number(wh.INV_QTY));
        await executeSql(
          `UPDATE INVENTORY SET INV_QTY = INV_QTY - ? WHERE WAREHOUSE_ID = ? AND PRODUCT_ID = ?`,
          [take, wh.WAREHOUSE_ID, item.PRODUCT_ID],
          conn
        );
        remaining -= take;
      }

      subtotal += Number(item.PROD_PRICE) * Number(item.CI_QTY);
    }
    subtotal = Number(subtotal.toFixed(2));

    // 6. Re-evaluate coupon server-side inside the transaction
    const couponEval = await evaluateCoupon(cart.CART_COUPON, subtotal, conn);
    const discount = couponEval.valid ? couponEval.discount : 0;
    const appliedCoupon = couponEval.valid ? cart.CART_COUPON : null;
    const shipping = Number(carrier.CAR_RATE);
    const orderTotal = Number(Math.max(0, subtotal - discount + shipping).toFixed(2));

    // 7. Create ORDERS row
    const orderRes = await executeSql(
      `INSERT INTO ORDERS (ORD_DATE, ORD_STATUS, ORD_DISCOUNT, ORD_SHIPPING, ORD_TOTAL, ORD_NOTES, ORD_COUPON, CUSTOMER_ID, ADDRESS_ID)
       VALUES (NOW(), 'pending', ?, ?, ?, ?, ?, ?, ?)`,
      [discount, shipping, orderTotal, params.notes ?? null, appliedCoupon, params.customerId, params.addressId],
      conn
    );
    const orderId = orderRes.insertId;

    // 8. Insert ORDER_ITEM rows with historical unit price snapshot & proportional discount
    let remainingDiscount = discount;
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const grossLine = Number((Number(item.PROD_PRICE) * Number(item.CI_QTY)).toFixed(2));
      let itemDiscount = 0;
      if (discount > 0 && subtotal > 0) {
        itemDiscount =
          idx === items.length - 1
            ? Number(remainingDiscount.toFixed(2))
            : Number(((grossLine / subtotal) * discount).toFixed(2));
        itemDiscount = Math.min(itemDiscount, grossLine);
        remainingDiscount -= itemDiscount;
      }
      const lineTotal = Number((grossLine - itemDiscount).toFixed(2));

      await executeSql(
        `INSERT INTO ORDER_ITEM (ORDER_ID, PRODUCT_ID, OI_QTY, OI_UNIT_PRICE, OI_DISCOUNT, OI_LINE_TOTAL)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.PRODUCT_ID, item.CI_QTY, item.PROD_PRICE, itemDiscount, lineTotal],
        conn
      );
    }

    // 9. Increment coupon usage if applied
    if (appliedCoupon) {
      await executeSql(
        `UPDATE COUPON SET COUPON_USED_COUNT = COUPON_USED_COUNT + 1 WHERE COUPON_CODE = ?`,
        [appliedCoupon],
        conn
      );
    }

    // 10. Create PAYMENT row — NEVER mark as paid without verified confirmation!
    const initialRef =
      params.paymentMethod === "cod"
        ? `COD-PENDING-${orderId}`
        : `AWAITING-VERIFY-${orderId}`;

    await executeSql(
      `INSERT INTO PAYMENT (ORDER_ID, PAY_METHOD, PAY_AMOUNT, PAY_DATE, PAY_STATUS, PAY_REF)
       VALUES (?, ?, ?, NOW(), 'pending', ?)`,
      [orderId, params.paymentMethod, orderTotal, initialRef],
      conn
    );

    // 11. Convert cart & clear items
    await executeSql(`UPDATE CART SET CART_STATUS = 'converted', CART_UPDATED = NOW() WHERE CART_ID = ?`, [
      cart.CART_ID,
    ], conn);
    await executeSql(`DELETE FROM CART_ITEM WHERE CART_ID = ?`, [cart.CART_ID], conn);

    return { orderId, orderTotal, discount, shipping, subtotal, carrierName: carrier.CAR_NAME };
  });

  // 12. Optional online payment gateway initialization (Stripe) when credentials exist
  let clientSecret: string | null = null;
  const gateway = getOnlinePaymentGatewayStatus();
  if ((params.paymentMethod === "card" || params.paymentMethod === "online_gateway") && gateway.configured) {
    const intent = await createStripePaymentIntent({
      amountUsd: result.orderTotal,
      orderId: result.orderId,
      customerEmail: params.customerEmail,
    });
    if (intent) {
      clientSecret = intent.clientSecret;
      await executeSql(`UPDATE PAYMENT SET PAY_REF = ? WHERE ORDER_ID = ?`, [intent.id, result.orderId]);
    }
  }

  return {
    ...result,
    paymentStatus: "pending" as const,
    gatewayConfigured: gateway.configured,
    clientSecret,
  };
}

export async function getOrderDetail(orderId: number, customerId?: number): Promise<Order | null> {
  const whereCustomer = customerId ? "AND o.CUSTOMER_ID = ?" : "";
  const params = customerId ? [orderId, customerId] : [orderId];

  const order = await queryOne<Order>(
    `SELECT o.*, c.CUST_FNAME, c.CUST_LNAME, c.CUST_EMAIL,
            a.ADDR_LINE1, a.ADDR_CITY, a.ADDR_STATE, a.ADDR_POSTAL
     FROM ORDERS o
     JOIN CUSTOMER c ON c.CUSTOMER_ID = o.CUSTOMER_ID
     JOIN ADDRESS a ON a.ADDRESS_ID = o.ADDRESS_ID
     WHERE o.ORDER_ID = ? ${whereCustomer}`,
    params
  );
  if (!order) return null;

  const items = await queryRows<OrderItem>(
    `SELECT oi.*, p.PROD_NAME, p.PROD_SKU, p.PROD_IMAGE_URL
     FROM ORDER_ITEM oi
     JOIN PRODUCT p ON p.PRODUCT_ID = oi.PRODUCT_ID
     WHERE oi.ORDER_ID = ?`,
    [orderId]
  );

  const payment = await queryOne<Payment>(
    `SELECT * FROM PAYMENT WHERE ORDER_ID = ?`,
    [orderId]
  );

  const shipments = await queryRows<Shipment>(
    `SELECT s.*, car.CAR_NAME, car.CAR_SERVICE, car.CAR_TRACK_URL
     FROM SHIPMENT s
     JOIN CARRIER car ON car.CARRIER_ID = s.CARRIER_ID
     WHERE s.ORDER_ID = ?
     ORDER BY s.SHIP_DATE DESC`,
    [orderId]
  );

  return { ...order, items, payment, shipments };
}

export async function cancelOrderWithRestock(orderId: number, requesterId: number, isAdmin: boolean) {
  return withTransaction(async (conn) => {
    const order = await queryOne<{ ORDER_ID: number; CUSTOMER_ID: number; ORD_STATUS: OrderStatus }>(
      `SELECT ORDER_ID, CUSTOMER_ID, ORD_STATUS FROM ORDERS WHERE ORDER_ID = ? FOR UPDATE`,
      [orderId],
      conn
    );
    if (!order) throw new AppError("Order not found.", 404);
    if (!isAdmin && order.CUSTOMER_ID !== requesterId) {
      throw new AppError("Forbidden.", 403);
    }
    if (order.ORD_STATUS === "cancelled") {
      throw new AppError("Order is already cancelled.", 400);
    }
    if (!isAdmin && !["pending", "confirmed"].includes(order.ORD_STATUS)) {
      throw new AppError("Orders already in processing or shipped cannot be cancelled online.", 400);
    }

    const items = await queryRows<{ PRODUCT_ID: number; OI_QTY: number }>(
      `SELECT PRODUCT_ID, OI_QTY FROM ORDER_ITEM WHERE ORDER_ID = ?`,
      [orderId],
      conn
    );

    // Restock items back to the first existing warehouse record for each product (or warehouse 1)
    for (const item of items) {
      const inv = await queryOne<{ WAREHOUSE_ID: number }>(
        `SELECT WAREHOUSE_ID FROM INVENTORY WHERE PRODUCT_ID = ? ORDER BY INV_QTY DESC LIMIT 1`,
        [item.PRODUCT_ID],
        conn
      );
      if (inv) {
        await executeSql(
          `UPDATE INVENTORY SET INV_QTY = INV_QTY + ? WHERE WAREHOUSE_ID = ? AND PRODUCT_ID = ?`,
          [item.OI_QTY, inv.WAREHOUSE_ID, item.PRODUCT_ID],
          conn
        );
      } else {
        const defaultWh = await queryOne<{ WAREHOUSE_ID: number }>(
          `SELECT WAREHOUSE_ID FROM WAREHOUSE ORDER BY WAREHOUSE_ID ASC LIMIT 1`,
          [],
          conn
        );
        if (defaultWh) {
          await executeSql(
            `INSERT INTO INVENTORY (WAREHOUSE_ID, PRODUCT_ID, INV_QTY, INV_REORDER_LVL)
             VALUES (?, ?, ?, 10)`,
            [defaultWh.WAREHOUSE_ID, item.PRODUCT_ID, item.OI_QTY],
            conn
          );
        }
      }
    }

    await executeSql(
      `UPDATE ORDERS SET ORD_STATUS = 'cancelled' WHERE ORDER_ID = ?`,
      [orderId],
      conn
    );

    // Mark pending payment failed/cancelled; paid payments require explicit refund review
    await executeSql(
      `UPDATE PAYMENT SET PAY_STATUS = IF(PAY_STATUS = 'paid', 'refunded', 'failed')
       WHERE ORDER_ID = ?`,
      [orderId],
      conn
    );

    return { orderId, status: "cancelled" as const };
  });
}
