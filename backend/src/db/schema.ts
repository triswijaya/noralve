import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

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

export const orderStatus = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "expired",
  "cancelled",
  "shipped",
  "completed",
]);

export const orders = pgTable(
  "orders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    number: text().notNull().unique(),
    // The buyer opens the order with this. It must never be guessable.
    publicToken: text("public_token").notNull().unique(),
    status: orderStatus().notNull().default("pending_payment"),
    // Empty once the order is 30 days old.
    buyerName: text("buyer_name"),
    buyerPhone: text("buyer_phone"),
    address: text(),
    city: text(),
    postalCode: text("postal_code"),
    totalIdr: bigint("total_idr", { mode: "number" }).notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    requestHash: text("request_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    trackingNumber: text("tracking_number"),
  },
  (table) => [check("orders_total_positive", sql`${table.totalIdr} > 0`)],
);

// Name and price are copied, so later catalog changes do not alter old orders.
export const orderItems = pgTable(
  "order_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id),
    sku: text().notNull(),
    productName: text("product_name").notNull(),
    finishName: text("finish_name").notNull(),
    unitPriceIdr: bigint("unit_price_idr", { mode: "number" }).notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    unique("order_items_order_variant").on(table.orderId, table.variantId),
    check("order_items_quantity_range", sql`${table.quantity} between 1 and 10`),
  ],
);

export const adminRole = pgEnum("admin_role", ["owner", "staff", "viewer"]);

export const adminUsers = pgTable("admin_users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  // Always lower case.
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole().notNull(),
});

export const sessions = pgTable("sessions", {
  // Only the hash is stored, so a copy of the database cannot be used to log in.
  tokenHash: text("token_hash").primaryKey(),
  adminUserId: integer("admin_user_id")
    .notNull()
    .references(() => adminUsers.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  adminUserId: integer("admin_user_id")
    .notNull()
    .references(() => adminUsers.id),
  action: text().notNull(),
  // An order number, product slug or SKU. Empty when it is about the admin's own account.
  subject: text().notNull(),
  before: jsonb().notNull(),
  after: jsonb().notNull(),
  note: text(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
