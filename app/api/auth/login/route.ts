import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { loginSchema } from "@/lib/validators";
import { UserRole } from "@/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = loginSchema.parse(body);

    const account = await queryOne<{
      CUSTOMER_ID: number;
      CUST_FNAME: string;
      CUST_LNAME: string;
      CUST_EMAIL: string;
      CUST_PASSWORD_HASH: string;
      CUST_ROLE: UserRole;
      CUST_IS_ACTIVE: number;
    }>(
      `SELECT CUSTOMER_ID, CUST_FNAME, CUST_LNAME, CUST_EMAIL, CUST_PASSWORD_HASH, CUST_ROLE, CUST_IS_ACTIVE
       FROM CUSTOMER WHERE CUST_EMAIL = ?`,
      [data.email]
    );

    if (!account) {
      throw new AppError("Invalid email or password.", 401);
    }
    if (!account.CUST_IS_ACTIVE) {
      throw new AppError("Your account has been deactivated. Contact support.", 403);
    }

    const valid = await verifyPassword(data.password, account.CUST_PASSWORD_HASH);
    if (!valid) {
      throw new AppError("Invalid email or password.", 401);
    }

    const user = {
      id: account.CUSTOMER_ID,
      email: account.CUST_EMAIL,
      fname: account.CUST_FNAME,
      lname: account.CUST_LNAME,
      role: account.CUST_ROLE,
    };
    await setSessionCookie(user);

    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
