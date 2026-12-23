import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql, queryRows } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { addressSchema } from "@/lib/validators";
import { Address } from "@/types";

export async function GET() {
  try {
    const session = await requireAuth();
    const addresses = await queryRows<Address>(
      `SELECT * FROM ADDRESS WHERE CUSTOMER_ID = ? ORDER BY ADDRESS_ID DESC`,
      [session.id]
    );
    return NextResponse.json({ addresses });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const data = addressSchema.parse(await req.json());
    const res = await executeSql(
      `INSERT INTO ADDRESS (ADDR_LINE1, ADDR_CITY, ADDR_STATE, ADDR_POSTAL, ADDR_TYPE, CUSTOMER_ID)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.ADDR_LINE1, data.ADDR_CITY, data.ADDR_STATE, data.ADDR_POSTAL, data.ADDR_TYPE, session.id]
    );
    return NextResponse.json({ ADDRESS_ID: res.insertId, message: "Address saved." }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
