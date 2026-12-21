import { NextResponse } from "next/server";
import { hashPassword, hashResetToken } from "@/lib/auth";
import { executeSql, queryOne, withTransaction } from "@/lib/db";
import { AppError, handleApiError } from "@/lib/errors";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const data = resetPasswordSchema.parse(await req.json());
    const tokenHash = hashResetToken(data.token);

    await withTransaction(async (conn) => {
      const tokenRow = await queryOne<{
        TOKEN_ID: number;
        CUSTOMER_ID: number;
        EXPIRES_AT: string;
        USED_AT: string | null;
      }>(
        `SELECT TOKEN_ID, CUSTOMER_ID, EXPIRES_AT, USED_AT
         FROM AUTH_TOKEN
         WHERE TOKEN_HASH = ? AND TOKEN_TYPE = 'password_reset' FOR UPDATE`,
        [tokenHash],
        conn
      );

      if (!tokenRow || tokenRow.USED_AT) {
        throw new AppError("This password reset link is invalid or already used.", 400);
      }
      if (new Date(tokenRow.EXPIRES_AT.replace(" ", "T")) < new Date()) {
        throw new AppError("This password reset link has expired.", 400);
      }

      const newHash = await hashPassword(data.password);
      await executeSql(
        `UPDATE CUSTOMER SET CUST_PASSWORD_HASH = ? WHERE CUSTOMER_ID = ?`,
        [newHash, tokenRow.CUSTOMER_ID],
        conn
      );
      await executeSql(
        `UPDATE AUTH_TOKEN SET USED_AT = NOW() WHERE TOKEN_ID = ?`,
        [tokenRow.TOKEN_ID],
        conn
      );
    });

    return NextResponse.json({ message: "Password updated successfully. You can now sign in." });
  } catch (err) {
    return handleApiError(err);
  }
}
