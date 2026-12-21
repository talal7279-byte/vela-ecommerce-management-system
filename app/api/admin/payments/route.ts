import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { listPayments } from "@/services/fulfillment.service";

export async function GET() {
  try {
    await requireAdmin();
    const payments = await listPayments();
    return NextResponse.json({ payments });
  } catch (err) {
    return handleApiError(err);
  }
}
