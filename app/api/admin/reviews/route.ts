import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryRows } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { reviewModerateSchema } from "@/lib/validators";
import { Review } from "@/types";

export async function GET() {
  try {
    await requireAdmin();
    const reviews = await queryRows<Review>(
      `SELECT r.*, c.CUST_FNAME, c.CUST_LNAME, p.PROD_NAME
       FROM REVIEW r
       JOIN CUSTOMER c ON c.CUSTOMER_ID = r.CUSTOMER_ID
       JOIN PRODUCT p ON p.PRODUCT_ID = r.PRODUCT_ID
       ORDER BY FIELD(r.REV_STATUS, 'pending', 'approved', 'rejected'), r.REV_DATE DESC`
    );
    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const data = reviewModerateSchema.parse(await req.json());
    await executeSql(`UPDATE REVIEW SET REV_STATUS = ? WHERE REVIEW_ID = ?`, [
      data.REV_STATUS,
      data.REVIEW_ID,
    ]);
    return NextResponse.json({ ok: true, message: "Review status updated." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const id = Number(req.nextUrl.searchParams.get("id"));
    await executeSql(`DELETE FROM REVIEW WHERE REVIEW_ID = ?`, [id]);
    return NextResponse.json({ ok: true, message: "Review deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
