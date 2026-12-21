import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { productSupplierSchema } from "@/lib/validators";
import { listProductSuppliers } from "@/services/fulfillment.service";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ links: await listProductSuppliers() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = productSupplierSchema.parse(await req.json());
    const preferred = data.PS_PREFERRED ? 1 : 0;

    if (preferred === 1) {
      await executeSql(`UPDATE PRODUCT_SUPPLIER SET PS_PREFERRED = 0 WHERE PRODUCT_ID = ?`, [
        data.PRODUCT_ID,
      ]);
    }

    await executeSql(
      `INSERT INTO PRODUCT_SUPPLIER (PRODUCT_ID, SUPPLIER_ID, PS_COST, PS_LEAD_DAYS, PS_MIN_ORDER, PS_PREFERRED)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         PS_COST = VALUES(PS_COST),
         PS_LEAD_DAYS = VALUES(PS_LEAD_DAYS),
         PS_MIN_ORDER = VALUES(PS_MIN_ORDER),
         PS_PREFERRED = VALUES(PS_PREFERRED)`,
      [data.PRODUCT_ID, data.SUPPLIER_ID, data.PS_COST, data.PS_LEAD_DAYS, data.PS_MIN_ORDER, preferred]
    );
    return NextResponse.json({ ok: true, message: "Supplier link saved." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const productId = Number(req.nextUrl.searchParams.get("productId"));
    const supplierId = Number(req.nextUrl.searchParams.get("supplierId"));
    await executeSql(`DELETE FROM PRODUCT_SUPPLIER WHERE PRODUCT_ID = ? AND SUPPLIER_ID = ?`, [
      productId,
      supplierId,
    ]);
    return NextResponse.json({ ok: true, message: "Supplier link removed." });
  } catch (err) {
    return handleApiError(err);
  }
}
