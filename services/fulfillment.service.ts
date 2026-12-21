import { queryRows } from "@/lib/db";
import { Carrier, InventoryRecord, Payment, ProductSupplier, Shipment, Supplier, Warehouse } from "@/types";

export async function listWarehouses(): Promise<Warehouse[]> {
  return queryRows<Warehouse>(
    `SELECT w.*,
            COUNT(i.PRODUCT_ID) AS sku_count,
            COALESCE(SUM(i.INV_QTY), 0) AS total_units,
            COALESCE(SUM(CASE WHEN i.INV_QTY <= i.INV_REORDER_LVL THEN 1 ELSE 0 END), 0) AS low_stock_count
     FROM WAREHOUSE w
     LEFT JOIN INVENTORY i ON i.WAREHOUSE_ID = w.WAREHOUSE_ID
     GROUP BY w.WAREHOUSE_ID
     ORDER BY w.WH_NAME ASC`
  );
}

export async function listInventory(filters: {
  warehouseId?: number;
  lowStockOnly?: boolean;
  search?: string;
} = {}): Promise<InventoryRecord[]> {
  const conds: string[] = [];
  const params: unknown[] = [];

  if (filters.warehouseId) {
    conds.push("i.WAREHOUSE_ID = ?");
    params.push(filters.warehouseId);
  }
  if (filters.lowStockOnly) {
    conds.push("i.INV_QTY <= i.INV_REORDER_LVL");
  }
  if (filters.search?.trim()) {
    const like = `%${filters.search.trim()}%`;
    conds.push("(p.PROD_NAME LIKE ? OR p.PROD_SKU LIKE ? OR i.INV_BIN LIKE ?)");
    params.push(like, like, like);
  }

  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const rows = await queryRows<InventoryRecord>(
    `SELECT i.*, w.WH_NAME, w.WH_CITY, p.PROD_NAME, p.PROD_SKU, p.PROD_PRICE,
            (i.INV_QTY <= i.INV_REORDER_LVL) AS is_low_stock
     FROM INVENTORY i
     JOIN WAREHOUSE w ON w.WAREHOUSE_ID = i.WAREHOUSE_ID
     JOIN PRODUCT p ON p.PRODUCT_ID = i.PRODUCT_ID
     ${where}
     ORDER BY is_low_stock DESC, i.INV_QTY ASC, p.PROD_NAME ASC`,
    params
  );
  return rows.map((r) => ({ ...r, is_low_stock: Boolean(r.is_low_stock) }));
}

export async function listSuppliers(): Promise<Supplier[]> {
  return queryRows<Supplier>(
    `SELECT s.*, COUNT(ps.PRODUCT_ID) AS product_count
     FROM SUPPLIER s
     LEFT JOIN PRODUCT_SUPPLIER ps ON ps.SUPPLIER_ID = s.SUPPLIER_ID
     GROUP BY s.SUPPLIER_ID
     ORDER BY s.SUP_NAME ASC`
  );
}

export async function listProductSuppliers(): Promise<ProductSupplier[]> {
  return queryRows<ProductSupplier>(
    `SELECT ps.*, p.PROD_NAME, p.PROD_SKU, s.SUP_NAME, s.SUP_COUNTRY
     FROM PRODUCT_SUPPLIER ps
     JOIN PRODUCT p ON p.PRODUCT_ID = ps.PRODUCT_ID
     JOIN SUPPLIER s ON s.SUPPLIER_ID = ps.SUPPLIER_ID
     ORDER BY p.PROD_NAME ASC, ps.PS_PREFERRED DESC, ps.PS_COST ASC`
  );
}

export async function listCarriers(): Promise<Carrier[]> {
  return queryRows<Carrier>(`SELECT * FROM CARRIER ORDER BY CAR_RATE ASC`);
}

export async function listShipments(): Promise<Shipment[]> {
  return queryRows<Shipment>(
    `SELECT s.*, car.CAR_NAME, car.CAR_SERVICE, car.CAR_TRACK_URL,
            o.ORD_STATUS, c.CUST_FNAME, c.CUST_LNAME
     FROM SHIPMENT s
     JOIN CARRIER car ON car.CARRIER_ID = s.CARRIER_ID
     JOIN ORDERS o ON o.ORDER_ID = s.ORDER_ID
     JOIN CUSTOMER c ON c.CUSTOMER_ID = o.CUSTOMER_ID
     ORDER BY s.SHIP_DATE DESC`
  );
}

export async function listPayments(): Promise<Payment[]> {
  return queryRows<Payment>(
    `SELECT pay.*, o.ORD_STATUS, c.CUST_FNAME, c.CUST_LNAME, c.CUST_EMAIL
     FROM PAYMENT pay
     JOIN ORDERS o ON o.ORDER_ID = pay.ORDER_ID
     JOIN CUSTOMER c ON c.CUSTOMER_ID = o.CUSTOMER_ID
     ORDER BY pay.PAY_DATE DESC`
  );
}
