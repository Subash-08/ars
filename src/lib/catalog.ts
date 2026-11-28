import productSeed from "../../prisma/products.seed.json";
import { unstable_cache } from "next/cache";
import { records } from "./mongo";
import type { ProductRecord } from "./records";
export type PublicProduct = {
    id: string;
    name: string;
    slug: string;
    category: string;
    price: string;
    range: string;
    speed: string;
    payload: string;
    battery: string;
    motor: string;
    warranty: string;
    image: string;
    description: string;
};
const referenceProducts: PublicProduct[] = productSeed
    .filter(product => product.isPublished)
    .map(({ isPublished, order, ...product }) => ({ ...product, id: product.slug, price: "" }));

function publicProduct(row: ProductRecord): PublicProduct {
    const { _id, name, slug, category, price, range, speed, payload, battery, motor, warranty, image, description, media } = row;
    return { id: _id, name, slug, category, price, range, speed, payload, battery, motor, warranty, image: media?.url || image, description };
}

const publishedProducts = unstable_cache(async () => {
    return (await (await records("products")).find({ isPublished: true }).sort({ order: 1, _id: 1 }).toArray()).map(publicProduct);
}, ["published-products"], { tags: ["products"], revalidate: 300 });

export async function getCatalog(): Promise<{ products: PublicProduct[] }> {
    try {
        return { products: await publishedProducts() };
    }
    catch {
        return { products: referenceProducts };
    }
}

export async function getProduct(slug: string): Promise<PublicProduct | null> {
    try {
        return (await publishedProducts()).find(product => product.slug === slug) ?? null;
    }
    catch {
        return referenceProducts.find(product => product.slug === slug) ?? null;
    }
}
