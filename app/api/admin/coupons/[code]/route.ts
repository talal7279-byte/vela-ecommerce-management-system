import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { couponSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    await requireAdmin();
    const { code } = await params;
    const data = couponSchema.parse({ ...(await req.json()), COUPON_CODE: code });
    const res = await executeSql(
      `UPDATE COUPON
       SET COUPON_DESC = ?, COUPON_TYPE = ?, COUPON_VALUE = ?, COUPON_MIN_ORDER = ?,
           COUPON_MAX_USES = ?, COUPON_EXPIRES_AT = ?, COUPON_ACTIVE = ?
       WHERE COUPON_CODE = ?`,
      [
        data.COUPON_DESC || null,
        data.COUPON_TYPE,
        data.COUPON_VALUE,
        data.COUPON_MIN_ORDER,
        data.COUPON_MAX_USES ?? null,
        data.COUPON_EXPIRES_AT || null,
        data.COUPON_ACTIVE === false || data.COUPON_ACTIVE === 0 ? 0 : 1,
        code.toUpperCase(),
      ]
    );
    if (res.affectedRows === 0) throw new AppError("Coupon not found.", 404);
    return NextResponse.json({ ok: true, message: "Coupon updated." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    await requireAdmin();
    const { code } = await params;
    await executeSql(`DELETE FROM COUPON WHERE COUPON_CODE = ?`, [code.toUpperCase()]);
    return NextResponse.json({ ok: true, message: "Coupon deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
