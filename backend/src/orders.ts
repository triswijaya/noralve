import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, asc, eq, gt, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Database } from "./db/client.js";
import { orderItems, orders, products, productVariants } from "./db/schema.js";
import { ApiError } from "./errors.js";
import { line, parse } from "./validation.js";

const PAYMENT_WINDOW_MS = 30 * 60 * 1000;
const KEEP_BUYER_MS = 30 * 24 * 60 * 60 * 1000;

const orderSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        sku: z.string().regex(/^[A-Z0-9-]{1,32}$/),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(20)
    .refine((items) => new Set(items.map((i) => i.sku)).size === items.length, "Duplicate SKU"),
  buyer: z.strictObject({
    name: line(100),
    phone: z.string().regex(/^(\+62|0)8\d{7,11}$/, "Must be an Indonesian mobile number"),
    address: line(300),
    city: line(100),
    postalCode: z.string().regex(/^\d{5}$/, "Must be 5 digits"),
  }),
  // What the buyer saw. Only compared, never used as the price.
  expectedTotalIdr: z.number().int().positive(),
});

type OrderInput = z.infer<typeof orderSchema>;

function orderNumber() {
  // No 0, 1, I or O, so it can be read out loud.
  const letters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return "NRL-" + Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join("");
}

async function createOrder(db: Database, idempotencyKey: string, input: OrderInput) {
  const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");

  return db.transaction(async (tx) => {
    // Requests with the same key wait for each other, so a double click creates one order.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${idempotencyKey}, 0))`);
    const [existing] = await tx
      .select({
        token: orders.publicToken,
        number: orders.number,
        requestHash: orders.requestHash,
      })
      .from(orders)
      .where(eq(orders.idempotencyKey, idempotencyKey));
    if (existing) {
      if (existing.requestHash !== requestHash)
        throw new ApiError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This key was already used for another order",
        );
      return { token: existing.token, number: existing.number, created: false };
    }

    // Lock the stock, always in the same order so two orders cannot block each other forever.
    const rows = await tx
      .select({ product: products, variant: productVariants })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(
        inArray(
          productVariants.sku,
          input.items.map((i) => i.sku),
        ),
      )
      .orderBy(asc(productVariants.id))
      .for("update", { of: productVariants });

    const unavailable: string[] = [];
    const lines = input.items.flatMap(({ sku, quantity }) => {
      const row = rows.find((r) => r.variant.sku === sku);
      if (row?.product.active && row.variant.stock >= quantity) return [{ ...row, quantity }];
      unavailable.push(sku);
      return [];
    });
    if (unavailable.length)
      throw new ApiError(409, "OUT_OF_STOCK", "Some items are not available in this quantity", {
        skus: unavailable,
      });

    const totalIdr = lines.reduce((sum, l) => sum + l.product.priceIdr * l.quantity, 0);
    if (totalIdr !== input.expectedTotalIdr)
      throw new ApiError(409, "PRICE_CHANGED", "The total has changed", { totalIdr });

    for (const { variant, quantity } of lines)
      await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} - ${quantity}` })
        .where(eq(productVariants.id, variant.id));

    const token = randomBytes(32).toString("base64url");
    const number = orderNumber();
    const { name, phone, ...address } = input.buyer;
    const [order] = await tx
      .insert(orders)
      .values({
        number,
        publicToken: token,
        buyerName: name,
        buyerPhone: phone,
        ...address,
        totalIdr,
        idempotencyKey,
        requestHash,
        expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MS),
      })
      .returning({ id: orders.id });
    await tx.insert(orderItems).values(
      lines.map(({ product, variant, quantity }) => ({
        orderId: order!.id,
        variantId: variant.id,
        sku: variant.sku,
        productName: product.name,
        finishName: variant.finishName,
        unitPriceIdr: product.priceIdr,
        quantity,
      })),
    );
    return { token, number, created: true };
  });
}

async function findOrder(db: Database, token: string) {
  // The buyer's name and address are left out. The page does not need them.
  const [order] = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      totalIdr: orders.totalIdr,
      createdAt: orders.createdAt,
      expiresAt: orders.expiresAt,
      trackingNumber: orders.trackingNumber,
    })
    .from(orders)
    .where(eq(orders.publicToken, token));
  if (!order) return null;

  const { id, ...details } = order;
  const items = await db
    .select({
      sku: orderItems.sku,
      productName: orderItems.productName,
      finishName: orderItems.finishName,
      unitPriceIdr: orderItems.unitPriceIdr,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, id))
    .orderBy(asc(orderItems.id));
  return { ...details, items };
}

async function payOrder(db: Database, token: string) {
  const now = new Date();
  const [paid] = await db
    .update(orders)
    .set({ status: "paid", paidAt: now })
    .where(
      and(
        eq(orders.publicToken, token),
        eq(orders.status, "pending_payment"),
        gt(orders.expiresAt, now),
      ),
    )
    .returning({ id: orders.id });
  if (paid) return;

  const [order] = await db
    .select({ paidAt: orders.paidAt })
    .from(orders)
    .where(eq(orders.publicToken, token));
  if (!order) throw new ApiError(404, "NOT_FOUND", "Not found");
  // Paying twice is fine, the second time changes nothing.
  if (!order.paidAt) throw new ApiError(409, "ORDER_CLOSED", "This order can no longer be paid");
}

/** Closes an unpaid order and puts its stock back. Returns false when it was paid or closed before. */
function closeOrder(db: Database, id: number, status: "expired" | "cancelled") {
  return db.transaction(async (tx) => {
    const [closed] = await tx
      .update(orders)
      .set({ status })
      .where(and(eq(orders.id, id), eq(orders.status, "pending_payment")))
      .returning({ id: orders.id });
    if (!closed) return false;

    // Same order as createOrder, so the two cannot block each other forever.
    const items = await tx
      .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
      .from(orderItems)
      .where(eq(orderItems.orderId, id))
      .orderBy(asc(orderItems.variantId));
    for (const { variantId, quantity } of items)
      await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${quantity}` })
        .where(eq(productVariants.id, variantId));
    return true;
  });
}

