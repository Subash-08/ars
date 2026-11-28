import { unstable_cache } from "next/cache";
import demoStories from "../../prisma/customer-stories.demo.json";
import { records } from "./mongo";
import type { StoryRecord } from "./records";
import type { CustomerStory } from "./story-types";

const referenceStories: CustomerStory[] = demoStories.map(([id, customerName, location, testimonial, kind], order) => ({
  id, customerName, location, testimonial, order,
  kind: kind === "delivery" ? "delivery" : "testimonial",
  isActive: true, isDemo: true, imageUrl: `/assets/customer-stories/${id}.webp`,
}));

function publicStory(story: StoryRecord): CustomerStory {
  const { _id, customerName, location, testimonial, kind, isActive, isDemo, order, media, imagePath } = story;
  return { id: _id, customerName, location, testimonial, kind, isActive, isDemo, order, imageUrl: media?.url || imagePath || "" };
}

export async function listStories(admin = false) {
  const stories = await (await records("customerStories")).find(admin ? {} : { isActive: true })
    .sort({ kind: 1, order: 1, _id: 1 }).toArray();
  return stories.map(publicStory);
}

const cachedStories = unstable_cache(() => listStories(), ["published-stories"], { tags: ["customerStories"], revalidate: 300 });
export async function publicStories() {
  try { return await cachedStories(); }
  catch { return referenceStories; }
}
