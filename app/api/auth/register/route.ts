import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { registerSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await queryOne<{ CUSTOMER_ID: number }>(
      `SELECT CUSTOMER_ID FROM CUSTOMER WHERE CUST_EMAIL = ?`,
      [data.email]
    );
    if (existing) {
      throw new AppError("An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(data.password);
    const res = await executeSql(
      `INSERT INTO CUSTOMER (CUST_FNAME, CUST_LNAME, CUST_EMAIL, CUST_PHONE, CUST_PASSWORD_HASH, CUST_ROLE, CUST_IS_ACTIVE)
       VALUES (?, ?, ?, ?, ?, 'customer', 1)`,
      [data.fname, data.lname, data.email, data.phone || null, passwordHash]
    );

    const user = {
      id: res.insertId,
      email: data.email,
      fname: data.fname,
      lname: data.lname,
      role: "customer" as const,
    };
    await setSessionCookie(user);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
