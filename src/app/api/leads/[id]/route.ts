import { NextResponse } from "next/server";
import { z } from "zod";
import { recordId } from "@/lib/admin-schemas";
import { adminAccess } from "@/lib/auth";
import { records } from "@/lib/mongo";
import { rateLimit, readJson, unavailable } from "@/lib/request";

const patchInput = z.object({
  status: z.enum(["NEW", "CONTACTED", "TEST_DRIVE_SCHEDULED", "CONVERTED", "LOST"]).optional(),
  notes: z.string().max(4000).optional(),
  assignedBranch: z.enum(["Seelanaickenpatti", "Madathur"]).optional(),
}).strict().refine(data => Object.keys(data).length > 0);
const failure = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (rateLimit(`lead-change:${access.user.id}`, 80, 60_000)) return failure("Too many changes.", 429);
  const id = recordId.safeParse((await params).id);
  const body = patchInput.safeParse(await readJson(req).catch(() => null));
  if (!id.success || !body.success) return failure("Check the lead status, branch and notes.", 400);
  try {
    const lead = await (await records("leads")).findOneAndUpdate({ _id: id.data }, {
      $set: { ...body.data, updatedAt: new Date(), updatedBy: access.user.id },
    }, { returnDocument: "after" });
    if (!lead) return failure("Lead not found.", 404);
    const { _id, dedupeKey, ...fields } = lead;
    return NextResponse.json({ success: true, lead: { ...fields, id: _id } });
  } catch {
    return unavailable();
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (rateLimit(`lead-change:${access.user.id}`, 80, 60_000)) return failure("Too many changes.", 429);
  const id = recordId.safeParse((await params).id);
  if (!id.success) return failure("Select a lead.", 400);
  try {
    return (await (await records("leads")).deleteOne({ _id: id.data })).deletedCount
      ? NextResponse.json({ success: true }) : failure("Lead not found.", 404);
  } catch {
    return unavailable();
  }
}
