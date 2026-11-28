import { Suspense } from "react";
import { getCurrentOffers, type PublicOffer } from "@/lib/offers";
import { OffersSection } from "./offers-section";

async function CurrentOffers() {
  let offers: PublicOffer[];
  try {
    offers = await getCurrentOffers();
  } catch {
    return <OffersSection offers={[]} state="error"/>;
  }
  return <OffersSection offers={offers} state="ready"/>;
}

export function OffersContent() {
  return <Suspense fallback={<OffersSection offers={[]} state="loading"/>}><CurrentOffers/></Suspense>;
}
