import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { Customer } from "@/types";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ user: null });
    }
    const customer = await queryOne<Customer>(
      `SELECT CUSTOMER_ID, CUST_FNAME, CUST_LNAME, CUST_EMAIL, CUST_PHONE, CUST_JOIN_DATE, CUST_ROLE, CUST_IS_ACTIVE
       FROM CUSTOMER WHERE CUSTOMER_ID = ?`,
      [session.id]
    );
    if (!customer || !customer.CUST_IS_ACTIVE) {
      return NextResponse.json({ user: null });
    }
    return NextResponse.json({
      user: {
        id: customer.CUSTOMER_ID,
        email: customer.CUST_EMAIL,
        fname: customer.CUST_FNAME,
        lname: customer.CUST_LNAME,
        phone: customer.CUST_PHONE,
        role: customer.CUST_ROLE,
        joinDate: customer.CUST_JOIN_DATE,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
