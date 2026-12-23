
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { paymentUpdateSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    await requireAdmin();

    const { orderId } = await params;
    const oid = Number(orderId);

    if (!Number.isInteger(oid) || oid <= 0) {
      throw new AppError("Invalid order ID.", 400);
    }

    const data = paymentUpdateSchema.parse(await req.json());

    const existing = await queryOne<{
      ORDER_ID: number;
      PAY_METHOD: string;
      PAY_REF: string | null;
    }>(
      `SELECT ORDER_ID, PAY_METHOD, PAY_REF
       FROM PAYMENT
       WHERE ORDER_ID = ?`,
      [oid]
    );

    if (!existing) {
      throw new AppError("Payment record not found.", 404);
    }

    // Never mark a payment as paid without verified confirmation and reference.
    if (data.PAY_STATUS === "paid") {
      if (
        !data.verifiedConfirmation ||
        !data.PAY_REFERENCE ||
        data.PAY_REFERENCE.trim().length < 4
      ) {
        throw new AppError(
          "Verified payment confirmation and a valid receipt/transaction reference are required before marking a payment as paid.",
          400
        );
      }
    }

    await executeSql(
      `UPDATE PAYMENT
       SET PAY_STATUS = ?,
           PAY_REF = COALESCE(?, PAY_REF),
           PAY_DATE = NOW()
       WHERE ORDER_ID = ?`,
      [data.PAY_STATUS, data.PAY_REFERENCE || null, oid]
    );

    if (data.PAY_STATUS === "paid") {
      await executeSql(
        `UPDATE ORDERS
         SET ORD_STATUS = IF(ORD_STATUS = 'pending', 'confirmed', ORD_STATUS)
         WHERE ORDER_ID = ?`,
        [oid]
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Payment record updated.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
