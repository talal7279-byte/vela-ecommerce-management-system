import { queryOne, queryRows } from "@/lib/db";
import { DashboardStats, InventoryRecord, Order } from "@/types";

export async function getDashboardStats(): Promise<DashboardStats> {
  const [kpi] = await queryRows<{
    total_sales: number;
    total_orders: number;
    pending_orders: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN ORD_STATUS <> 'cancelled' THEN ORD_TOTAL ELSE 0 END), 0) AS total_sales,
       COUNT(*) AS total_orders,
       COALESCE(SUM(CASE WHEN ORD_STATUS = 'pending' THEN 1 ELSE 0 END), 0) AS pending_orders
     FROM ORDERS`
  );

  const custRow = await queryOne<{ total_customers: number }>(
    `SELECT COUNT(*) AS total_customers FROM CUSTOMER WHERE CUST_ROLE = 'customer'`
  );
  const prodRow = await queryOne<{ total_products: number }>(
    `SELECT COUNT(*) AS total_products FROM PRODUCT`
  );
  const lowRow = await queryOne<{ low_stock_count: number }>(
    `SELECT COUNT(*) AS low_stock_count FROM INVENTORY WHERE INV_QTY <= INV_REORDER_LVL`
  );

  const recent_orders = await queryRows<Order>(
    `SELECT o.ORDER_ID, o.ORD_DATE, o.ORD_STATUS, o.ORD_TOTAL, o.CUSTOMER_ID, o.ADDRESS_ID,
            o.ORD_DISCOUNT, o.ORD_SHIPPING, o.ORD_NOTES, o.ORD_COUPON,
            c.CUST_FNAME, c.CUST_LNAME, c.CUST_EMAIL,
            p.PAY_METHOD, p.PAY_STATUS, p.PAY_REF
     FROM ORDERS o
     JOIN CUSTOMER c ON c.CUSTOMER_ID = o.CUSTOMER_ID
     LEFT JOIN PAYMENT p ON p.ORDER_ID = o.ORDER_ID
     ORDER BY o.ORD_DATE DESC
     LIMIT 8`
  );

  const low_stock_items = await queryRows<InventoryRecord>(
    `SELECT i.*, w.WH_NAME, w.WH_CITY, p.PROD_NAME, p.PROD_SKU, p.PROD_PRICE
     FROM INVENTORY i
     JOIN WAREHOUSE w ON w.WAREHOUSE_ID = i.WAREHOUSE_ID
     JOIN PRODUCT p ON p.PRODUCT_ID = i.PRODUCT_ID
     WHERE i.INV_QTY <= i.INV_REORDER_LVL
     ORDER BY i.INV_QTY ASC
     LIMIT 8`
  );

  const sales_by_month = await queryRows<{ month: string; revenue: number; orders: number }>(
    `SELECT DATE_FORMAT(ORD_DATE, '%b %Y') AS month,
            ROUND(SUM(CASE WHEN ORD_STATUS <> 'cancelled' THEN ORD_TOTAL ELSE 0 END), 2) AS revenue,
            COUNT(*) AS orders
     FROM ORDERS
     GROUP BY YEAR(ORD_DATE), MONTH(ORD_DATE), DATE_FORMAT(ORD_DATE, '%b %Y')
     ORDER BY YEAR(ORD_DATE) ASC, MONTH(ORD_DATE) ASC
     LIMIT 12`
  );

  const orders_by_status = await queryRows<{ status: string; count: number }>(
    `SELECT ORD_STATUS AS status, COUNT(*) AS count
     FROM ORDERS
     GROUP BY ORD_STATUS
     ORDER BY count DESC`
  );

  const top_products = await queryRows<{
    PRODUCT_ID: number;
    PROD_NAME: string;
    units_sold: number;
    revenue: number;
  }>(
    `SELECT p.PRODUCT_ID, p.PROD_NAME,
            COALESCE(SUM(oi.OI_QTY), 0) AS units_sold,
            ROUND(COALESCE(SUM(oi.OI_LINE_TOTAL), 0), 2) AS revenue
     FROM ORDER_ITEM oi
     JOIN ORDERS o ON o.ORDER_ID = oi.ORDER_ID AND o.ORD_STATUS <> 'cancelled'
     JOIN PRODUCT p ON p.PRODUCT_ID = oi.PRODUCT_ID
     GROUP BY p.PRODUCT_ID, p.PROD_NAME
     ORDER BY revenue DESC
     LIMIT 5`
  );

  return {
    total_sales: Number(kpi?.total_sales || 0),
    total_orders: Number(kpi?.total_orders || 0),
    total_customers: Number(custRow?.total_customers || 0),
    total_products: Number(prodRow?.total_products || 0),
    low_stock_count: Number(lowRow?.low_stock_count || 0),
    pending_orders: Number(kpi?.pending_orders || 0),
    recent_orders,
    low_stock_items,
    sales_by_month,
    orders_by_status,
    top_products,
  };
}
