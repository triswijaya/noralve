import { sql } from "drizzle-orm";
import { bigint, boolean, check, integer, pgTable, text, unique } from "drizzle-orm/pg-core";

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    // Whole rupiah, no decimals.
    priceIdr: bigint("price_idr", { mode: "number" }).notNull(),
    active: boolean().notNull().default(true),
  },
  (table) => [check("products_price_positive", sql`${table.priceIdr} > 0`)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    sku: text().notNull().unique(),
    finishCode: text("finish_code").notNull(),
    finishName: text("finish_name").notNull(),
    stock: integer().notNull(),
  },
  (table) => [
    unique("product_variants_product_finish").on(table.productId, table.finishCode),
    check("product_variants_stock_not_negative", sql`${table.stock} >= 0`),
  ],
);
