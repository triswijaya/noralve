import { and, asc, count, desc, eq, gte, lte, sql, sum } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { requireAdmin, sessionRoutes, type Admin } from "./admin-session.js";
import type { Database } from "./db/client.js";
import {
  adminUsers,
  auditLogs,
  orderItems,
  orders,
  orderStatus,
  products,
  productVariants,
} from "./db/schema.js";
import { ApiError } from "./errors.js";
import { salesQuery, salesReport } from "./sales-report.js";
import { line, parse } from "./validation.js";

const PAGE_SIZE = 20;
const LOW_STOCK = 5;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const orderQuery = z.strictObject({
  status: z.enum(orderStatus.enumValues).optional(),
  search: line(20).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
const shipSchema = z.strictObject({
  trackingNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{5,40}$/, "Must be 5 to 40 letters, numbers or dashes"),
});
const productSchema = z.strictObject({
  priceIdr: z.number().int().min(1).max(1_000_000_000),
  active: z.boolean(),
});
// A difference instead of a new total, so orders that come in meanwhile are not lost.
const stockSchema = z.strictObject({
  change: z
    .number()
    .int()
    .min(-10_000)
    .max(10_000)
    .refine((n) => n !== 0, "Must not be zero"),
  reason: line(200),
});

const notFound = () => new ApiError(404, "NOT_FOUND", "Not found");

/** Keeps the first letter, so a viewer can still tell rows apart. */
const mask = (text: string | null) => text && [...text][0] + "***";

type OrderStatus = (typeof orderStatus.enumValues)[number];

export function adminRoutes(db: Database, secureCookie: boolean, visitorLogin: boolean) {
  const router = Router();
  const owner = requireAdmin(db, "owner");
  const staff = requireAdmin(db, "owner", "staff");

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    // Browsers send Origin with every change, so another site cannot use the admin's login.
    const origin = req.get("Origin");
    if (req.method !== "GET" && origin && URL.parse(origin)?.host !== req.host)
      throw new ApiError(403, "FORBIDDEN", "This request came from another site");
    next();
  });

  router.use("/session", sessionRoutes(db, secureCookie, visitorLogin));
  router.use(requireAdmin(db));

  router.get("/summary", async (_req, res) => {
    const toShip = await db.$count(orders, eq(orders.status, "paid"));
    const lowStock = await db
      .select({
        sku: productVariants.sku,
        productName: products.name,
        finishName: productVariants.finishName,
        stock: productVariants.stock,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.active, true), lte(productVariants.stock, LOW_STOCK)))
      .orderBy(asc(productVariants.stock), asc(productVariants.id));
    const [sales] = await db
      .select({ orders: count(), totalIdr: sum(orders.totalIdr).mapWith(Number) })
      .from(orders)
      .where(gte(orders.paidAt, new Date(Date.now() - THIRTY_DAYS_MS)));
    res.json({
      toShip,
      lowStock,
      sales: { orders: sales!.orders, totalIdr: sales!.totalIdr ?? 0 },
    });
  });

  router.get("/orders", async (req, res) => {
    const { status, search, page } = parse(orderQuery, req.query);
    const rows = await db
      .select({
        number: orders.number,
        status: orders.status,
        buyerName: orders.buyerName,
        city: orders.city,
        totalIdr: orders.totalIdr,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(
        and(
          status ? eq(orders.status, status) : undefined,
          search ? sql`strpos(${orders.number}, ${search.toUpperCase()}) > 0` : undefined,
        ),
      )
      .orderBy(desc(orders.id))
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE);
    const viewer = res.locals.admin.role === "viewer";
    res.json({
      orders: rows
        .slice(0, PAGE_SIZE)
        .map((o) => (viewer ? { ...o, buyerName: mask(o.buyerName) } : o)),
      hasMore: rows.length > PAGE_SIZE,
    });
  });

  router.get("/orders/:number", async (req, res) => {
    const [row] = await db
      .select()
      .from(orders)
      .where(eq(orders.number, parse(line(20), req.params.number)));
    if (!row) throw notFound();
    const items = await db
      .select({
        sku: orderItems.sku,
        productName: orderItems.productName,
        finishName: orderItems.finishName,
        unitPriceIdr: orderItems.unitPriceIdr,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, row.id))
      .orderBy(asc(orderItems.id));
    const { id, publicToken, idempotencyKey, requestHash, ...order } = row;
    if (res.locals.admin.role === "viewer")
      for (const key of ["buyerName", "buyerPhone", "address", "postalCode"] as const)
        order[key] = mask(order[key]);
    res.json({ order: { ...order, items } });
  });

  // Moves an order one step, only when it is in the status before that step.
  async function moveOrder(
    admin: Admin,
    number: string,
    from: OrderStatus,
    change: { status: OrderStatus; trackingNumber?: string },
  ) {
    await db.transaction(async (tx) => {
      const [moved] = await tx
        .update(orders)
        .set(change)
        .where(and(eq(orders.number, number), eq(orders.status, from)))
        .returning({ id: orders.id });
      if (!moved) {
        if (!(await tx.$count(orders, eq(orders.number, number)))) throw notFound();
        throw new ApiError(409, "INVALID_TRANSITION", "The status of this order has changed");
      }
      await tx.insert(auditLogs).values({
        adminUserId: admin.id,
        action: "order." + change.status,
        subject: number,
        before: { status: from },
        after: change,
      });
    });
  }

  router.post("/orders/:number/ship", staff, async (req, res) => {
    const { trackingNumber } = parse(shipSchema, req.body);
    await moveOrder(res.locals.admin, parse(line(20), req.params.number), "paid", {
      status: "shipped",
      trackingNumber,
    });
    res.status(204).end();
  });

  router.post("/orders/:number/complete", staff, async (req, res) => {
    await moveOrder(res.locals.admin, parse(line(20), req.params.number), "shipped", {
      status: "completed",
    });
    res.status(204).end();
  });

  router.get("/products", async (_req, res) => {
    const rows = await db.select().from(products).orderBy(asc(products.id));
    const variants = await db.select().from(productVariants).orderBy(asc(productVariants.id));
    res.json({
      products: rows.map(({ id, ...product }) => ({
        ...product,
        variants: variants
          .filter((v) => v.productId === id)
          .map(({ sku, finishName, stock }) => ({ sku, finishName, stock })),
      })),
    });
  });

  router.patch("/products/:slug", owner, async (req, res) => {
    const slug = parse(line(50), req.params.slug);
    const after = parse(productSchema, req.body);
    await db.transaction(async (tx) => {
      const [before] = await tx
        .select({ priceIdr: products.priceIdr, active: products.active })
        .from(products)
        .where(eq(products.slug, slug))
        .for("update");
      if (!before) throw notFound();
      if (before.priceIdr === after.priceIdr && before.active === after.active) return;
      await tx.update(products).set(after).where(eq(products.slug, slug));
      await tx.insert(auditLogs).values({
        adminUserId: res.locals.admin.id,
        action: "product.updated",
        subject: slug,
        before,
        after,
      });
    });
    res.status(204).end();
  });

  router.post("/variants/:sku/stock", owner, async (req, res) => {
    const sku = parse(line(32), req.params.sku);
    const { change, reason } = parse(stockSchema, req.body);
    await db.transaction(async (tx) => {
      const [variant] = await tx
        .select({ stock: productVariants.stock })
        .from(productVariants)
        .where(eq(productVariants.sku, sku))
        .for("update");
      if (!variant) throw notFound();
      const stock = variant.stock + change;
      if (stock < 0)
        throw new ApiError(409, "OUT_OF_STOCK", `Only ${variant.stock} left, stock cannot go below 0`);
      await tx.update(productVariants).set({ stock }).where(eq(productVariants.sku, sku));
      await tx.insert(auditLogs).values({
        adminUserId: res.locals.admin.id,
        action: "stock.adjusted",
        subject: sku,
        before: variant,
        after: { stock },
        note: reason,
      });
    });
    res.status(204).end();
  });

  router.get("/reports/sales", requireAdmin(db, "owner", "viewer"), async (req, res) => {
    const days = parse(salesQuery, req.query);
    res
      .attachment(`noralve-sales-${days.from}-to-${days.to}.csv`)
      .send(await salesReport(db, days));
  });

  router.get("/activity", requireAdmin(db, "owner", "viewer"), async (_req, res) => {
    const activity = await db
      .select({
        id: auditLogs.id,
        email: adminUsers.email,
        action: auditLogs.action,
        subject: auditLogs.subject,
        before: auditLogs.before,
        after: auditLogs.after,
        note: auditLogs.note,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(adminUsers, eq(adminUsers.id, auditLogs.adminUserId))
      .orderBy(desc(auditLogs.id))
      .limit(100);
    const viewer = res.locals.admin.role === "viewer";
    res.json({
      activity: viewer ? activity.map((a) => ({ ...a, email: mask(a.email) })) : activity,
    });
  });

  return router;
}
