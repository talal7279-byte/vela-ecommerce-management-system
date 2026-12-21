import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { slugify } from "@/lib/format";
import { categorySchema } from "@/lib/validators";
import { listCategories } from "@/services/catalog.service";

export async function GET(req: NextRequest) {
  try {
    const activeOnly = req.nextUrl.searchParams.get("activeOnly") === "1";
    const categories = await listCategories(activeOnly);
    return NextResponse.json({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const raw = await req.json();
    const data = categorySchema.parse({
      ...raw,
      CAT_SLUG: raw.CAT_SLUG ? slugify(raw.CAT_SLUG) : slugify(raw.CAT_NAME || ""),
    });

    const res = await executeSql(
      `INSERT INTO CATEGORY (CAT_NAME, CAT_DESC, CAT_SLUG, CAT_ACTIVE) VALUES (?, ?, ?, ?)`,
      [data.CAT_NAME, data.CAT_DESC || null, data.CAT_SLUG, data.CAT_ACTIVE === false || data.CAT_ACTIVE === 0 ? 0 : 1]
    );

    return NextResponse.json({ CATEGORY_ID: res.insertId, message: "Category created." }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
