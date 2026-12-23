import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createApp } from "../src/app.js";
import { connect } from "../src/db/client.js";
import { products, productVariants } from "../src/db/schema.js";
import { seed } from "../src/db/seed.js";

let container: StartedPostgreSqlContainer;
let connection: ReturnType<typeof connect>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:17").start();
  connection = connect(container.getConnectionUri());
  await migrate(connection.db, { migrationsFolder: "drizzle" });
  app = createApp(connection.db);
}, 120_000);

afterAll(async () => {
  await connection?.close();
  await container?.stop();
});

beforeEach(async () => {
  await connection.db.delete(productVariants);
  await connection.db.delete(products);
  await seed(connection.db);
});

test("lists products with prices from the database", async () => {
  await connection.db
    .update(products)
    .set({ priceIdr: 25_500_000 })
    .where(eq(products.slug, "ledge"));

  const res = await request(app).get("/api/products").expect(200);

  expect(res.body.products.map((p: { slug: string }) => p.slug)).toEqual(["ledge", "fold", "span"]);
  expect(res.body.products[0].priceIdr).toBe(25_500_000);
});

test("shows a sold out finish as unavailable and keeps stock counts private", async () => {
  const res = await request(app).get("/api/products/fold").expect(200);

  expect(res.body.product.variants).toEqual([
    { sku: "NL-FLD-UMB", finishCode: "umber", finishName: "Burnt umber", available: true },
    { sku: "NL-FLD-CHK", finishCode: "chalk", finishName: "Chalk", available: false },
  ]);
});

test("hides inactive products", async () => {
  await connection.db.update(products).set({ active: false }).where(eq(products.slug, "span"));

  const list = await request(app).get("/api/products").expect(200);
  expect(list.body.products).toHaveLength(2);
  await request(app).get("/api/products/span").expect(404);
});

test("answers unknown and malformed paths with JSON errors", async () => {
  const unknown = await request(app).get("/api/products/' or 1=1 --").expect(404);
  expect(unknown.body.code).toBe("NOT_FOUND");
  const malformed = await request(app).get("/api/products/%E0%A4%A").expect(400);
  expect(malformed.body).toEqual({ code: "BAD_REQUEST", message: "Invalid request" });
});

test("seeding again keeps changed prices and stock", async () => {
  await connection.db.update(products).set({ priceIdr: 1 }).where(eq(products.slug, "fold"));
  await connection.db.update(productVariants).set({ stock: 3 });

  await seed(connection.db);

  const [fold] = await connection.db.select().from(products).where(eq(products.slug, "fold"));
  const variants = await connection.db.select().from(productVariants);
  expect(fold?.priceIdr).toBe(1);
  expect(variants.map((v) => v.stock)).toEqual([3, 3, 3, 3, 3, 3]);
});

test("the database rejects negative stock and free products", async () => {
  await expect(connection.db.update(productVariants).set({ stock: -1 })).rejects.toThrow();
  await expect(connection.db.update(products).set({ priceIdr: 0 })).rejects.toThrow();
});

test("reports not ready when the database is gone, but stays alive", async () => {
  const other = connect(container.getConnectionUri());
  const offline = createApp(other.db);
  await request(offline).get("/api/ready").expect(200);
  await other.close();

  const res = await request(offline).get("/api/ready").expect(503);
  expect(res.body.code).toBe("DATABASE_UNAVAILABLE");
  await request(offline).get("/api/health").expect(200);
});
