import { afterAll, beforeAll, expect, test } from "vitest";
import { addDemoOrders } from "../src/db/demo.js";
import { auditLogs, orders, productVariants } from "../src/db/schema.js";
import { seed } from "../src/db/seed.js";
import { expireOrders, removeOldBuyers } from "../src/orders.js";
import { startDatabase } from "./database.js";

let database: Awaited<ReturnType<typeof startDatabase>>;

beforeAll(async () => {
  database = await startDatabase();
  await seed(database.db);
}, 120_000);

afterAll(() => database?.stop());

test("adds the same demo orders each time and leaves the stock alone", async () => {
  const { db } = database;
  const stock = await db.select().from(productVariants).orderBy(productVariants.id);

  await addDemoOrders(db);
  await addDemoOrders(db);
  await expireOrders(db);
  await removeOldBuyers(db);

  const added = await db.select().from(orders);
  expect(added).toHaveLength(7);
  expect(added.every((o) => o.buyerName?.endsWith("Contoh"))).toBe(true);
  expect(await db.$count(auditLogs)).toBe(6);
  expect(await db.select().from(productVariants).orderBy(productVariants.id)).toEqual(stock);
});