async function cancelOrder(db: Database, token: string) {
  const find = () =>
    db
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.publicToken, token));
  const [order] = await find();
  if (!order) throw new ApiError(404, "NOT_FOUND", "Not found");
  if (await closeOrder(db, order.id, "cancelled")) return;

  // Cancelling twice is fine, the second time changes nothing.
  const [now] = await find();
  if (now?.status !== "cancelled")
    throw new ApiError(409, "ORDER_CLOSED", "This order can no longer be cancelled");
}

/** Closes orders that were not paid in time. */
export async function expireOrders(db: Database) {
  const overdue = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "pending_payment"), lte(orders.expiresAt, new Date())));
  for (const { id } of overdue) await closeOrder(db, id, "expired");
}

/** Removes who bought what after 30 days. The items and the total stay for the reports. */
export async function removeOldBuyers(db: Database) {
  await db
    .update(orders)
    // The hash is made from the buyer's details, so it goes too.
    .set({
      buyerName: null,
      buyerPhone: null,
      address: null,
      city: null,
      postalCode: null,
      requestHash: "",
    })
    .where(
      and(
        isNotNull(orders.buyerName),
        lte(orders.createdAt, new Date(Date.now() - KEEP_BUYER_MS)),
      ),
    );
}

const isToken = (value: string) => /^[\w-]{43}$/.test(value);

export function orderRoutes(db: Database, paymentProvider?: "simulated") {
  const router = Router();

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // Orders hold stock, so one visitor cannot place too many. Rejected orders do not count.
  const orderLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipFailedRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, "RATE_LIMITED", "Too many orders, please try again later")),
  });

  router.post("/", orderLimit, async (req, res) => {
    const key = z.uuid().safeParse(req.get("Idempotency-Key"));
    if (!key.success)
      throw new ApiError(400, "VALIDATION_FAILED", "The Idempotency-Key header must be a UUID");
    const { created, ...order } = await createOrder(db, key.data, parse(orderSchema, req.body));
    res.status(created ? 201 : 200).json(order);
  });

  router.get("/:token", async (req, res, next) => {
    if (!isToken(req.params.token)) return next();
    const order = await findOrder(db, req.params.token);
    if (!order) return next();
    res.json({ order });
  });

  router.post("/:token/cancel", async (req, res, next) => {
    if (!isToken(req.params.token)) return next();
    await cancelOrder(db, req.params.token);
    res.status(204).end();
  });

  if (paymentProvider === "simulated")
    router.post("/:token/simulated-payment", async (req, res, next) => {
      if (!isToken(req.params.token)) return next();
      await payOrder(db, req.params.token);
      res.status(204).end();
    });

  return router;
}
