import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { saveAdmin, type Role } from "../src/admin-session.js";
import { createApp } from "../src/app.js";
import {
  adminUsers,
  auditLogs,
  orderItems,
  orders,
  products,
  productVariants,
  sessions,
} from "../src/db/schema.js";
import { seed } from "../src/db/seed.js";
import { startDatabase } from "./database.js";

let database: Awaited<ReturnType<typeof startDatabase>>;
let app: ReturnType<typeof createApp>;
const passwords = {} as Record<Role, string>;
const cookies = {} as Record<Role, string>;

const login = (email: string, password: string, address = "203.0.113.1") =>
  request(app)
    .post("/api/admin/session")
    .set("X-Forwarded-For", address)
    .send({ email, password });

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(() => database?.stop());

beforeEach(async () => {
  const { db } = database;
  app = createApp(db, { paymentProvider: "simulated", visitorLogin: true });
  const tables = [auditLogs, sessions, adminUsers, orderItems, orders, productVariants, products];
  for (const table of tables) await db.delete(table);
  await seed(db);
  for (const role of ["owner", "staff"] as const) {
    passwords[role] = await saveAdmin(db, `${role}@noralve.test`, role);
    const res = await login(`${role}@noralve.test`, passwords[role]).expect(204);
    cookies[role] = res.get("Set-Cookie")![0]!.split(";")[0]!;
  }
  const visitor = await request(app).post("/api/admin/session/visitor").expect(204);
  cookies.viewer = visitor.get("Set-Cookie")![0]!.split(";")[0]!;
});

const as = (role: Role) => ({
  get: (path: string) => request(app).get("/api/admin" + path).set("Cookie", cookies[role]),
  post: (path: string, body?: object) =>
    request(app).post("/api/admin" + path).set("Cookie", cookies[role]).send(body),
  patch: (path: string, body: object) =>
    request(app).patch("/api/admin" + path).set("Cookie", cookies[role]).send(body),
});

async function placeOrder({ pay = false, name = "Alex Linden" } = {}) {
  const { body } = await request(app)
    .post("/api/orders")
    .set("Idempotency-Key", randomUUID())
    .send({
      items: [{ sku: "NL-LDG-OAK", quantity: 1 }],
      buyer: {
        name,
        phone: "081200000000",
        address: "Jl. Contoh No. 14",
        city: "Jakarta",
        postalCode: "10110",
      },
      expectedTotalIdr: 24_900_000,
    })
    .expect(201);
  if (pay) await request(app).post(`/api/orders/${body.token}/simulated-payment`).expect(204);
  return body as { token: string; number: string };
}

test("logs in with a protected cookie and keeps only a hash of it", async () => {
  const res = await login("OWNER@noralve.test", passwords.owner).expect(204);
  const [cookie] = res.get("Set-Cookie")!;
  expect(cookie).toMatch(/; HttpOnly/);
  expect(cookie).toMatch(/; Secure/);
  expect(cookie).toMatch(/; SameSite=Strict/);

  const token = cookie!.split(";")[0]!.split("=")[1]!;
  const stored = JSON.stringify(await database.db.select().from(sessions));
  expect(stored).not.toContain(token);
  const [admin] = await database.db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, "owner@noralve.test"));
  expect(admin!.passwordHash).toMatch(/^\$argon2id\$/);
});

test("gives the same answer for an unknown email and a wrong password", async () => {
  const unknown = await login("nobody@noralve.test", passwords.owner).expect(401);
  const wrong = await login("owner@noralve.test", "wrong").expect(401);
  expect(unknown.body).toEqual(wrong.body);
  expect(wrong.get("Set-Cookie")).toBeUndefined();
});

test("blocks a visitor after 5 failed logins, even with the right password", async () => {
  for (let i = 0; i < 5; i++) await login("owner@noralve.test", "wrong").expect(401);
  await login("owner@noralve.test", passwords.owner).expect(429);
  await login("owner@noralve.test", passwords.owner, "203.0.113.2").expect(204);
});

test("ends the session on logout, after 8 hours and on a new password", async () => {
  await request(app).delete("/api/admin/session").set("Cookie", cookies.staff).expect(204);
  await as("staff").get("/session").expect(401);

  await as("owner").get("/session").expect(200, { email: "owner@noralve.test", role: "owner" });
  const [session] = await database.db.select().from(sessions);
  const hours = (session!.expiresAt.getTime() - Date.now()) / 3_600_000;
  expect(hours).toBeCloseTo(8, 1);
  await database.db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) });
  await as("owner").get("/session").expect(401);

  const again = await login("owner@noralve.test", passwords.owner).expect(204);
  cookies.owner = again.get("Set-Cookie")![0]!.split(";")[0]!;
  await saveAdmin(database.db, "owner@noralve.test", "owner");
  await as("owner").get("/session").expect(401);
});

