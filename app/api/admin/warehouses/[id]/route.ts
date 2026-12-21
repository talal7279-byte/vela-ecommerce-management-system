import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { warehouseSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = warehouseSchema.parse(await req.json());
    const res = await executeSql(
      `UPDATE WAREHOUSE SET WH_NAME = ?, WH_CITY = ?, WH_PHONE = ?, WH_CAPACITY = ?, WH_MANAGER = ?
       WHERE WAREHOUSE_ID = ?`,
      [data.WH_NAME, data.WH_CITY, data.WH_PHONE || null, data.WH_CAPACITY, data.WH_MANAGER || null, Number(id)]
    );
    if (res.affectedRows === 0) throw new AppError("Warehouse not found.", 404);
    return NextResponse.json({ ok: true, message: "Warehouse updated." });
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
    const res = await executeSql(`DELETE FROM WAREHOUSE WHERE WAREHOUSE_ID = ?`, [Number(id)]);
    if (res.affectedRows === 0) throw new AppError("Warehouse not found.", 404);
    return NextResponse.json({ ok: true, message: "Warehouse deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
