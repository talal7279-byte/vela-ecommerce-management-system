import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { reviewCreateSchema } from "@/lib/validators";
import { listProductReviews } from "@/services/catalog.service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError("Invalid product ID.", 400);
    }

    const reviews = await listProductReviews(productId);

    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError("Invalid product ID.", 400);
    }

    const product = await queryOne<{ PRODUCT_ID: number }>(
      `SELECT PRODUCT_ID FROM PRODUCT WHERE PRODUCT_ID = ?`,
      [productId]
    );

    if (!product) {
      throw new AppError("Product not found.", 404);
    }

    const data = reviewCreateSchema.parse(await req.json());

    const res = await executeSql(
      `INSERT INTO REVIEW
       (REV_RATING, REV_TITLE, REV_BODY, REV_STATUS, CUSTOMER_ID, PRODUCT_ID)
       VALUES (?, ?, ?, 'approved', ?, ?)`,
      [
        data.rating,
        data.title,
        data.body || null,
        session.id,
        productId,
      ]
    );

    return NextResponse.json(
      {
        REVIEW_ID: res.insertId,
        message: "Thank you for sharing your review!",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}