test.each([
  ["GET", "/summary", undefined, 200, 200, 200],
  ["GET", "/orders", undefined, 200, 200, 200],
  ["GET", "/orders/NUMBER", undefined, 200, 200, 200],
  ["POST", "/orders/NUMBER/ship", { trackingNumber: "JNE-12345" }, 403, 204, 204],
  ["POST", "/orders/NUMBER/complete", undefined, 403, 409, 409],
  ["GET", "/products", undefined, 200, 200, 200],
  ["PATCH", "/products/ledge", { priceIdr: 1, active: true }, 403, 403, 204],
  ["POST", "/variants/NL-LDG-OAK/stock", { change: 1, reason: "Count" }, 403, 403, 204],
  ["GET", "/activity", undefined, 200, 403, 200],
  ["GET", "/reports/sales?from=2026-12-01&to=2026-12-31", undefined, 200, 403, 200],
] as const)("%s %s follows the role", async (method, path, body, viewer, staff, owner) => {
  const send = async (cookie: string) => {
    const url = "/api/admin" + path.replace("NUMBER", (await placeOrder({ pay: true })).number);
    const verb = method.toLowerCase() as "get" | "post" | "patch";
    return (await request(app)[verb](url).set("Cookie", cookie).send(body)).status;
  };
  expect(await send("")).toBe(401);
  expect(await send("noralve_admin=" + "a".repeat(43))).toBe(401);
  expect(await send(cookies.viewer)).toBe(viewer);
  expect(await send(cookies.staff)).toBe(staff);
  expect(await send(cookies.owner)).toBe(owner);
});

test("refuses changes sent by another website", async () => {
  const { number } = await placeOrder({ pay: true });
  const ship = (origin: string) =>
    as("owner")
      .post(`/orders/${number}/ship`, { trackingNumber: "JNE-12345" })
      .set("X-Forwarded-Host", "noralve.test")
      .set("Origin", origin);
  await ship("https://evil.test").expect(403);
  await ship("null").expect(403);
  await ship("https://noralve.test").expect(204);
});

test("finds orders by number and status, newest first", async () => {
  const waiting = await placeOrder();
  const paid = await placeOrder({ pay: true, name: "<script>alert(1)</script>" });
  const numbers = async (query: string) =>
    (await as("staff").get("/orders" + query).expect(200)).body.orders.map(
      (o: { number: string }) => o.number,
    );

  expect(await numbers("")).toEqual([paid.number, waiting.number]);
  expect(await numbers("?status=paid")).toEqual([paid.number]);
  expect(await numbers("?search=" + waiting.number.slice(4).toLowerCase())).toEqual([
    waiting.number,
  ]);
  expect(await numbers("?search=%25")).toEqual([]);
  expect(await numbers("?page=2")).toEqual([]);
  await as("staff").get("/orders?status=unknown").expect(400);
});

test("ships and completes an order once, and writes down who did it", async () => {
  const { number, token } = await placeOrder({ pay: true });
  const results = await Promise.all(
    ["JNE-11111", "JNE-22222"].map((trackingNumber) =>
      as("staff").post(`/orders/${number}/ship`, { trackingNumber }),
    ),
  );
  expect(results.map((r) => r.status).sort()).toEqual([204, 409]);
  await as("owner").post(`/orders/${number}/complete`).expect(204);
  await as("owner").post(`/orders/${number}/complete`).expect(409);

  const { body } = await as("staff").get(`/orders/${number}`).expect(200);
  expect(body.order).toMatchObject({
    status: "completed",
    buyerName: "Alex Linden",
    trackingNumber: expect.stringMatching(/^JNE-/),
  });
  expect(JSON.stringify(body)).not.toContain(token);
  const forBuyer = await request(app).get(`/api/orders/${token}`).expect(200);
  expect(forBuyer.body.order.trackingNumber).toBe(body.order.trackingNumber);

  const log = await as("owner").get("/activity").expect(200);
  expect(log.body.activity).toMatchObject([
    { action: "order.completed", subject: number, email: "owner@noralve.test" },
    {
      action: "order.shipped",
      subject: number,
      email: "staff@noralve.test",
      before: { status: "paid" },
      after: { status: "shipped", trackingNumber: body.order.trackingNumber },
    },
  ]);
});

test("does not ship an unpaid order", async () => {
  const { number } = await placeOrder();
  await as("owner").post(`/orders/${number}/ship`, { trackingNumber: "JNE-12345" }).expect(409);
  await as("owner").post(`/orders/NRL-UNKNOWN/complete`).expect(404);
  expect(await database.db.$count(auditLogs)).toBe(0);
});

test("changes the price and hides a product in the store", async () => {
  await as("owner").patch("/products/ledge", { priceIdr: 25_500_000, active: true }).expect(204);
  const ledge = await request(app).get("/api/products/ledge").expect(200);
  expect(ledge.body.product.priceIdr).toBe(25_500_000);

  // Saving the same values again is not a change, so it is not written down.
  await as("owner").patch("/products/ledge", { priceIdr: 25_500_000, active: true }).expect(204);
  expect(await database.db.$count(auditLogs)).toBe(1);

  await as("owner").patch("/products/ledge", { priceIdr: 25_500_000, active: false }).expect(204);
  await request(app).get("/api/products/ledge").expect(404);
  await as("owner").patch("/products/ledge", { priceIdr: 0, active: true }).expect(400);
  await as("owner").patch("/products/unknown", { priceIdr: 1, active: true }).expect(404);
});

