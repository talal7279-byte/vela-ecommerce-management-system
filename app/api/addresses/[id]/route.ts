import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { addressSchema } from "@/lib/validators";

function parseId(id: string): number {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw new AppError("Invalid address ID.", 400);
  return n;
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const addressId = parseId((await params).id);
    const data = addressSchema.parse(await req.json());
    const res = await executeSql(
      `UPDATE ADDRESS SET ADDR_LINE1 = ?, ADDR_CITY = ?, ADDR_STATE = ?, ADDR_POSTAL = ?, ADDR_TYPE = ?
       WHERE ADDRESS_ID = ? AND CUSTOMER_ID = ?`,
      [data.ADDR_LINE1, data.ADDR_CITY, data.ADDR_STATE, data.ADDR_POSTAL, data.ADDR_TYPE, addressId, session.id]
    );
    if (res.affectedRows === 0) throw new AppError("Address not found.", 404);
    return NextResponse.json({ ok: true, message: "Address updated." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const addressId = parseId((await params).id);
    const res = await executeSql(
      `DELETE FROM ADDRESS WHERE ADDRESS_ID = ? AND CUSTOMER_ID = ?`,
      [addressId, session.id]
    );
    if (res.affectedRows === 0) throw new AppError("Address not found.", 404);
    return NextResponse.json({ ok: true, message: "Address removed." });
  } catch (err) {
    return handleApiError(err);
  }
}
