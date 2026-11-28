import "server-only";
import { v2 as cloudinary } from "cloudinary";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Media } from "./records";

const cloudSettings = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
});

export const maxImageBytes = 3 * 1024 * 1024;
export class InvalidImage extends Error {}

function configureCloudinary() {
  const env = cloudSettings.parse(process.env);
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
}

export async function uploadImage(file: File, folder: "products" | "banners" | "stories"): Promise<Media> {
  if (file.size > maxImageBytes) throw new InvalidImage("Choose a photo under 3 MB.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new InvalidImage("Choose a JPEG, PNG or WebP photo.");
  }
  let normalized: Buffer;
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000, failOn: "error" });
    const { format } = await input.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid format");
    normalized = await input.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch {
    throw new InvalidImage("The photo could not be read. Choose a valid JPEG, PNG or WebP.");
  }

  configureCloudinary();
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({
      resource_type: "image", public_id: `ars-motors/${folder}/${randomUUID()}`, overwrite: false,
    }, (error, asset) => {
      if (error || !asset) return reject(new Error("Cloudinary upload did not complete"));
      resolve({ url: asset.secure_url, publicId: asset.public_id, width: asset.width, height: asset.height });
    }).end(normalized);
  });
}

export async function discardUpload(media: Media) {
  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(media.publicId, { invalidate: true });
  }
  catch { console.warn("An unlinked upload could not be removed."); }
}
