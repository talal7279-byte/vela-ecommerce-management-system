import { NextResponse } from "next/server";
import { getSession, requireAuth } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { cartAddSchema } from "@/lib/validators";
import { addItemToCart, getCartSummary } from "@/services/cart.service";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({
        CART_ID: null,
        CART_COUPON: null,
        items: [],
        item_count: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
      });
    }
    const summary = await getCartSummary(session.id);
    return NextResponse.json(summary);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const data = cartAddSchema.parse(await req.json());
    const summary = await addItemToCart(session.id, data.productId, data.qty, data.notes);
    return NextResponse.json(summary, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const session = await requireAuth();
    const cart = await queryOne<{ CART_ID: number }>(
      `SELECT CART_ID FROM CART WHERE CUSTOMER_ID = ? AND CART_STATUS = 'active' LIMIT 1`,
      [session.id]
    );
    if (cart) {
      await executeSql(`DELETE FROM CART_ITEM WHERE CART_ID = ?`, [cart.CART_ID]);
      await executeSql(`UPDATE CART SET CART_COUPON = NULL WHERE CART_ID = ?`, [cart.CART_ID]);
    }
    return NextResponse.json(await getCartSummary(session.id));
  } catch (err) {
    return handleApiError(err);
  }
}
