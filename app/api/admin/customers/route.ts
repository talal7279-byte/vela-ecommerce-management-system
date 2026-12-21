import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { queryRows } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { Customer } from "@/types";

export async function GET() {
  try {
    await requireAdmin();
    const customers = await queryRows<Customer>(
      `SELECT c.CUSTOMER_ID, c.CUST_FNAME, c.CUST_LNAME, c.CUST_EMAIL, c.CUST_PHONE,
              c.CUST_JOIN_DATE, c.CUST_ROLE, c.CUST_IS_ACTIVE,
              COUNT(o.ORDER_ID) AS order_count,
              COALESCE(SUM(CASE WHEN o.ORD_STATUS <> 'cancelled' THEN o.ORD_TOTAL ELSE 0 END), 0) AS total_spent
       FROM CUSTOMER c
       LEFT JOIN ORDERS o ON o.CUSTOMER_ID = c.CUSTOMER_ID
       GROUP BY c.CUSTOMER_ID
       ORDER BY c.CUST_JOIN_DATE DESC`
    );
    return NextResponse.json({ customers });
  } catch (err) {
    return handleApiError(err);
  }
}
