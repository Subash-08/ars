import { unstable_cache } from "next/cache";
import { records } from "./mongo";

export type CampaignBanner = { id: string; headline: string; subheadline: string; ctaText: string; ctaLink: string; image: string; tag1?: string | null; tag2?: string | null };

const published = unstable_cache(async (): Promise<CampaignBanner[]> => {
  const collection = await records("banners");
  const rows = await collection.find({ isActive: true, updatedBy: { $exists: true } }).sort({ order: 1, _id: 1 }).limit(10).toArray();
  return rows.map(({ _id, headline, subheadline, ctaText, ctaLink, image, media, tag1, tag2 }) => ({
    id: _id, headline, subheadline, ctaText, ctaLink, image: media?.url || image, tag1, tag2,
  }));
}, ["published-banners"], { revalidate: 300, tags: ["banners"] });

export async function publicBanners() {
  try { return await published(); }
  catch { return []; }
}
