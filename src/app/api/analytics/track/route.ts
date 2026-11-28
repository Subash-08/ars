import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth";
import { records } from "@/lib/mongo";
import { readJson, rateLimit } from "@/lib/request";

const input = z.object({
  consent: z.literal(true), path: z.string().max(500).startsWith("/").default("/"),
  referrer: z.string().max(500).nullable().optional(), userAgent: z.string().max(500).nullable().optional(),
  deviceType: z.string().max(30).nullable().optional(), utmSource: z.string().max(200).nullable().optional(),
  utmCampaign: z.string().max(200).nullable().optional(),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ success: false }, { status: 403 });
  if (rateLimit("analytics-global", 300, 60_000)) return NextResponse.json({ success: false }, { status: 429 });
  const parsed = input.safeParse(await readJson(req).catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false }, { status: 400 });
  try {
    const { consent, ...view } = parsed.data;
    await (await records("pageViews")).insertOne({ ...view, _id: randomUUID(), createdAt: new Date() });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 503 });
  }
}
