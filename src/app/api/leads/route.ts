import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAccess, sameOrigin } from "@/lib/auth";
import { records } from "@/lib/mongo";
import { rateLimit, readJson, unavailable } from "@/lib/request";
import { validateLead } from "@/lib/lead-validation";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const intake = z.object({ consent: z.literal(true), website: z.literal("").optional() }).passthrough();

export async function GET(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  try {
    const leads = await (await records("leads")).find().sort({ createdAt: -1, _id: -1 }).toArray();
    return NextResponse.json({ success: true, leads: leads.map(({ _id, dedupeKey, ...lead }) => ({ id: _id, ...lead })) }, { headers: noStore });
  } catch {
    return unavailable();
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ success: false, error: "Invalid request origin" }, { status: 403 });
  if (rateLimit("leads-global", 60, 60_000)) return NextResponse.json({ success: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  let data;
  try {
    const raw = await readJson(req);
    const input = intake.safeParse(raw);
    if (!input.success) throw new Error(raw.consent !== true ? "Please agree to contact about your request." : "Invalid request.");
    data = validateLead(input.data);
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
  try {
    const leads = await records("leads");
    const now = new Date();
    const entry = { ...data, useCase: data.useCase || "Personal", cityArea: data.cityArea || "Salem", source: data.source || "Website Direct" };
    const dedupeKey = createHash("sha256").update(JSON.stringify(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b)))).digest("hex");
    const recent = await leads.findOne({ dedupeKey, createdAt: { $gte: new Date(now.getTime() - 60_000) } });
    if (recent) return NextResponse.json({ success: true, reference: recent._id }, { headers: noStore });
    const reference = randomUUID();
    await leads.insertOne({
      _id: reference, ...entry, dedupeKey, status: "NEW", consentAt: now,
      notes: `Contact permission recorded ${now.toISOString()}`, createdAt: now, updatedAt: now,
    });
    return NextResponse.json({ success: true, reference }, { status: 201, headers: noStore });
  } catch {
    return unavailable();
  }
}
