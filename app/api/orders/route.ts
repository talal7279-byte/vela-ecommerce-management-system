import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/constants";
import { queryRows } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { checkoutSchema } from "@/lib/validators";
import { placeOrderFromCart } from "@/services/order.service";
import { Order } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const sp = req.nextUrl.searchParams;
    const scopeAll = sp.get("scope") === "all";
    if (scopeAll && session.role !== "admin") {
      throw new AppError("Administrator privileges required.", 403);
    }

    const conds: string[] = [];
    const params: unknown[] = [];
    if (!scopeAll) {
      conds.push("o.CUSTOMER_ID = ?");
      params.push(session.id);
    }
    const status = sp.get("status");
    if (status) {
      if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
        throw new AppError("Invalid order status.", 400);
      }
      conds.push("o.ORD_STATUS = ?");
      params.push(status);
    }
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";

    const orders = await queryRows<Order>(
      `SELECT o.*, c.CUST_FNAME, c.CUST_LNAME, c.CUST_EMAIL, a.ADDR_CITY,
              pay.PAY_METHOD, pay.PAY_STATUS, pay.PAY_REF,
              (SELECT COALESCE(SUM(oi.OI_QTY), 0) FROM ORDER_ITEM oi WHERE oi.ORDER_ID = o.ORDER_ID) AS item_count
       FROM ORDERS o
       JOIN CUSTOMER c ON c.CUSTOMER_ID = o.CUSTOMER_ID
       JOIN ADDRESS a ON a.ADDRESS_ID = o.ADDRESS_ID
       LEFT JOIN PAYMENT pay ON pay.ORDER_ID = o.ORDER_ID
       ${where}
       ORDER BY o.ORD_DATE DESC, o.ORDER_ID DESC`,
      params
    );

    return NextResponse.json({ orders });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const data = checkoutSchema.parse(await req.json());
    const result = await placeOrderFromCart({
      customerId: session.id,
      customerEmail: session.email,
      addressId: data.addressId,
      carrierId: data.carrierId,
      paymentMethod: data.paymentMethod,
      notes: data.notes || null,
    });
    return NextResponse.json({ ...result, message: "Order placed." }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
