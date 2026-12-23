import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { orderStatusSchema } from "@/lib/validators";
import { cancelOrderWithRestock, getOrderDetail } from "@/services/order.service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new AppError("Invalid order ID.", 400);
    }

    const order = await getOrderDetail(
      orderId,
      session.role === "admin" ? undefined : session.id
    );

    if (!order) throw new AppError("Order not found.", 404);

    return NextResponse.json({ order });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new AppError("Invalid order ID.", 400);
    }

    const data = orderStatusSchema.parse(await req.json());

    if (data.ORD_STATUS === "cancelled") {
      const res = await cancelOrderWithRestock(
        orderId,
        session.id,
        session.role === "admin"
      );

      return NextResponse.json({
        ok: true,
        ...res,
        message: "Order cancelled and inventory restored.",
      });
    }

    if (session.role !== "admin") {
      throw new AppError(
        "Only administrators can update order statuses.",
        403
      );
    }

    const res = await executeSql(
      `UPDATE ORDERS
       SET ORD_STATUS = ?, ORD_NOTES = COALESCE(?, ORD_NOTES)
       WHERE ORDER_ID = ?`,
      [data.ORD_STATUS, data.notes ?? null, orderId]
    );

    if (res.affectedRows === 0) {
      throw new AppError("Order not found.", 404);
    }

    return NextResponse.json({
      ok: true,
      message: "Order status updated.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}