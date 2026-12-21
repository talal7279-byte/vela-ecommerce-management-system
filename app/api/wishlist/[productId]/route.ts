import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await requireAuth();
    const { productId } = await params;
    await executeSql(`DELETE FROM WISHLIST_ITEM WHERE CUSTOMER_ID = ? AND PRODUCT_ID = ?`, [
      session.id,
      Number(productId),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
