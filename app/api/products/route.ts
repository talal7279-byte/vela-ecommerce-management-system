import { NextRequest, NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { productSchema } from "@/lib/validators";
import { listProducts } from "@/services/catalog.service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const session = await getSession();
    const isAdminReq = sp.get("includeAll") === "1" && session?.role === "admin";

    const sortParam = sp.get("sort") || "newest";
    const validSort = [
      "newest",
      "price_asc",
      "price_desc",
      "bestselling",
      "rating",
      "name",
    ].includes(sortParam)
      ? (sortParam as
          | "newest"
          | "price_asc"
          | "price_desc"
          | "bestselling"
          | "rating"
          | "name")
      : "newest";

    const result = await listProducts({
      search: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      minPrice: sp.get("minPrice")
        ? Number(sp.get("minPrice"))
        : undefined,
      maxPrice: sp.get("maxPrice")
        ? Number(sp.get("maxPrice"))
        : undefined,
      inStockOnly: sp.get("inStock") === "1",
      featuredOnly: sp.get("featured") === "1",
      status: sp.get("status") || undefined,
      includeAllStatuses: isAdminReq,
      sort: validSort,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 24,
      offset: sp.get("offset") ? Number(sp.get("offset")) : 0,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = productSchema.parse(await req.json());

    const res = await executeSql(
      `INSERT INTO PRODUCT (PROD_NAME, PROD_SKU, PROD_DESC, PROD_IMAGE_URL, PROD_PRICE, PROD_STATUS, PROD_FEATURED, CATEGORY_ID)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.PROD_NAME,
        data.PROD_SKU,
        data.PROD_DESC || null,
        data.PROD_IMAGE_URL || null,
        data.PROD_PRICE,
        data.PROD_STATUS,
        data.PROD_FEATURED ? 1 : 0,
        data.CAT_ID,
      ]
    );

    return NextResponse.json(
      { PRODUCT_ID: res.insertId, message: "Product created." },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}