test("adds and removes stock with a reason, never below zero", async () => {
  const adjust = (change: number, reason = "Stock count") =>
    as("owner").post("/variants/NL-LDG-OAK/stock", { change, reason });
  await Promise.all([adjust(5).expect(204), adjust(-3).expect(204), placeOrder()]);
  await adjust(-27).expect(409);
  await adjust(0).expect(400);
  await adjust(1, " ").expect(400);

  const [variant] = await database.db
    .select()
    .from(productVariants)
    .where(eq(productVariants.sku, "NL-LDG-OAK"));
  expect(variant!.stock).toBe(26);
  const logs = await database.db.select().from(auditLogs);
  expect(logs.map((l) => l.note)).toEqual(["Stock count", "Stock count"]);
});

test("hides buyer details and admin emails from visitors", async () => {
  const { number } = await placeOrder({ pay: true });
  await as("staff").post(`/orders/${number}/ship`, { trackingNumber: "JNE-12345" }).expect(204);

  const answers = await Promise.all(
    ["/orders", `/orders/${number}`, "/activity"].map((path) => as("viewer").get(path).expect(200)),
  );
  const seen = JSON.stringify(answers.map((a) => a.body));
  expect(seen).toContain(number);
  for (const secret of ["Linden", "0812", "Contoh", "10110", "staff@"])
    expect(seen).not.toContain(secret);
  expect(answers[0]!.body.orders[0].buyerName).toBe("A***");
});

test("has no visitor login unless it is turned on, and never lets a visitor become owner", async () => {
  const closed = createApp(database.db);
  await request(closed).get("/api/admin/session/visitor").expect(401);
  await request(closed).post("/api/admin/session/visitor").expect(401);

  await saveAdmin(database.db, "visitor@noralve.test", "owner");
  const res = await request(app).post("/api/admin/session/visitor").expect(204);
  cookies.viewer = res.get("Set-Cookie")![0]!.split(";")[0]!;
  expect((await as("viewer").get("/session").expect(200)).body.role).toBe("viewer");
});

test("reports what was paid for on the chosen days in Jakarta, without the buyer", async () => {
  await placeOrder();
  const paidAt = async (time: string) => {
    const { number } = await placeOrder({ pay: true });
    await database.db
      .update(orders)
      .set({ paidAt: new Date(time) })
      .where(eq(orders.number, number));
    return number;
  };
  await paidAt("2026-11-30T23:59:59+07:00");
  const first = await paidAt("2026-12-01T00:00:00+07:00");
  const last = await paidAt("2026-12-31T23:59:59+07:00");
  await paidAt("2027-01-01T00:00:00+07:00");
  // A quote, a comma and a new line must stay inside one cell.
  await database.db.update(orderItems).set({ finishName: 'Pale "oak", raw\nwood' });

  const report = (from: string, to: string) =>
    as("owner").get(`/reports/sales?from=${from}&to=${to}`);
  const res = await report("2026-12-01", "2026-12-31").expect(200);
  expect(res.get("Content-Type")).toMatch(/^text\/csv/);
  expect(res.get("Content-Disposition")).toContain("noralve-sales-2026-12-01-to-2026-12-31.csv");
  const item = 'paid,NL-LDG-OAK,Ledge,"Pale ""oak"", raw\nwood",24900000,1,24900000';
  expect(res.text.split("\r\n")).toEqual([
    "Order,Paid (WIB),Status,SKU,Product,Finish,Price,Quantity,Total",
    `${first},2026-12-01 00:00,${item}`,
    `${last},2026-12-31 23:59,${item}`,
    "",
  ]);

  await report("2026-12-31", "2026-12-01").expect(400);
  await report("2025-01-01", "2026-12-31").expect(400);
  await report("2026-02-30", "2026-12-31").expect(400);
  await report("", "").expect(400);
});

test("sums up what needs attention", async () => {
  await placeOrder();
  await placeOrder({ pay: true });
  const { number } = await placeOrder({ pay: true });
  await as("staff").post(`/orders/${number}/ship`, { trackingNumber: "JNE-12345" }).expect(204);
  await placeOrder({ pay: true });
  const [latest] = await database.db.select().from(orders).orderBy(desc(orders.id)).limit(1);
  const longAgo = new Date(Date.now() - 31 * 86_400_000);
  await database.db.update(orders).set({ paidAt: longAgo }).where(eq(orders.id, latest!.id));

  const { body } = await as("viewer").get("/summary").expect(200);
  expect(body).toEqual({
    toShip: 2,
    lowStock: [{ sku: "NL-FLD-CHK", productName: "Fold", finishName: "Chalk", stock: 0 }],
    sales: { orders: 2, totalIdr: 49_800_000 },
  });
});
