import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { loadConfig } from "../config.js";
import { connect, type Database } from "./client.js";
import { products, productVariants } from "./schema.js";

const catalog = [
  {
    slug: "ledge",
    name: "Ledge",
    priceIdr: 24_900_000,
    variants: [
      { sku: "NL-LDG-WNT", finishCode: "walnut", finishName: "Smoked walnut", stock: 40 },
      { sku: "NL-LDG-OAK", finishCode: "oak", finishName: "Pale oak", stock: 25 },
    ],
  },
  {
    slug: "fold",
    name: "Fold",
    priceIdr: 7_900_000,
    variants: [
      { sku: "NL-FLD-UMB", finishCode: "umber", finishName: "Burnt umber", stock: 60 },
      { sku: "NL-FLD-CHK", finishCode: "chalk", finishName: "Chalk", stock: 0 },
    ],
  },
  {
    slug: "span",
    name: "Span",
    priceIdr: 69_900_000,
    variants: [
      { sku: "NL-SPN-WNT", finishCode: "walnut", finishName: "Smoked walnut", stock: 15 },
      { sku: "NL-SPN-OAK", finishCode: "oak", finishName: "Pale oak", stock: 10 },
    ],
  },
];

// Safe to run again: existing prices and stock are left alone.
export async function seed(db: Database) {
  await db.transaction(async (tx) => {
    for (const { variants, ...product } of catalog) {
      await tx.insert(products).values(product).onConflictDoNothing();
      const [row] = await tx
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, product.slug));
      await tx
        .insert(productVariants)
        .values(variants.map((variant) => ({ ...variant, productId: row!.id })))
        .onConflictDoNothing();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { db, close } = connect(loadConfig(process.env).databaseUrl);
  try {
    await seed(db);
    console.log("Products seeded");
  } finally {
    await close();
  }
}
