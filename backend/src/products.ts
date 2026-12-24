import { and, asc, eq } from "drizzle-orm";
import { Router } from "express";
import type { Database } from "./db/client.js";
import { products, productVariants } from "./db/schema.js";

type Product = {
  slug: string;
  name: string;
  priceIdr: number;
  variants: { sku: string; finishCode: string; finishName: string; available: boolean }[];
};

async function findProducts(db: Database, slug?: string) {
  const rows = await db
    .select({ product: products, variant: productVariants })
    .from(products)
    .innerJoin(productVariants, eq(productVariants.productId, products.id))
    .where(and(eq(products.active, true), slug ? eq(products.slug, slug) : undefined))
    .orderBy(asc(products.id), asc(productVariants.id));

  const found = new Map<number, Product>();
  for (const { product, variant } of rows) {
    const entry = found.get(product.id) ?? {
      slug: product.slug,
      name: product.name,
      priceIdr: product.priceIdr,
      variants: [],
    };
    entry.variants.push({
      sku: variant.sku,
      finishCode: variant.finishCode,
      finishName: variant.finishName,
      // The exact stock count stays private.
      available: variant.stock > 0,
    });
    found.set(product.id, entry);
  }
  return [...found.values()];
}

export function productRoutes(db: Database) {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json({ products: await findProducts(db) });
  });

  router.get("/:slug", async (req, res, next) => {
    if (!/^[a-z0-9-]+$/.test(req.params.slug)) return next();
    const [product] = await findProducts(db, req.params.slug);
    if (!product) return next();
    res.json({ product });
  });

  return router;
}
