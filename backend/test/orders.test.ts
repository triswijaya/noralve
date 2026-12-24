import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createApp } from "../src/app.js";
import { orderItems, orders, products, productVariants } from "../src/db/schema.js";
import { seed } from "../src/db/seed.js";
import { startDatabase } from "./database.js";

let database: Awaited<ReturnType<typeof startDatabase>>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  database = await startDatabase();
  app = createApp(database.db);
}, 120_000);

afterAll(() => database?.stop());

beforeEach(async () => {
  await database.db.delete(orderItems);
  await database.db.delete(orders);
  await database.db.delete(productVariants);
  await database.db.delete(products);
  await seed(database.db);
});

const buyer = {
  name: "Alex Linden",
  phone: "081200000000",
  address: "Jl. Contoh No. 14",
  city: "Jakarta",
  postalCode: "10110",
};
const oneLedge = {
  items: [{ sku: "NL-LDG-OAK", quantity: 1 }],
  buyer,
  expectedTotalIdr: 24_900_000,
};

const post = (body: object, key: string = randomUUID()) =>
  request(app).post("/api/orders").set("Idempotency-Key", key).send(body);

async function stock(sku: string) {
  const [row] = await database.db
    .select()
    .from(productVariants)
    .where(eq(productVariants.sku, sku));
  return row!.stock;
}
const setStock = (sku: string, value: number) =>
  database.db.update(productVariants).set({ stock: value }).where(eq(productVariants.sku, sku));

test("creates an order, takes the stock and shows it to whoever has the link", async () => {
  const created = await post({
    items: [
      { sku: "NL-LDG-OAK", quantity: 1 },
      { sku: "NL-FLD-UMB", quantity: 2 },
    ],
    buyer,
    expectedTotalIdr: 40_700_000,
  }).expect(201);

  const res = await request(app).get(`/api/orders/${created.body.token}`).expect(200);
  expect(res.headers["cache-control"]).toBe("no-store");
  expect(res.body.order).toEqual({
    number: expect.stringMatching(/^NRL-[2-9A-Z]{8}$/),
    status: "pending_payment",
    totalIdr: 40_700_000,
    createdAt: expect.any(String),
    expiresAt: expect.any(String),
    items: [
      {
        sku: "NL-LDG-OAK",
        productName: "Ledge",
        finishName: "Pale oak",
        unitPriceIdr: 24_900_000,
        quantity: 1,
      },
      {
        sku: "NL-FLD-UMB",
        productName: "Fold",
        finishName: "Burnt umber",
        unitPriceIdr: 7_900_000,
        quantity: 2,
      },
    ],
  });
  expect(await stock("NL-LDG-OAK")).toBe(24);
  expect(await stock("NL-FLD-UMB")).toBe(58);
});

test("rejects a total that does not match the database", async () => {
  const res = await post({ ...oneLedge, expectedTotalIdr: 1 }).expect(409);

  expect(res.body).toMatchObject({ code: "PRICE_CHANGED", details: { totalIdr: 24_900_000 } });
  expect(await database.db.$count(orders)).toBe(0);
  expect(await stock("NL-LDG-OAK")).toBe(25);
});

test("sells the last unit once when 20 buyers want it", async () => {
  await setStock("NL-LDG-OAK", 1);

  const results = await Promise.all(Array.from({ length: 20 }, () => post(oneLedge)));

  expect(results.filter((r) => r.status === 201)).toHaveLength(1);
  expect(results.filter((r) => r.body.code === "OUT_OF_STOCK")).toHaveLength(19);
  expect(await stock("NL-LDG-OAK")).toBe(0);
});

test("does not deadlock when orders list the same items in a different order", async () => {
  const items = [
    { sku: "NL-LDG-OAK", quantity: 1 },
    { sku: "NL-FLD-UMB", quantity: 1 },
  ];
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      post({ items: i % 2 ? items : items.toReversed(), buyer, expectedTotalIdr: 32_800_000 }),
    ),
  );

  expect(results.map((r) => r.status)).toEqual(Array(20).fill(201));
  expect(await stock("NL-LDG-OAK")).toBe(5);
});

