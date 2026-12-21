import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { cartUpdateSchema } from "@/lib/validators";
import { getCartSummary } from "@/services/cart.service";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await requireAuth();
    const { productId } = await params;
    const pid = Number(productId);
    const data = cartUpdateSchema.parse(await req.json());

    const cart = await queryOne<{ CART_ID: number }>(
      `SELECT CART_ID FROM CART WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active' LIMIT 1`,
      [session.id]
    );
    if (!cart) throw new AppError("Active cart not found.", 404);

    const stock = await queryOne<{ qty: number }>(
      `SELECT COALESCE(SUM(INV_QTY), 0) AS qty FROM INVENTORY WHERE PRODUCT_ID = ?`,
      [pid]
    );
    if ((stock?.qty ?? 0) < data.qty) {
      throw new AppError(`Only ${stock?.qty ?? 0} unit(s) currently available.`, 400);
    }

    const res = await executeSql(
      `UPDATE CART_ITEM SET CI_QTY = ?, CI_NOTES = COALESCE(?, CI_NOTES)
       WHERE CART_ID = ? AND PRODUCT_ID = ?`,
      [data.qty, data.notes ?? null, cart.CART_ID, pid]
    );
    if (res.affectedRows === 0) throw new AppError("Cart item not found.", 404);

    return NextResponse.json(await getCartSummary(session.id));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await requireAuth();
    const { productId } = await params;
    const cart = await queryOne<{ CART_ID: number }>(
      `SELECT CART_ID FROM CART WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active' LIMIT 1`,
      [session.id]
    );
    if (cart) {
      await executeSql(`DELETE FROM CART_ITEM WHERE CART_ID = ? AND PRODUCT_ID = ?`, [
        cart.CART_ID,
        Number(productId),
      ]);
    }
    return NextResponse.json(await getCartSummary(session.id));
  } catch (err) {
    return handleApiError(err);
  }
}
