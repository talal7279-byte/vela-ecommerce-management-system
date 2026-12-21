import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { couponApplySchema } from "@/lib/validators";
import { evaluateCoupon, getCartSummary, getOrCreateActiveCart } from "@/services/cart.service";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const { code } = couponApplySchema.parse(await req.json());
    const cart = await getOrCreateActiveCart(session.id);
    const current = await getCartSummary(session.id);

    const check = await evaluateCoupon(code, current.subtotal);
    if (!check.valid) {
      throw new AppError(check.message || "Invalid coupon code.", 400);
    }

    await executeSql(`UPDATE CART SET CART_COUPON = ?, CART_UPDATED = NOW() WHERE CART_ID = ?`, [
      code,
      cart.CART_ID,
    ]);

    return NextResponse.json(await getCartSummary(session.id));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const session = await requireAuth();
    const cart = await getOrCreateActiveCart(session.id);
    await executeSql(`UPDATE CART SET CART_COUPON = NULL, CART_UPDATED = NOW() WHERE CART_ID = ?`, [
      cart.CART_ID,
    ]);
    return NextResponse.json(await getCartSummary(session.id));
  } catch (err) {
    return handleApiError(err);
  }
}