test("takes nothing when one of the items is unavailable", async () => {
  const res = await post({
    items: [
      { sku: "NL-LDG-OAK", quantity: 1 },
      { sku: "NL-FLD-CHK", quantity: 1 },
    ],
    buyer,
    expectedTotalIdr: 32_800_000,
  }).expect(409);

  expect(res.body).toMatchObject({ code: "OUT_OF_STOCK", details: { skus: ["NL-FLD-CHK"] } });
  expect(await stock("NL-LDG-OAK")).toBe(25);
});

test("does not sell inactive products", async () => {
  await database.db.update(products).set({ active: false }).where(eq(products.slug, "ledge"));
  const res = await post(oneLedge).expect(409);
  expect(res.body.code).toBe("OUT_OF_STOCK");
});

test("creates one order when the same request arrives many times", async () => {
  const key = randomUUID();
  const results = await Promise.all(Array.from({ length: 5 }, () => post(oneLedge, key)));

  expect(results.filter((r) => r.status === 201)).toHaveLength(1);
  expect(results.filter((r) => r.status === 200)).toHaveLength(4);
  expect(new Set(results.map((r) => r.body.token)).size).toBe(1);
  expect(await stock("NL-LDG-OAK")).toBe(24);
});

test("rejects a used key with a different order", async () => {
  const key = randomUUID();
  await post(oneLedge, key).expect(201);
  const res = await post({ ...oneLedge, buyer: { ...buyer, city: "Bandung" } }, key).expect(409);
  expect(res.body.code).toBe("IDEMPOTENCY_CONFLICT");
});

test("keeps the old price on orders that already exist", async () => {
  const { body } = await post(oneLedge).expect(201);
  await database.db.update(products).set({ priceIdr: 30_000_000 });

  const res = await request(app).get(`/api/orders/${body.token}`).expect(200);
  expect(res.body.order.totalIdr).toBe(24_900_000);
  expect(res.body.order.items[0].unitPriceIdr).toBe(24_900_000);
});

test("answers an order number and a wrong token with the same 404", async () => {
  await post(oneLedge).expect(201);
  const [order] = await database.db.select().from(orders);

  const byNumber = await request(app).get(`/api/orders/${order!.number}`).expect(404);
  const wrongToken = await request(app).get(`/api/orders/${"a".repeat(43)}`).expect(404);
  expect(byNumber.body).toEqual(wrongToken.body);
});

test.each([
  ["no items", { ...oneLedge, items: [] }, "items"],
  ["too many", { ...oneLedge, items: [{ sku: "NL-LDG-OAK", quantity: 11 }] }, "items.0.quantity"],
  ["negative", { ...oneLedge, items: [{ sku: "NL-LDG-OAK", quantity: -1 }] }, "items.0.quantity"],
  ["same SKU twice", { ...oneLedge, items: [...oneLedge.items, ...oneLedge.items] }, "items"],
  ["blank name", { ...oneLedge, buyer: { ...buyer, name: "  " } }, "buyer.name"],
  ["null byte", { ...oneLedge, buyer: { ...buyer, city: "Jakarta\0" } }, "buyer.city"],
  ["bad phone", { ...oneLedge, buyer: { ...buyer, phone: "12345" } }, "buyer.phone"],
  ["unknown field", { ...oneLedge, status: "paid" }, ""],
])("rejects invalid input: %s", async (_name, body, path) => {
  const res = await post(body).expect(400);
  expect(res.body.code).toBe("VALIDATION_FAILED");
  expect(res.body.details.fields.map((f: { path: string }) => f.path)).toContain(path);
});

test("rejects a missing key and a broken body", async () => {
  await request(app).post("/api/orders").send(oneLedge).expect(400);
  await request(app)
    .post("/api/orders")
    .set("Content-Type", "application/json")
    .send('{"items":')
    .expect(400);
});

test("stores SQL in the address as plain text", async () => {
  const address = "'); drop table orders; --";
  await post({ ...oneLedge, buyer: { ...buyer, address } }).expect(201);
  const [order] = await database.db.select().from(orders);
  expect(order!.address).toBe(address);
});
