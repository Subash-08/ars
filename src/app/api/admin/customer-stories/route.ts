import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAccess } from "@/lib/auth";
import { recordId, storyInput } from "@/lib/admin-schemas";
import { refreshContent } from "@/lib/content-admin";
import { listStories } from "@/lib/customer-stories";
import { discardUpload, InvalidImage, maxImageBytes, uploadImage } from "@/lib/media";
import { mongoClient, records } from "@/lib/mongo";
import type { Media } from "@/lib/records";
import { rateLimit, readJson } from "@/lib/request";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const failure = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });
const success = () => {
  refreshContent("customerStories");
  return NextResponse.json({ success: true });
};

export async function GET(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  try {
    return NextResponse.json({ success: true, stories: await listStories(true) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return failure("Customer stories storage is unavailable.", 503);
  }
}

export async function POST(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (rateLimit(`story-upload:${access.user.id}`, 20, 60_000)) return failure("Too many uploads.", 429);
  const size = Number(req.headers.get("content-length"));
  if (!size || size > maxImageBytes + 32_768) return failure("Choose a photo under 3 MB.", 413);

  const form = await req.formData().catch(() => null);
  if (!form) return failure("Invalid form.", 400);
  const active = z.enum(["true", "false"]).safeParse(form.get("isActive"));
  const parsed = storyInput.safeParse({
    customerName: form.get("customerName"), location: form.get("location"),
    testimonial: form.get("testimonial"), kind: form.get("kind"),
    isActive: active.success ? active.data === "true" : undefined,
  });
  const id = recordId.optional().safeParse(form.get("id") || undefined);
  if (!parsed.success || !id.success) return failure("Check the name, location, quote and section.", 400);
  const file = form.get("image");
  let media: Media | undefined;
  let stored = false;
  try {
    const stories = await records("customerStories");
    const existing = id.data ? await stories.findOne({ _id: id.data }) : null;
    if (id.data && !existing) return failure("Story not found.", 404);
    if (file && typeof file !== "string" && file.size) media = await uploadImage(file, "stories");
    if (!existing && !media) return failure("Choose a photo for the new story.", 400);

    const now = new Date();
    const audit = { updatedAt: now, updatedBy: access.user.id };
    const fields = { ...parsed.data, ...audit, ...(media ? { media } : {}) };
    if (!existing || existing.kind !== fields.kind) {
      const last = await stories.find({ kind: fields.kind }).sort({ order: -1, _id: -1 }).limit(1).next();
      const order = (last?.order ?? -1) + 1;
      if (existing) {
        if (!(await stories.updateOne({ _id: existing._id }, { $set: { ...fields, order } })).matchedCount) return failure("Story not found.", 404);
      } else await stories.insertOne({ _id: randomUUID(), ...fields, order, isDemo: false, createdAt: now });
    } else if (!(await stories.updateOne({ _id: existing._id }, { $set: fields })).matchedCount) {
      return failure("Story not found.", 404);
    }
    stored = true;
    return success();
  } catch (error) {
    if (error instanceof InvalidImage) return failure(error.message, 400);
    return failure("The story could not be saved.", 503);
  } finally {
    if (media && !stored) await discardUpload(media);
  }
}

const patchInput = z.union([
  z.object({ id: recordId, isActive: z.boolean() }).strict(),
  z.object({ id: recordId, move: z.union([z.literal(-1), z.literal(1)]) }).strict(),
]);

export async function PATCH(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (rateLimit(`stories:${access.user.id}`, 80, 60_000)) return failure("Too many changes.", 429);
  const input = patchInput.safeParse(await readJson(req).catch(() => null));
  if (!input.success) return failure("Invalid story update.", 400);
  const data = input.data;
  try {
    const stories = await records("customerStories");
    const audit = { updatedAt: new Date(), updatedBy: access.user.id };
    if ("isActive" in data) {
      const changed = await stories.updateOne({ _id: data.id }, { $set: { isActive: data.isActive, ...audit } });
      if (!changed.matchedCount) return failure("Story not found.", 404);
    } else {
      const client = await mongoClient();
      const found = await client.withSession(session => session.withTransaction(async () => {
        const story = await stories.findOne({ _id: data.id }, { session });
        if (!story) return false;
        const ordered = await stories.find({ kind: story.kind }, { session }).sort({ order: 1, _id: 1 }).toArray();
        const index = ordered.findIndex(item => item._id === data.id);
        const destination = index + data.move;
        if (destination < 0 || destination >= ordered.length) return true;
        [ordered[index], ordered[destination]] = [ordered[destination], ordered[index]];
        const updates = ordered.flatMap((item, order) => item.order === order ? [] : [
          { updateOne: { filter: { _id: item._id }, update: { $set: { order, ...audit } } } },
        ]);
        if (updates.length) await stories.bulkWrite(updates, { session });
        return true;
      }));
      if (!found) return failure("Story not found.", 404);
    }
    return success();
  } catch {
    return failure("The story could not be updated.", 503);
  }
}

export async function DELETE(req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (rateLimit(`stories:${access.user.id}`, 80, 60_000)) return failure("Too many changes.", 429);
  const id = recordId.safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return failure("Select a story.", 400);
  try {
    const story = await (await records("customerStories")).findOneAndDelete({ _id: id.data });
    if (!story) return failure("Story not found.", 404);
    const result = success();
    if (story.media) await discardUpload(story.media);
    return result;
  } catch {
    return failure("The story could not be deleted.", 503);
  }
}
