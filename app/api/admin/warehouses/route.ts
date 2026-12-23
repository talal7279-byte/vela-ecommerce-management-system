
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { warehouseSchema } from "@/lib/validators";
import { listWarehouses } from "@/services/fulfillment.service";

export async function GET() {
  try {
    await requireAdmin();
    const warehouses = await listWarehouses();
    return NextResponse.json({ warehouses });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const data = warehouseSchema.parse(await req.json());

    const res = await executeSql(
      `INSERT INTO WAREHOUSE
        (WH_NAME, WH_CITY, WH_COUNTRY, WH_PHONE, WH_CAPACITY, WH_MANAGER)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.WH_NAME,
        data.WH_CITY,
        data.WH_COUNTRY,
        data.WH_PHONE || null,
        data.WH_CAPACITY,
        data.WH_MANAGER || null,
      ]
    );

    return NextResponse.json(
      { WAREHOUSE_ID: res.insertId, message: "Warehouse created." },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
