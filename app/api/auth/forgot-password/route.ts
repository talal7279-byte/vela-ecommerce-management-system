import { NextResponse } from "next/server";
import { generateResetToken } from "@/lib/auth";
import { executeSql, queryOne } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { forgotPasswordSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const data = forgotPasswordSchema.parse(await req.json());
    const customer = await queryOne<{ CUSTOMER_ID: number }>(
      `SELECT CUSTOMER_ID FROM CUSTOMER WHERE CUST_EMAIL = ?`,
      [data.email]
    );

    // Always return generic message to avoid user enumeration
    let previewResetUrl: string | undefined;
    if (customer) {
      const { raw, hash } = generateResetToken();
      await executeSql(
        `INSERT INTO AUTH_TOKEN (CUSTOMER_ID, TOKEN_HASH, TOKEN_TYPE, EXPIRES_AT)
         VALUES (?, ?, 'password_reset', DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
        [customer.CUSTOMER_ID, hash]
      );
      // In non-production / without SMTP configured, return link so demo users can test the complete flow
      if (process.env.NODE_ENV !== "production") {
        previewResetUrl = `/reset-password?token=${raw}`;
      }
    }

    return NextResponse.json({
      message: "If an account exists with that email, a password reset link has been generated.",
      ...(previewResetUrl ? { previewResetUrl } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
