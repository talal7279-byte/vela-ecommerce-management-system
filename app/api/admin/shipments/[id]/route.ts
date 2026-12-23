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

    if (!Number.isInteger(shipId) || shipId <= 0) {
      throw new AppError("Invalid shipment ID.", 400);
    }

    const data = shipmentUpdateSchema.parse(await req.json());

    const existing = await queryOne<{ SHIP_ID: number; ORDER_ID: number }>(
      `SELECT SHIP_ID, ORDER_ID FROM SHIPMENT WHERE SHIP_ID = ?`,
      [shipId]
    );

    if (!existing) {
      throw new AppError("Shipment not found.", 404);
    }

    const deliveredDate = data.SHIP_DELIVERED_DATE;
    const estimatedDate = data.SHIP_ESTIMATED_DATE;

    const deliveredSql =
      data.SHIP_STATUS === "delivered"
        ? deliveredDate
          ? "?"
          : "NOW()"
        : deliveredDate !== undefined
          ? "?"
          : "SHIP_DELIVERED";

    const sqlParams: unknown[] = [data.SHIP_STATUS];

    if (data.SHIP_STATUS !== "delivered" && deliveredDate !== undefined) {
      sqlParams.push(deliveredDate);
    } else if (data.SHIP_STATUS === "delivered" && deliveredDate) {
      sqlParams.push(deliveredDate);
    }

    if (data.SHIP_TRACKING !== undefined) {
      sqlParams.push(data.SHIP_TRACKING || null);
    }

    if (estimatedDate !== undefined) {
      sqlParams.push(estimatedDate || null);
    }

    if (data.CAR_ID !== undefined) {
      sqlParams.push(data.CAR_ID);
    }

    sqlParams.push(shipId);

    const updates = [
      `SHIP_STATUS = ?`,
      `SHIP_DELIVERED = ${deliveredSql}`,
      ...(data.SHIP_TRACKING !== undefined
        ? [`SHIP_TRACKING = ?`]
        : []),
      ...(estimatedDate !== undefined
        ? [`SHIP_ESTIMATED = ?`]
        : []),
      ...(data.CAR_ID !== undefined
        ? [`CARRIER_ID = ?`]
        : []),
    ];

    await executeSql(
      `UPDATE SHIPMENT
       SET ${updates.join(", ")}
       WHERE SHIP_ID = ?`,
      sqlParams
    );

    if (data.SHIP_STATUS === "delivered") {
      await executeSql(
        `UPDATE ORDERS SET ORD_STATUS = 'delivered' WHERE ORDER_ID = ?`,
        [existing.ORDER_ID]
      );
    } else if (
      ["in_transit", "out_for_delivery"].includes(data.SHIP_STATUS)
    ) {
      await executeSql(
        `UPDATE ORDERS
         SET ORD_STATUS = 'shipped'
         WHERE ORDER_ID = ?
         AND ORD_STATUS NOT IN ('delivered', 'cancelled')`,
        [existing.ORDER_ID]
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Shipment updated.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}