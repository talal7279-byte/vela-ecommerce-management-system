import { queryOne, queryRows } from "@/lib/db";
import { Category, Product, Review } from "@/types";

export interface ProductQueryOptions {
  search?: string;
  category?: string; // slug or numeric id
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "bestselling" | "rating" | "name";
  status?: string; // for admin override; storefront defaults to 'active'
  includeAllStatuses?: boolean;
  limit?: number;
  offset?: number;
}

export async function listCategories(activeOnly = false): Promise<Category[]> {
  const where = activeOnly ? "WHERE c.CAT_ACTIVE = 1" : "";
  return queryRows<Category>(
    `SELECT c.CATEGORY_ID, c.CAT_NAME, c.CAT_DESC, c.CAT_SLUG, c.CAT_ACTIVE,
            COUNT(p.PRODUCT_ID) AS product_count
     FROM CATEGORY c
     LEFT JOIN PRODUCT p ON p.CATEGORY_ID = c.CATEGORY_ID AND p.PROD_STATUS = 'active'
     ${where}
     GROUP BY c.CATEGORY_ID
     ORDER BY c.CAT_NAME ASC`
  );
}

export async function listProducts(opts: ProductQueryOptions = {}): Promise<{
  products: Product[];
  total: number;
}> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!opts.includeAllStatuses) {
    conditions.push("p.PROD_STATUS = ?");
    params.push(opts.status || "active");
    conditions.push("c.CAT_ACTIVE = 1");
  } else if (opts.status) {
    conditions.push("p.PROD_STATUS = ?");
    params.push(opts.status);
  }

  if (opts.search && opts.search.trim()) {
    const like = `%${opts.search.trim()}%`;
    conditions.push("(p.PROD_NAME LIKE ? OR p.PROD_SKU LIKE ? OR p.PROD_DESC LIKE ?)");
    params.push(like, like, like);
  }

  if (opts.category && opts.category.trim()) {
    if (/^\d+$/.test(opts.category)) {
      conditions.push("p.CATEGORY_ID = ?");
      params.push(Number(opts.category));
    } else {
      conditions.push("c.CAT_SLUG = ?");
      params.push(opts.category.trim());
    }
  }

  if (typeof opts.minPrice === "number" && Number.isFinite(opts.minPrice)) {
    conditions.push("p.PROD_PRICE >= ?");
    params.push(opts.minPrice);
  }
  if (typeof opts.maxPrice === "number" && Number.isFinite(opts.maxPrice)) {
    conditions.push("p.PROD_PRICE <= ?");
    params.push(opts.maxPrice);
  }
  if (opts.featuredOnly) {
    conditions.push("p.PROD_FEATURED = 1");
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const havingClause = opts.inStockOnly ? "HAVING stock_qty > 0" : "";

  const sortMap: Record<string, string> = {
    newest: "p.PROD_CREATED_AT DESC, p.PRODUCT_ID DESC",
    price_asc: "p.PROD_PRICE ASC",
    price_desc: "p.PROD_PRICE DESC",
    bestselling: "total_sold DESC, p.PRODUCT_ID DESC",
    rating: "avg_rating DESC, review_count DESC",
    name: "p.PROD_NAME ASC",
  };
  const orderBy = sortMap[opts.sort || "newest"] || sortMap.newest;

  const limit = Math.min(Math.max(Number(opts.limit || 24), 1), 100);
  const offset = Math.max(Number(opts.offset || 0), 0);

  const products = await queryRows<Product>(
    `SELECT
       p.PRODUCT_ID, p.PROD_NAME, p.PROD_SKU, p.PROD_DESC, p.PROD_IMAGE_URL,
       p.PROD_PRICE, p.PROD_STATUS, p.PROD_FEATURED, p.PROD_CREATED_AT, p.CATEGORY_ID,
       c.CAT_NAME, c.CAT_SLUG,
       COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty,
       COALESCE((SELECT ROUND(AVG(r.REV_RATING), 1) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS avg_rating,
       COALESCE((SELECT COUNT(*) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS review_count,
       COALESCE((SELECT SUM(oi.OI_QTY) FROM ORDER_ITEM oi JOIN ORDERS o ON o.ORDER_ID = oi.ORDER_ID WHERE oi.PRODUCT_ID = p.PRODUCT_ID AND o.ORD_STATUS <> 'cancelled'), 0) AS total_sold
     FROM PRODUCT p
     JOIN CATEGORY c ON c.CATEGORY_ID = p.CATEGORY_ID
     ${whereClause}
     ${havingClause}
     ORDER BY ${orderBy}
     LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  const countRows = await queryRows<{ total: number }>(
    `SELECT COUNT(*) AS total FROM (
       SELECT p.PRODUCT_ID,
         COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty
       FROM PRODUCT p
       JOIN CATEGORY c ON c.CATEGORY_ID = p.CATEGORY_ID
       ${whereClause}
       ${havingClause}
     ) t`,
    params
  );

  return { products, total: Number(countRows[0]?.total || 0) };
}

export async function getProductById(id: number): Promise<Product | null> {
  return queryOne<Product>(
    `SELECT
       p.PRODUCT_ID, p.PROD_NAME, p.PROD_SKU, p.PROD_DESC, p.PROD_IMAGE_URL,
       p.PROD_PRICE, p.PROD_STATUS, p.PROD_FEATURED, p.PROD_CREATED_AT, p.CATEGORY_ID,
       c.CAT_NAME, c.CAT_SLUG,
       COALESCE((SELECT SUM(i.INV_QTY) FROM INVENTORY i WHERE i.PRODUCT_ID = p.PRODUCT_ID), 0) AS stock_qty,
       COALESCE((SELECT ROUND(AVG(r.REV_RATING), 1) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS avg_rating,
       COALESCE((SELECT COUNT(*) FROM REVIEW r WHERE r.PRODUCT_ID = p.PRODUCT_ID AND r.REV_STATUS = 'approved'), 0) AS review_count,
       COALESCE((SELECT SUM(oi.OI_QTY) FROM ORDER_ITEM oi JOIN ORDERS o ON o.ORDER_ID = oi.ORDER_ID WHERE oi.PRODUCT_ID = p.PRODUCT_ID AND o.ORD_STATUS <> 'cancelled'), 0) AS total_sold
     FROM PRODUCT p
     JOIN CATEGORY c ON c.CATEGORY_ID = p.CATEGORY_ID
     WHERE p.PRODUCT_ID = ?`,
    [id]
  );
}

export async function getProductWarehouseStock(productId: number) {
  return queryRows<{
    WAREHOUSE_ID: number;
    WH_NAME: string;
    WH_CITY: string;
    INV_QTY: number;
    INV_BIN: string | null;
  }>(
    `SELECT w.WAREHOUSE_ID, w.WH_NAME, w.WH_CITY, i.INV_QTY, i.INV_BIN
     FROM INVENTORY i
     JOIN WAREHOUSE w ON w.WAREHOUSE_ID = i.WAREHOUSE_ID
     WHERE i.PRODUCT_ID = ?
     ORDER BY i.INV_QTY DESC`,
    [productId]
  );
}

export async function listProductReviews(
  productId: number,
  includePending = false
): Promise<Review[]> {
  const statusFilter = includePending ? "" : "AND r.REV_STATUS = 'approved'";
  return queryRows<Review>(
    `SELECT r.REVIEW_ID, r.REV_RATING, r.REV_TITLE, r.REV_BODY, r.REV_STATUS, r.REV_DATE,
            r.CUSTOMER_ID, r.PRODUCT_ID, c.CUST_FNAME, c.CUST_LNAME
     FROM REVIEW r
     JOIN CUSTOMER c ON c.CUSTOMER_ID = r.CUSTOMER_ID
     WHERE r.PRODUCT_ID = ? ${statusFilter}
     ORDER BY r.REV_DATE DESC`,
    [productId]
  );
}
