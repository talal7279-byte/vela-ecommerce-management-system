import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { executeSql, queryOne, queryRows } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { customerAdminUpdateSchema } from "@/lib/validators";
import { Customer, Order } from "@/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const customer = await queryOne<Customer>(
      `SELECT CUSTOMER_ID, CUST_FNAME, CUST_LNAME, CUST_EMAIL, CUST_PHONE, CUST_JOIN_DATE, CUST_ROLE, CUST_IS_ACTIVE
       FROM CUSTOMER WHERE CUSTOMER_ID = ?`,
      [Number(id)]
    );
    if (!customer) throw new AppError("Customer not found.", 404);
    const orders = await queryRows<Order>(
      `SELECT o.*, pay.PAY_METHOD, pay.PAY_STATUS
       FROM ORDERS o
       LEFT JOIN PAYMENT pay ON pay.ORDER_ID = o.ORDER_ID
       WHERE o.CUSTOMER_ID = ?
       ORDER BY o.ORD_DATE DESC`,
      [Number(id)]
    );
    return NextResponse.json({ customer, orders });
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
    const data = customerAdminUpdateSchema.parse(await req.json());
    const res = await executeSql(
      `UPDATE CUSTOMER
       SET CUST_FNAME = ?, CUST_LNAME = ?, CUST_PHONE = ?, CUST_ROLE = ?, CUST_IS_ACTIVE = ?
       WHERE CUSTOMER_ID = ?`,
      [
        data.CUST_FNAME,
        data.CUST_LNAME,
        data.CUST_PHONE || null,
        data.CUST_ROLE,
        data.CUST_IS_ACTIVE === false || data.CUST_IS_ACTIVE === 0 ? 0 : 1,
        Number(id),
      ]
    );
    if (res.affectedRows === 0) throw new AppError("Customer not found.", 404);
    return NextResponse.json({ ok: true, message: "Customer updated." });
  } catch (err) {
    return handleApiError(err);
  }
}
