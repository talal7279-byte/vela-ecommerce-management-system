import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { carrierSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const data = carrierSchema.parse(await req.json());

    const res = await executeSql(
      `UPDATE CARRIER
       SET CAR_NAME = ?, CAR_SERVICE = ?, CAR_PHONE = ?,
           CAR_TRACK_URL = ?, CAR_RATE = ?
       WHERE CARRIER_ID = ?`,
      [
        data.CAR_NAME,
        data.CAR_SERVICE,
        data.CAR_PHONE || null,
        data.CAR_TRACKING_URL || null,
        data.CAR_RATE,
        Number(id),
      ]
    );

    if (res.affectedRows === 0) {
      throw new AppError("Carrier not found.", 404);
    }

    return NextResponse.json({
      ok: true,
      message: "Carrier updated.",
    });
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
    const res = await executeSql(
      `DELETE FROM CARRIER WHERE CARRIER_ID = ?`,
      [Number(id)]
    );

    if (res.affectedRows === 0) {
      throw new AppError("Carrier not found.", 404);
    }

    return NextResponse.json({
      ok: true,
      message: "Carrier deleted.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}