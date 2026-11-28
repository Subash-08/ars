import { NextResponse } from "next/server";
import { getCurrentOffers } from "@/lib/offers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ success: true, offers: await getCurrentOffers() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "Offers are temporarily unavailable.", offers: [] }, { status: 503 });
  }
}
