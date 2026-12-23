import { NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { productSchema } from "@/lib/validators";
import {
  getProductById,
  getProductWarehouseStock,
  listProductReviews,
} from "@/services/catalog.service";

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

    const product = await getProductById(productId);
    if (!product) throw new AppError("Product not found.", 404);

    const session = await getSession();

    const [warehouses, reviews] = await Promise.all([
      getProductWarehouseStock(productId),
      listProductReviews(productId, session?.role === "admin"),
    ]);

    return NextResponse.json({ product, warehouses, reviews });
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
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError("Invalid product ID.", 400);
    }

    const data = productSchema.parse(await req.json());

    const res = await executeSql(
      `UPDATE PRODUCT
       SET PROD_NAME = ?, PROD_SKU = ?, PROD_DESC = ?, PROD_IMAGE_URL = ?,
           PROD_PRICE = ?, PROD_STATUS = ?, PROD_FEATURED = ?, CATEGORY_ID = ?
       WHERE PRODUCT_ID = ?`,
      [
        data.PROD_NAME,
        data.PROD_SKU,
        data.PROD_DESC || null,
        data.PROD_IMAGE_URL || null,
        data.PROD_PRICE,
        data.PROD_STATUS,
        data.PROD_FEATURED ? 1 : 0,
        data.CAT_ID,
        productId,
      ]
    );

    if (res.affectedRows === 0) {
      throw new AppError("Product not found.", 404);
    }

    return NextResponse.json({
      ok: true,
      message: "Product updated.",
    });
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
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError("Invalid product ID.", 400);
    }

    const res = await executeSql(
      `DELETE FROM PRODUCT WHERE PRODUCT_ID = ?`,
      [productId]
    );

    if (res.affectedRows === 0) {
      throw new AppError("Product not found.", 404);
    }

    return NextResponse.json({
      ok: true,
      message: "Product deleted.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}