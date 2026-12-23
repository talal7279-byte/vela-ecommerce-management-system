import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { generateTrackingNumber } from "@/lib/format";
import { shipmentCreateSchema } from "@/lib/validators";
import { listShipments } from "@/services/fulfillment.service";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ shipments: await listShipments() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const data = shipmentCreateSchema.parse(await req.json());

    const carrier = await queryOne<{ CAR_NAME: string }>(
      `SELECT CAR_NAME FROM CARRIER WHERE CARRIER_ID = ?`,
      [data.CAR_ID]
    );

    if (!carrier) {
      throw new AppError("Carrier not found.", 404);
    }

    const tracking =
      data.SHIP_TRACKING?.trim() ||
      generateTrackingNumber(carrier.CAR_NAME);

    const estimatedDate = data.SHIP_ESTIMATED_DATE || null;

    const res = await executeSql(
      `INSERT INTO SHIPMENT
       (SHIP_DATE, SHIP_TRACKING, SHIP_STATUS, SHIP_ESTIMATED, ORDER_ID, CARRIER_ID)
       VALUES (NOW(), ?, ?, ?, ?, ?)`,
      [
        tracking,
        data.SHIP_STATUS,
        estimatedDate,
        data.ORD_ID,
        data.CAR_ID,
      ]
    );

    if (["in_transit", "out_for_delivery"].includes(data.SHIP_STATUS)) {
      await executeSql(
        `UPDATE ORDERS
         SET ORD_STATUS = 'shipped'
         WHERE ORDER_ID = ?
         AND ORD_STATUS NOT IN ('delivered', 'cancelled')`,
        [data.ORD_ID]
      );
    } else if (data.SHIP_STATUS === "packed") {
      await executeSql(
        `UPDATE ORDERS
         SET ORD_STATUS = 'processing'
         WHERE ORDER_ID = ?
         AND ORD_STATUS IN ('pending', 'confirmed')`,
        [data.ORD_ID]
      );
    }

    return NextResponse.json(
      {
        SHIP_ID: res.insertId,
        SHIP_TRACKING: tracking,
        message: "Shipment created.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}