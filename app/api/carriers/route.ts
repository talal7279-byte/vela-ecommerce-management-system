import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { carrierSchema } from "@/lib/validators";
import { listCarriers } from "@/services/fulfillment.service";

export async function GET() {
  try {
    const carriers = await listCarriers();
    return NextResponse.json({ carriers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const data = carrierSchema.parse(await req.json());

    const res = await executeSql(
      `INSERT INTO CARRIER
       (CAR_NAME, CAR_SERVICE, CAR_PHONE, CAR_TRACK_URL, CAR_RATE)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.CAR_NAME,
        data.CAR_SERVICE,
        data.CAR_PHONE || null,
        data.CAR_TRACKING_URL || null,
        data.CAR_RATE,
      ]
    );

    return NextResponse.json(
      {
        CARRIER_ID: res.insertId,
        message: "Carrier created.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}