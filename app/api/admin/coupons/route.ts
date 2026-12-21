import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryRows } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { couponSchema } from "@/lib/validators";
import { Coupon } from "@/types";

export async function GET() {
  try {
    await requireAdmin();
    const coupons = await queryRows<Coupon>(`SELECT * FROM COUPON ORDER BY COUPON_CODE ASC`);
    return NextResponse.json({ coupons });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = couponSchema.parse(await req.json());
    await executeSql(
      `INSERT INTO COUPON (COUPON_CODE, COUPON_DESC, COUPON_TYPE, COUPON_VALUE, COUPON_MIN_ORDER, COUPON_MAX_USES, COUPON_EXPIRES_AT, COUPON_ACTIVE)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.COUPON_CODE,
        data.COUPON_DESC || null,
        data.COUPON_TYPE,
        data.COUPON_VALUE,
        data.COUPON_MIN_ORDER,
        data.COUPON_MAX_USES ?? null,
        data.COUPON_EXPIRES_AT || null,
        data.COUPON_ACTIVE === false || data.COUPON_ACTIVE === 0 ? 0 : 1,
      ]
    );
    return NextResponse.json({ ok: true, message: "Coupon created." }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
