import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { records } from "@/lib/mongo";

export const dynamic = "force-dynamic";

const listOffers = unstable_cache(async () => {
  const offers = await (await records("offers")).find({ isActive: true }).sort({ order: 1, _id: 1 }).toArray();
  return offers.map(({ _id, title, badge, discount, validTill, description, terms }) =>
    ({ id: _id, title, badge, discount, validTill, description, terms }));
}, ["published-offers"], { tags: ["offers"], revalidate: 300 });

export async function GET() {
  try {
    const offers = (await listOffers()).filter(({ validTill }) => {
      const match = validTill.match(/(?:valid till|valid until)\s+(.+)/i);
      if (!match) return true;
      const date = new Date(match[1]);
      if (Number.isNaN(date.getTime())) return true;
      return new Date(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}T23:59:59+05:30`).getTime() >= Date.now();
    });
    return NextResponse.json({ success: true, offers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "Offers are temporarily unavailable.", offers: [] }, { status: 503 });
  }
}
