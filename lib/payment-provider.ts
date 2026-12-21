import crypto from "node:crypto";

export interface PaymentGatewayStatus {
  configured: boolean;
  provider: "stripe" | "none";
}

export function getOnlinePaymentGatewayStatus(): PaymentGatewayStatus {
  if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 0) {
    return { configured: true, provider: "stripe" };
  }
  return { configured: false, provider: "none" };
}

/**
 * Verifies a Stripe webhook HMAC signature using STRIPE_WEBHOOK_SECRET.
 * Never marks any online payment as paid without cryptographic verification.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k.trim(), (v || "").trim()];
    })
  );

  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const payload = `${timestamp}.${rawBody}`;
  const expected = crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(v1, "hex"));
  } catch {
    return false;
  }
}

/**
 * Creates a real Stripe PaymentIntent when STRIPE_SECRET_KEY is configured.
 * Returns null if credentials are not configured — caller must keep payment `pending`.
 */
export async function createStripePaymentIntent(params: {
  amountUsd: number;
  orderId: number;
  customerEmail: string;
}): Promise<{ id: string; clientSecret: string } | null> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) return null;

  const body = new URLSearchParams({
    amount: String(Math.round(params.amountUsd * 100)),
    currency: "usd",
    "metadata[order_id]": String(params.orderId),
    receipt_email: params.customerEmail,
  });

  const res = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Payment gateway error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { id: string; client_secret: string };
  return { id: data.id, clientSecret: data.client_secret };
}
