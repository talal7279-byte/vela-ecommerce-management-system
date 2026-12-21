import { NextResponse } from "next/server";
import { requireAuth, setSessionCookie } from "@/lib/auth";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { profileUpdateSchema } from "@/lib/validators";

export async function PUT(req: Request) {
  try {
    const session = await requireAuth();
    const data = profileUpdateSchema.parse(await req.json());

    await executeSql(
      `UPDATE CUSTOMER SET CUST_FNAME = ?, CUST_LNAME = ?, CUST_PHONE = ? WHERE CUSTOMER_ID = ?`,
      [data.fname, data.lname, data.phone || null, session.id]
    );

    const updated = {
      ...session,
      fname: data.fname,
      lname: data.lname,
    };
    await setSessionCookie(updated);

    return NextResponse.json({ user: { ...updated, phone: data.phone || null } });
  } catch (err) {
    return handleApiError(err);
  }
}
