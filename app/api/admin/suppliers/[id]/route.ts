import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { supplierSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = supplierSchema.parse(await req.json());
    const res = await executeSql(
      `UPDATE SUPPLIER SET SUP_NAME = ?, SUP_CONTACT = ?, SUP_EMAIL = ?, SUP_PHONE = ?, SUP_COUNTRY = ?
       WHERE SUPPLIER_ID = ?`,
      [
        data.SUP_NAME,
        data.SUP_CONTACT || null,
        data.SUP_EMAIL || null,
        data.SUP_PHONE || null,
        data.SUP_COUNTRY || null,
        Number(id),
      ]
    );
    if (res.affectedRows === 0) throw new AppError("Supplier not found.", 404);
    return NextResponse.json({ ok: true, message: "Supplier updated." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const res = await executeSql(`DELETE FROM SUPPLIER WHERE SUPPLIER_ID = ?`, [Number(id)]);
    if (res.affectedRows === 0) throw new AppError("Supplier not found.", 404);
    return NextResponse.json({ ok: true, message: "Supplier deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
