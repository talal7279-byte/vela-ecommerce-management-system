
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { inventoryUpsertSchema } from "@/lib/validators";
import { listInventory } from "@/services/fulfillment.service";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const sp = req.nextUrl.searchParams;

    const inventory = await listInventory({
      warehouseId: sp.get("warehouseId")
        ? Number(sp.get("warehouseId"))
        : undefined,
      lowStockOnly: sp.get("lowStock") === "1",
      search: sp.get("q") || undefined,
    });

    return NextResponse.json({ inventory });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const data = inventoryUpsertSchema.parse(await req.json());

    await executeSql(
      `INSERT INTO INVENTORY
       (WAREHOUSE_ID, PRODUCT_ID, INV_QTY, INV_REORDER_LVL, INV_BIN, INV_LAST_COUNT)
       VALUES (?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         INV_QTY = VALUES(INV_QTY),
         INV_REORDER_LVL = VALUES(INV_REORDER_LVL),
         INV_BIN = VALUES(INV_BIN),
         INV_LAST_COUNT = NOW()`,
      [
        data.WH_ID,
        data.PROD_ID,
        data.INV_QTY,
        data.INV_REORDER_LEVEL,
        data.INV_BIN || null,
      ]
    );

    return NextResponse.json({
      ok: true,
      message: "Inventory record saved and count timestamp updated.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
