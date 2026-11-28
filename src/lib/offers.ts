import "server-only";
import { unstable_cache } from "next/cache";
import { records } from "./mongo";

const listOffers = unstable_cache(async () => {
  const offers = await (await records("offers")).find({ isActive: true }).sort({ order: 1, _id: 1 }).toArray();
  return offers.map(({ _id, title, badge, discount, validTill, description, terms, isActive }) =>
    ({ id: _id, title, badge, discount, validTill, description, terms, isActive }));
}, ["published-offers"], { tags: ["offers"], revalidate: 300 });

export type PublicOffer = Awaited<ReturnType<typeof listOffers>>[number];

export async function getCurrentOffers() {
  return (await listOffers()).filter(({ validTill }) => {
    const match = validTill.match(/(?:valid till|valid until)\s+(.+)/i);
    if (!match) return true;
    const date = new Date(match[1]);
    if (Number.isNaN(date.getTime())) return true;
    const day = date.toISOString().slice(0, 10);
    return new Date(`${day}T23:59:59.999+05:30`).getTime() >= Date.now();
  });
}
