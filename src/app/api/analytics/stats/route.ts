import { NextResponse } from "next/server";
import { records } from "@/lib/mongo";
import { adminAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  try {
    const [views, leads] = await Promise.all([records("pageViews"), records("leads")]);
    const [aggregated, leadsCount] = await Promise.all([
      views.aggregate<{ _id: string; count: number }>([
        { $group: { _id: { $cond: [{ $in: ["$utmSource", ["", null]] }, "Direct", { $ifNull: ["$utmSource", "Direct"] }] }, count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]).toArray(),
      leads.countDocuments(),
    ]);
    const totalVisits = aggregated.reduce((total, source) => total + source.count, 0);
    const sources = aggregated.map(({ _id: name, count }) => ({ name, count, pct: `${(count / totalVisits * 100).toFixed(1)}%` }));
    return NextResponse.json({ success: true, stats: { totalVisits, uniqueVisitors: null, leadsCount, conversionRate: null, dailyTrend: [], sources } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "Analytics are unavailable" }, { status: 503 });
  }
}
