export type ContentSection = "products" | "offers" | "banners" | "categories";
export type AdminContentItem = { id: string } & Record<string, unknown>;
export type AdminLead = {
  id: string; name: string; phone: string; email?: string | null; inquiryType: string; assignedBranch: string;
  status: string; notes?: string | null; source: string; message?: string | null; createdAt: string;
  preferredDate?: string | null; preferredTime?: string | null; useCase?: string | null; cityArea?: string | null;
  preferredColor?: string | null; exchangeBrand?: string | null; utmSource?: string | null;
  utmMedium?: string | null; utmCampaign?: string | null;
};
