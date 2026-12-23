import { isModel, type Model } from "./catalog";

export type Offers = {
  /** Whole rupiah. A product that is not for sale has no price. */
  prices: Partial<Record<Model, number>>;
  /** SKUs that can be bought right now. */
  available: string[];
};

type ApiProduct = {
  slug: string;
  priceIdr: number;
  variants: { sku: string; available: boolean }[];
};

export async function getOffers(): Promise<Offers> {
  const api = process.env.API_URL ?? "http://localhost:4000";
  const res = await fetch(api + "/api/products", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error("The products API answered with status " + res.status);
  const { products } = (await res.json()) as { products: ApiProduct[] };

  const offers: Offers = { prices: {}, available: [] };
  for (const { slug, priceIdr, variants } of products) {
    if (!isModel(slug)) continue;
    offers.prices[slug] = priceIdr;
    offers.available.push(...variants.filter((v) => v.available).map((v) => v.sku));
  }
  return offers;
}
