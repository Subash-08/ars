import { CustomerSections } from "@/components/customer-stories";
import { publicStories } from "@/lib/customer-stories";
import { HomeBikeTour } from "@/components/home-bike-tour";
import { HomeFaq } from "@/components/home-faq";
import { OffersContent } from "@/components/offers-content";
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { HomeHero, HomeBenefits, FinanceTeaser, LocalTeaser } from "@/components/home-content";
import { HomeModelShowcase } from "@/components/home-model-showcase";
import { HomeAbout } from "@/components/home-about";
import { BookingCta } from "@/components/booking-cta";
import { getCatalog } from "@/lib/catalog";
import { publicBanners } from "@/lib/banners";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ARS Motors Salem | Explore Kinetic E-Luna", alternates: { canonical: "/" } };
export default async function HomePage() {
  const [catalog, stories, banners] = await Promise.all([getCatalog(), publicStories(), publicBanners()]);
  return <SiteShell><HomeHero banners={banners}/><HomeAbout/><HomeModelShowcase {...catalog}/><HomeBenefits/><HomeBikeTour/><FinanceTeaser/><OffersContent/><LocalTeaser/><CustomerSections stories={stories}/><HomeFaq/><BookingCta/></SiteShell>;
}
