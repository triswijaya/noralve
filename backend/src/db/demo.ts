import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { eq, inArray, like } from "drizzle-orm";
import { saveAdmin } from "../admin-session.js";
import { loadConfig } from "../config.js";
import { connect, type Database } from "./client.js";
import { adminUsers, auditLogs, orderItems, orders, products, productVariants } from "./schema.js";

const STAFF = "demo-staff@noralve.test";
const DAY = 24 * 60 * 60 * 1000;

type Demo = {
  number: string;
  daysAgo: number;
  status: "paid" | "shipped" | "completed" | "expired";
  buyer: [name: string, city: string, postalCode: string];
  items: [sku: string, quantity: number][];
};

const demoOrders: Demo[] = [
  {
    number: "NRL-DEMQ2345",
    daysAgo: 24,
    status: "completed",
    buyer: ["Raka Contoh", "Jakarta", "10110"],
    items: [["NL-LDG-WNT", 1]],
  },
  {
    number: "NRL-DEMQ3456",
    daysAgo: 19,
    status: "completed",
    buyer: ["Sinta Contoh", "Bandung", "40111"],
    items: [["NL-FLD-UMB", 2]],
  },
  {
    number: "NRL-DEMQ4567",
    daysAgo: 13,
    status: "expired",
    buyer: ["Bimo Contoh", "Surabaya", "60111"],
    items: [["NL-SPN-WNT", 1]],
  },
  {
    number: "NRL-DEMQ5678",
    daysAgo: 8,
    status: "shipped",
    buyer: ["Dewi Contoh", "Yogyakarta", "55111"],
    items: [
      ["NL-SPN-OAK", 1],
      ["NL-FLD-UMB", 1],
    ],
  },
  {
    number: "NRL-DEMQ6789",
    daysAgo: 3,
    status: "shipped",
    buyer: ["Tari Contoh", "Semarang", "50111"],
    items: [["NL-LDG-OAK", 1]],
  },
  {
    number: "NRL-DEMQ789A",
    daysAgo: 1,
    status: "paid",
    buyer: ["Galih Contoh", "Denpasar", "80111"],
    items: [["NL-FLD-UMB", 1]],
  },
  {
    number: "NRL-DEMQ89AB",
    daysAgo: 0.2,
    status: "paid",
    buyer: ["Laras Contoh", "Medan", "20111"],
    items: [["NL-LDG-WNT", 2]],
  },
];

/**
 * Fills the admin with example orders. Running it again replaces them with fresh ones.
 * The stock is left alone: these orders were never really placed.
 */
export async function addDemoOrders(db: Database) {
  // The password is thrown away, so nobody can log in with this account.
  await saveAdmin(db, STAFF, "staff");

  await db.transaction(async (tx) => {
    const [staff] = await tx.select().from(adminUsers).where(eq(adminUsers.email, STAFF));
    const old = tx
      .select({ id: orders.id })
      .from(orders)
      .where(like(orders.idempotencyKey, "demo-%"));
    await tx.delete(auditLogs).where(eq(auditLogs.adminUserId, staff!.id));
    await tx.delete(orderItems).where(inArray(orderItems.orderId, old));
    await tx.delete(orders).where(like(orders.idempotencyKey, "demo-%"));

    const catalog = await tx
      .select({ product: products, variant: productVariants })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId));

    for (const { number, daysAgo, status, buyer, items } of demoOrders) {
      const lines = items.map(([sku, quantity]) => {
        const { product, variant } = catalog.find((c) => c.variant.sku === sku)!;
        return {
          variantId: variant.id,
          sku,
          productName: product.name,
          finishName: variant.finishName,
          unitPriceIdr: product.priceIdr,
          quantity,
        };
      });
      const createdAt = new Date(Date.now() - daysAgo * DAY);
      const minutesLater = (minutes: number) => new Date(createdAt.getTime() + minutes * 60_000);
      const sent = status === "shipped" || status === "completed";
      const trackingNumber = sent ? "DEMO-" + number.slice(-4) : null;

      const [order] = await tx
        .insert(orders)
        .values({
          number,
          publicToken: randomBytes(32).toString("base64url"),
          status,
          buyerName: buyer[0],
          buyerPhone: "081200000000",
          address: "Jl. Contoh No. 1",
          city: buyer[1],
          postalCode: buyer[2],
          totalIdr: lines.reduce((sum, l) => sum + l.unitPriceIdr * l.quantity, 0),
          idempotencyKey: "demo-" + number,
          requestHash: "",
          createdAt,
          expiresAt: minutesLater(30),
          paidAt: status === "expired" ? null : minutesLater(5),
          trackingNumber,
        })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order!.id })));

      const log = { adminUserId: staff!.id, subject: number };
      if (sent)
        await tx.insert(auditLogs).values({
          ...log,
          action: "order.shipped",
          before: { status: "paid" },
          after: { status: "shipped", trackingNumber },
          createdAt: minutesLater(180),
        });
      if (status === "completed")
        await tx.insert(auditLogs).values({
          ...log,
          action: "order.completed",
          before: { status: "shipped" },
          after: { status: "completed" },
          createdAt: minutesLater(4 * 24 * 60),
        });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { db, close } = connect(loadConfig(process.env).databaseUrl);
  try {
    await addDemoOrders(db);
    console.log("Demo orders added");
  } finally {
    await close();
  }
}
