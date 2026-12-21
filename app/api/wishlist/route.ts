import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql, queryOne, queryRows } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { Product } from "@/types";

export async function GET() {
  try {
    const session = await requireAuth();
    const items = await queryRows<Product>(
      `SELECT p.*, c.CAT_NAME, c.CAT_SLUG,
              COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty,
              COALESCE((SELECT ROUND(AVG(r.REV_RATING), 1) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS avg_rating,
              COALESCE((SELECT COUNT(*) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS review_count
       FROM WISHLIST_ITEM w
       JOIN PRODUCT p ON p.PRODUCT_ID = w.PRODUCT_ID
       JOIN CATEGORY c ON c.CATEGORY_ID = p.CATEGORY_ID
       WHERE w.CUSTOMER_ID = ?
       ORDER BY w.WL_ADDED_DATE DESC`,
      [session.id]
    );
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const { productId } = (await req.json()) as { productId?: number };
    const pid = Number(productId);
    if (!Number.isInteger(pid) || pid <= 0) {
      return NextResponse.json({ error: "Valid productId required" }, { status: 400 });
    }

    const exists = await queryOne<{ PRODUCT_ID: number }>(
      `SELECT PRODUCT_ID FROM WISHLIST_ITEM WHERE CUSTOMER_ID = ? AND PRODUCT_ID = ?`,
      [session.id, pid]
    );

    if (exists) {
      await executeSql(`DELETE FROM WISHLIST_ITEM WHERE CUSTOMER_ID = ? AND PRODUCT_ID = ?`, [
        session.id,
        pid,
      ]);
      return NextResponse.json({ saved: false });
    } else {
      await executeSql(`INSERT INTO WISHLIST_ITEM (CUSTOMER_ID, PRODUCT_ID) VALUES (?, ?)`, [
        session.id,
        pid,
      ]);
      return NextResponse.json({ saved: true }, { status: 201 });
    }
  } catch (err) {
    return handleApiError(err);
  }
}
