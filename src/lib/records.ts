import type { PublicProduct } from "./catalog";
import type { CustomerStory } from "./story-types";

export type Media = { url: string; publicId: string; width: number; height: number };
type RecordBase = { _id: string; createdAt: Date };
type Editable = RecordBase & { updatedAt: Date; updatedBy?: string };
export type ProductRecord = Editable & Omit<PublicProduct, "id"> & { isPublished: boolean; order: number; media?: Media };
export type OfferRecord = Editable & { title: string; badge: string; discount: string; validTill: string; description: string; terms?: string | null; isActive: boolean; order: number };
export type BannerRecord = Editable & { headline: string; subheadline: string; ctaText: string; ctaLink: string; image: string; tag1?: string | null; tag2?: string | null; isActive: boolean; order: number; media?: Media };
export type StoryRecord = Editable & Omit<CustomerStory, "id" | "imageUrl"> & { imagePath?: string | null; media?: Media };
export type CategoryRecord = Editable & { name: string; slug: string; description?: string | null; isActive: boolean; order: number };
export type LeadRecord = Editable & {
  name: string; phone: string; assignedBranch: string; inquiryType: string; status: string;
  useCase: string; cityArea: string; source: string; notes?: string; consentAt?: Date; dedupeKey?: string;
  email?: string; preferredColor?: string; exchangeBrand?: string; preferredDate?: string; preferredTime?: string;
  message?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string;
};
export type PageViewRecord = RecordBase & { path: string; referrer?: string | null; userAgent?: string | null; deviceType?: string | null; utmSource?: string | null; utmCampaign?: string | null; ipHash?: string | null };

export type Records = {
  products: ProductRecord;
  offers: OfferRecord;
  banners: BannerRecord;
  categories: CategoryRecord;
  customerStories: StoryRecord;
  leads: LeadRecord;
  pageViews: PageViewRecord;
};
