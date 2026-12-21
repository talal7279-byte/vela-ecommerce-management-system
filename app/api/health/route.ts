import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getOnlinePaymentGatewayStatus } from "@/lib/payment-provider";

export async function GET() {
  try {
    const row = await queryOne<{ ok: number }>("SELECT 1 AS ok");
    return NextResponse.json({
      status: "ok",
      database: row?.ok === 1 ? "connected" : "unknown",
      paymentGateway: getOnlinePaymentGatewayStatus(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "disconnected",
        error: err instanceof Error ? err.message : "Database unreachable",
      },
      { status: 503 }
    );
  }
}
