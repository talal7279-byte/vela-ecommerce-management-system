import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { supplierSchema } from "@/lib/validators";
import { listProductSuppliers, listSuppliers } from "@/services/fulfillment.service";

export async function GET() {
  try {
    await requireAdmin();
    const [suppliers, links] = await Promise.all([listSuppliers(), listProductSuppliers()]);
    return NextResponse.json({ suppliers, links });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = supplierSchema.parse(await req.json());
    const res = await executeSql(
      `INSERT INTO SUPPLIER (SUP_NAME, SUP_CONTACT, SUP_EMAIL, SUP_PHONE, SUP_COUNTRY)
       VALUES (?, ?, ?, ?, ?)`,
      [data.SUP_NAME, data.SUP_CONTACT || null, data.SUP_EMAIL || null, data.SUP_PHONE || null, data.SUP_COUNTRY || null]
    );
    return NextResponse.json({ SUPPLIER_ID: res.insertId, message: "Supplier created." }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
