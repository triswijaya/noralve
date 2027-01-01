import { randomUUID } from "node:crypto";
import { inspect } from "node:util";
import { eq, sql } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { createApp } from "../src/app.js";
import { orderItems, orders, products, productVariants } from "../src/db/schema.js";
import { seed } from "../src/db/seed.js";
import { expireOrders, removeOldBuyers } from "../src/orders.js";
import { startDatabase } from "./database.js";

let database: Awaited<ReturnType<typeof startDatabase>>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  database = await startDatabase();
  app = createApp(database.db, { paymentProvider: "simulated" });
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

// Every order comes from another address, unless the test is about the limit per visitor.
let visitors = 0;
const newAddress = () => `10.0.${visitors >> 8}.${visitors++ & 255}`;
const post = (body: object, key: string = randomUUID(), address = newAddress()) =>
  request(app)
    .post("/api/orders")
    .set("X-Forwarded-For", address)
    .set("Idempotency-Key", key)
    .send(body);

const pay = (token: string) => request(app).post(`/api/orders/${token}/simulated-payment`);
const cancel = (token: string) => request(app).post(`/api/orders/${token}/cancel`);

async function status(token: string) {
  const res = await request(app).get(`/api/orders/${token}`).expect(200);
  return res.body.order.status;
}
// Moves the payment deadline of every order to a second ago.
const passDeadline = () =>
  database.db.update(orders).set({ expiresAt: new Date(Date.now() - 1000) });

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
  expect(created.body).toEqual({ token: expect.any(String), number: expect.any(String) });

  const res = await request(app).get(`/api/orders/${created.body.token}`).expect(200);
  expect(res.headers["cache-control"]).toBe("no-store");
  expect(res.body.order).toEqual({
    number: created.body.number,
    status: "pending_payment",
    totalIdr: 40_700_000,
    createdAt: expect.any(String),
    expiresAt: expect.any(String),
    trackingNumber: null,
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

test("pays an order, and paying again changes nothing", async () => {
  const { body } = await post(oneLedge).expect(201);
  await pay(body.token).expect(204);
  const [first] = await database.db.select().from(orders);
  await pay(body.token).expect(204);
  const [second] = await database.db.select().from(orders);

  expect(await status(body.token)).toBe("paid");
  expect(first!.paidAt).toBeInstanceOf(Date);
  expect(second!.paidAt).toEqual(first!.paidAt);
});

test("puts the stock back once when many checks run at the same time", async () => {
  const { body } = await post({
    items: [
      { sku: "NL-LDG-OAK", quantity: 1 },
      { sku: "NL-FLD-UMB", quantity: 2 },
    ],
    buyer,
    expectedTotalIdr: 40_700_000,
  }).expect(201);
  await passDeadline();

  await Promise.all(Array.from({ length: 5 }, () => expireOrders(database.db)));

  expect(await status(body.token)).toBe("expired");
  expect(await stock("NL-LDG-OAK")).toBe(25);
  expect(await stock("NL-FLD-UMB")).toBe(60);
});

test("leaves orders alone that are paid or still have time", async () => {
  const waiting = await post(oneLedge).expect(201);
  await expireOrders(database.db);
  expect(await status(waiting.body.token)).toBe("pending_payment");

  await pay(waiting.body.token).expect(204);
  await passDeadline();
  await expireOrders(database.db);
  expect(await status(waiting.body.token)).toBe("paid");
  expect(await stock("NL-LDG-OAK")).toBe(24);
});

test("refuses payment after the deadline, even before the order is closed", async () => {
  const { body } = await post(oneLedge).expect(201);
  await passDeadline();
  expect((await pay(body.token).expect(409)).body.code).toBe("ORDER_CLOSED");

  await expireOrders(database.db);
  expect((await pay(body.token).expect(409)).body.code).toBe("ORDER_CLOSED");
  expect(await status(body.token)).toBe("expired");
});

test("closes old orders while new ones come in for the same items", async () => {
  const items = [
    { sku: "NL-FLD-UMB", quantity: 1 },
    { sku: "NL-LDG-OAK", quantity: 1 },
  ];
  const order = { items, buyer, expectedTotalIdr: 32_800_000 };
  await Promise.all(Array.from({ length: 10 }, () => post(order).expect(201)));
  await passDeadline();

  const [, ...created] = await Promise.all([
    expireOrders(database.db),
    ...Array.from({ length: 10 }, () => post(order)),
  ]);

  expect(created.map((r) => r.status)).toEqual(Array(10).fill(201));
  expect(await stock("NL-LDG-OAK")).toBe(15);
  expect(await stock("NL-FLD-UMB")).toBe(50);
});

test("cancels an unpaid order and puts the stock back once", async () => {
  const { body } = await post(oneLedge).expect(201);
  expect(await stock("NL-LDG-OAK")).toBe(24);

  const results = await Promise.all(Array.from({ length: 5 }, () => cancel(body.token)));
  expect(results.every((r) => r.status === 204)).toBe(true);
  expect(await status(body.token)).toBe("cancelled");
  expect(await stock("NL-LDG-OAK")).toBe(25);

  await pay(body.token).expect(409);
  await passDeadline();
  await expireOrders(database.db);
  expect(await status(body.token)).toBe("cancelled");
  expect(await stock("NL-LDG-OAK")).toBe(25);
});

test("does not cancel an order that is paid, expired or unknown", async () => {
  const paid = await post(oneLedge).expect(201);
  await pay(paid.body.token).expect(204);
  await cancel(paid.body.token).expect(409);
  expect(await status(paid.body.token)).toBe("paid");

  const late = await post(oneLedge).expect(201);
  await passDeadline();
  await expireOrders(database.db);
  await cancel(late.body.token).expect(409);
  expect(await status(late.body.token)).toBe("expired");

  await cancel("a".repeat(43)).expect(404);
  await cancel("short").expect(404);
  expect(await stock("NL-LDG-OAK")).toBe(24);
});

test("lets only one win when paying and cancelling at the same time", async () => {
  for (let i = 0; i < 10; i++) {
    const before = await stock("NL-LDG-OAK");
    const { body } = await post(oneLedge).expect(201);
    const [paid, cancelled] = await Promise.all([pay(body.token), cancel(body.token)]);

    expect([paid.status, cancelled.status].sort()).toEqual([204, 409]);
    const won = paid.status === 204 ? "paid" : "cancelled";
    expect(await status(body.token)).toBe(won);
    expect(await stock("NL-LDG-OAK")).toBe(won === "paid" ? before - 1 : before);
  }
});

test("has no simulated payment unless it is turned on", async () => {
  const { body } = await post(oneLedge).expect(201);
  await request(createApp(database.db))
    .post(`/api/orders/${body.token}/simulated-payment`)
    .expect(404);
  await pay("a".repeat(43)).expect(404);
  expect(await status(body.token)).toBe("pending_payment");
});

test("accepts 10 orders from one visitor and refuses the next", async () => {
  // A visitor can make up every address except the last one.
  const from = (madeUp: number) => `198.51.100.${madeUp}, 203.0.113.5`;
  await post({ ...oneLedge, expectedTotalIdr: 1 }, randomUUID(), from(0)).expect(409);
  for (let i = 1; i <= 10; i++) await post(oneLedge, randomUUID(), from(i)).expect(201);

  const refused = await post(oneLedge, randomUUID(), from(11)).expect(429);
  expect(refused.body.code).toBe("RATE_LIMITED");
  expect(await stock("NL-LDG-OAK")).toBe(15);
  await post(oneLedge, randomUUID(), "203.0.113.6").expect(201);
});

test("removes the buyer after 30 days and keeps the order", async () => {
  const old = await post(oneLedge).expect(201);
  const recent = await post(oneLedge).expect(201);
  const age = (number: string, days: number) =>
    database.db
      .update(orders)
      .set({ createdAt: new Date(Date.now() - days * 86_400_000) })
      .where(eq(orders.number, number));
  await age(old.body.number, 30);
  await age(recent.body.number, 29);

  await removeOldBuyers(database.db);

  const rows = await database.db.select().from(orders).orderBy(orders.id);
  expect(rows[0]).toMatchObject({
    buyerName: null,
    buyerPhone: null,
    address: null,
    city: null,
    postalCode: null,
    requestHash: "",
    totalIdr: 24_900_000,
  });
  expect(rows[1]).toMatchObject({ buyerName: buyer.name, address: buyer.address });
  const res = await request(app).get(`/api/orders/${old.body.token}`).expect(200);
  expect(res.body.order.items).toHaveLength(1);
});

test("keeps the buyer out of the error log", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await database.db.execute(sql`alter table orders add constraint broken check (city <> 'Jakarta')`);
  try {
    await post(oneLedge).expect(500, { code: "INTERNAL_ERROR", message: "Something went wrong" });
    const logged = inspect(log.mock.calls, { depth: null });
    expect(logged).toContain("broken");
    for (const secret of [buyer.name, buyer.phone, buyer.address])
      expect(logged).not.toContain(secret);
  } finally {
    await database.db.execute(sql`alter table orders drop constraint broken`);
    log.mockRestore();
  }
});
