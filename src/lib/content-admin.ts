import "server-only";
import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { MongoServerError, type Collection, type Document } from "mongodb";
import { z } from "zod";
import { adminAccess } from "./auth";
import { bannerInput, categoryInput, offerInput, productInput, recordId } from "./admin-schemas";
import { discardUpload, InvalidImage, maxImageBytes, uploadImage } from "./media";
import { mongoDb } from "./mongo";
import { readJson, rateLimit } from "./request";
import type { Media } from "./records";

const settings = {
  products: { schema: productInput, singular: "product", upload: "products" },
  offers: { schema: offerInput, singular: "offer", upload: null },
  banners: { schema: bannerInput, singular: "banner", upload: "banners" },
  categories: { schema: categoryInput, singular: "category", upload: null },
} as const;

type ContentRecord = Document & { _id: string; media?: Media; image?: string };
type Kind = keyof typeof settings;

function json(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
function failure(error: string, status: number) { return json({ success: false, error }, status); }

export function refreshContent(kind: string) {
  revalidateTag(kind, { expire: 0 });
  if (kind === "customerStories" || kind === "banners") revalidatePath("/");
  if (kind === "products") {
    revalidatePath("/");
    revalidatePath("/e-luna");
    revalidatePath("/e-luna/[slug]", "page");
    revalidatePath("/book-test-ride");
    revalidatePath("/sitemap.xml");
  }
  if (kind === "offers") revalidatePath("/finance-offers");
}

function adminRecord({ _id, media, ...data }: ContentRecord) {
  return { ...data, id: _id, ...(media ? { image: media.url } : {}) };
}

export async function manageContent(kind: Kind, req: Request) {
  const access = await adminAccess(req);
  if (access.denied) return access.denied;
  if (req.method !== "GET" && rateLimit(`content:${access.user.id}`, 80, 60_000)) {
    return failure("Too many changes. Please wait a minute.", 429);
  }
  const { schema, singular, upload } = settings[kind];
  let uploaded: Media | undefined;
  let stored = false;
  try {
    const collection: Collection<ContentRecord> = (await mongoDb()).collection(kind);
    if (req.method === "GET") {
      const items = await collection.find().sort({ order: 1, _id: 1 }).toArray();
      return json({ success: true, [kind]: items.map(adminRecord) });
    }
    if (req.method === "DELETE") {
      const id = recordId.safeParse(new URL(req.url).searchParams.get("id"));
      if (!id.success) return failure("Select a record.", 400);
      const removed = await collection.findOneAndDelete({ _id: id.data });
      if (!removed) return failure("Record not found.", 404);
      refreshContent(kind);
      if (removed.media) await discardUpload(removed.media);
      return json({ success: true });
    }
    let body: unknown;
    let file: FormDataEntryValue | null = null;
    try {
      if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
        const size = Number(req.headers.get("content-length"));
        if (!upload || !size || size > maxImageBytes + 32_768) return failure("Choose a photo under 3 MB.", 413);
        const form = await req.formData();
        const value = form.get("data");
        body = typeof value === "string" ? JSON.parse(value) : null;
        file = form.get("image");
      } else body = await readJson(req);
    } catch {
      return failure("Invalid request.", 400);
    }

    const updating = req.method === "PUT";
    const requestId = z.object({ id: recordId }).safeParse(body);
    if (updating && !requestId.success) return failure("Select a record.", 400);
    const parsed = (updating ? schema.partial() : schema).safeParse(body);
    if (!parsed.success) return failure(`Check ${parsed.error.issues[0]?.path.join(".") || "the form"}.`, 400);
    const id = updating && requestId.success ? requestId.data.id : randomUUID();
    const existing = updating ? await collection.findOne({ _id: id }) : null;
    if (updating && !existing) return failure("Record not found.", 404);
    if (file && typeof file !== "string" && file.size && upload) uploaded = await uploadImage(file, upload);
    const values: Record<string, unknown> = { ...parsed.data };
    delete values.id;
    if (upload && !uploaded && !existing?.media && !existing?.image && !values.image) return failure("Choose an image.", 400);
    if (uploaded) values.media = uploaded;
    const now = new Date();
    const updated = await collection.findOneAndUpdate(
      { _id: id }, { $set: { ...values, updatedAt: now, updatedBy: access.user.id }, $setOnInsert: { createdAt: now } },
      { returnDocument: "after", upsert: !updating },
    );
    if (!updated) return failure("Record not found.", 404);
    stored = true;
    refreshContent(kind);
    return json({ success: true, [singular]: adminRecord(updated) }, updating ? 200 : 201);
  } catch (error) {
    if (error instanceof InvalidImage) return failure(error.message, 400);
    if (error instanceof MongoServerError && error.code === 11000) return failure("This name or slug is already in use.", 409);
    return failure("The operation could not be completed.", 503);
  } finally {
    if (uploaded && !stored) await discardUpload(uploaded);
  }
}
