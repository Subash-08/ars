import { z } from "zod";

const line = z.string().trim().min(1).max(200);
const paragraph = z.string().trim().max(4000);
const order = z.number().int().min(0).max(100_000);
export const recordId = z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/);
const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120);
const localImage = z.string().regex(/^\/assets\/(?!.*\.\.)[a-zA-Z0-9/_ .-]+\.(?:jpe?g|png|webp|avif)$/i).max(300);
const localLink = z.string().regex(/^(?:\/(?!\/)|#)[a-zA-Z0-9/#?&=_%+.-]*$/).max(300);

export const productInput = z.object({
  name: line, slug, category: line, price: line, range: line, speed: line, payload: line, battery: line,
  motor: line, warranty: line, description: paragraph, image: localImage.optional(), isPublished: z.boolean(), order,
});
export const offerInput = z.object({
  title: line, badge: line, discount: line, validTill: line, description: paragraph, terms: paragraph.optional().nullable(),
  isActive: z.boolean(), order,
});
export const bannerInput = z.object({
  headline: line, subheadline: paragraph, ctaText: line, ctaLink: localLink, image: localImage.optional(),
  tag1: line.optional().nullable(), tag2: line.optional().nullable(), isActive: z.boolean(), order,
});
export const categoryInput = z.object({ name: line, slug, description: paragraph.optional().nullable(), isActive: z.boolean(), order });
export const storyInput = z.object({
  customerName: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(100),
  testimonial: z.string().trim().min(1).max(220),
  kind: z.enum(["delivery", "testimonial"]),
  isActive: z.boolean(),
});
