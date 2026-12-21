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
      [data.CARRIER_ID]
    );
    if (!carrier) throw new AppError("Carrier not found.", 404);

    const tracking = data.SHIP_TRACKING?.trim() || generateTrackingNumber(carrier.CAR_NAME);
    const est = data.SHIP_ESTIMATED ? data.SHIP_ESTIMATED : null;

    const res = await executeSql(
      `INSERT INTO SHIPMENT (SHIP_DATE, SHIP_TRACKING, SHIP_STATUS, SHIP_ESTIMATED, ORDER_ID, CARRIER_ID)
       VALUES (NOW(), ?, ?, ?, ?, ?)`,
      [tracking, data.SHIP_STATUS, est, data.ORDER_ID, data.CARRIER_ID]
    );

    if (["in_transit", "out_for_delivery"].includes(data.SHIP_STATUS)) {
      await executeSql(
        `UPDATE ORDERS SET ORD_STATUS = 'shipped' WHERE ORDER_ID = ? AND ORD_STATUS NOT IN ('delivered', 'cancelled')`,
        [data.ORDER_ID]
      );
    } else if (data.SHIP_STATUS === "packed") {
      await executeSql(
        `UPDATE ORDERS SET ORD_STATUS = 'processing' WHERE ORDER_ID = ? AND ORD_STATUS IN ('pending', 'confirmed')`,
        [data.ORDER_ID]
      );
    }

    return NextResponse.json(
      { SHIP_ID: res.insertId, SHIP_TRACKING: tracking, message: "Shipment created." },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
