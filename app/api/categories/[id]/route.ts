import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { slugify } from "@/lib/format";
import { categorySchema } from "@/lib/validators";
import { Category } from "@/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cat = await queryOne<Category>(`SELECT * FROM CATEGORY WHERE CATEGORY_ID = ?`, [Number(id)]);
    if (!cat) throw new AppError("Category not found.", 404);
    return NextResponse.json({ category: cat });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const raw = await req.json();
    const data = categorySchema.parse({
      ...raw,
      CAT_SLUG: raw.CAT_SLUG ? slugify(raw.CAT_SLUG) : slugify(raw.CAT_NAME || ""),
    });

    const res = await executeSql(
      `UPDATE CATEGORY SET CAT_NAME = ?, CAT_DESC = ?, CAT_SLUG = ?, CAT_ACTIVE = ? WHERE CATEGORY_ID = ?`,
      [
        data.CAT_NAME,
        data.CAT_DESC || null,
        data.CAT_SLUG,
        data.CAT_ACTIVE === false || data.CAT_ACTIVE === 0 ? 0 : 1,
        Number(id),
      ]
    );
    if (res.affectedRows === 0) throw new AppError("Category not found.", 404);
    return NextResponse.json({ ok: true, message: "Category updated." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const res = await executeSql(`DELETE FROM CATEGORY WHERE CATEGORY_ID = ?`, [Number(id)]);
    if (res.affectedRows === 0) throw new AppError("Category not found.", 404);
    return NextResponse.json({ ok: true, message: "Category deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
