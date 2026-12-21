import { NextResponse } from "next/server";
import { executeSql } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { verifyStripeWebhookSignature } from "@/lib/payment-provider";

/**
 * Stripe Webhook Receiver.
 * Strictly validates HMAC signature with STRIPE_WEBHOOK_SECRET before
 * ever transitioning PAYMENT.PAY_STATUS to 'paid'.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!verifyStripeWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid or unconfigured webhook signature. Payment not marked paid." },
        { status: 400 }
      );
    }

    const event = JSON.parse(rawBody) as {
      type: string;
      data?: { object?: { id?: string; metadata?: { order_id?: string } } };
    };

    const orderId = Number(event.data?.object?.metadata?.order_id || 0);
    const paymentRef = event.data?.object?.id || "";

    if (orderId > 0 && event.type === "payment_intent.succeeded") {
      await executeSql(
        `UPDATE PAYMENT SET PAY_STATUS = 'paid', PAY_REF = ?, PAY_DATE = NOW() WHERE ORDER_ID = ?`,
        [paymentRef, orderId]
      );
      await executeSql(
        `UPDATE ORDERS SET ORD_STATUS = IF(ORD_STATUS = 'pending', 'confirmed', ORD_STATUS) WHERE ORDER_ID = ?`,
        [orderId]
      );
    } else if (orderId > 0 && event.type === "payment_intent.payment_failed") {
      await executeSql(
        `UPDATE PAYMENT SET PAY_STATUS = 'failed', PAY_REF = ?, PAY_DATE = NOW() WHERE ORDER_ID = ?`,
        [paymentRef, orderId]
      );
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return handleApiError(err);
  }
}
