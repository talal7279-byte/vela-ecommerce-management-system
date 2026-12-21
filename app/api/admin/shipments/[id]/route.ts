import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { shipmentUpdateSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const shipId = Number(id);
    const data = shipmentUpdateSchema.parse(await req.json());

    const existing = await queryOne<{ SHIP_ID: number; ORDER_ID: number }>(
      `SELECT SHIP_ID, ORDER_ID FROM SHIPMENT WHERE SHIP_ID = ?`,
      [shipId]
    );
    if (!existing) throw new AppError("Shipment not found.", 404);

    const deliveredSql =
      data.SHIP_STATUS === "delivered"
        ? data.SHIP_DELIVERED
          ? "?"
          : "NOW()"
        : data.SHIP_DELIVERED
        ? "?"
        : "SHIP_DELIVERED";

    const sqlParams: unknown[] = [data.SHIP_STATUS];
    if (data.SHIP_DELIVERED) sqlParams.push(data.SHIP_DELIVERED);
    if (data.SHIP_TRACKING) sqlParams.push(data.SHIP_TRACKING);
    if (data.SHIP_ESTIMATED !== undefined) sqlParams.push(data.SHIP_ESTIMATED || null);
    if (data.CARRIER_ID) sqlParams.push(data.CARRIER_ID);
    sqlParams.push(shipId);

    const updates = [
      `SHIP_STATUS = ?`,
      `SHIP_DELIVERED = ${deliveredSql}`,
      ...(data.SHIP_TRACKING ? [`SHIP_TRACKING = ?`] : []),
      ...(data.SHIP_ESTIMATED !== undefined ? [`SHIP_ESTIMATED = ?`] : []),
      ...(data.CARRIER_ID ? [`CARRIER_ID = ?`] : []),
    ];

    await executeSql(`UPDATE SHIPMENT SET ${updates.join(", ")} WHERE SHIP_ID = ?`, sqlParams);

    if (data.SHIP_STATUS === "delivered") {
      await executeSql(`UPDATE ORDERS SET ORD_STATUS = 'delivered' WHERE ORDER_ID = ?`, [
        existing.ORDER_ID,
      ]);
    } else if (["in_transit", "out_for_delivery"].includes(data.SHIP_STATUS)) {
      await executeSql(
        `UPDATE ORDERS SET ORD_STATUS = 'shipped' WHERE ORDER_ID = ? AND ORD_STATUS NOT IN ('delivered', 'cancelled')`,
        [existing.ORDER_ID]
      );
    }

    return NextResponse.json({ ok: true, message: "Shipment updated." });
  } catch (err) {
    return handleApiError(err);
  }
}
