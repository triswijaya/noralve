import { and, asc, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./db/client.js";
import { orderItems, orders } from "./db/schema.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The first moment of a day in Jakarta. */
const startOf = (day: string) => new Date(day + "T00:00:00+07:00").getTime();

export const salesQuery = z
  .strictObject({ from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => from <= to, "The last day must not be before the first day")
  .refine(({ from, to }) => startOf(to) - startOf(from) <= 366 * DAY_MS, "Choose at most one year");

// For example 2026-12-30 10:41, which spreadsheets read as a date.
const wib = (time: Date) =>
  time.toLocaleString("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });

const cell = (value: string | number) =>
  /[",\r\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : value;

/** Every item paid for in these days as CSV. Who bought it is left out on purpose. */
export async function salesReport(db: Database, { from, to }: z.infer<typeof salesQuery>) {
  const rows = await db
    .select({ order: orders, item: orderItems })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        gte(orders.paidAt, new Date(startOf(from))),
        lt(orders.paidAt, new Date(startOf(to) + DAY_MS)),
      ),
    )
    .orderBy(asc(orders.paidAt), asc(orderItems.id));

  return [
    ["Order", "Paid (WIB)", "Status", "SKU", "Product", "Finish", "Price", "Quantity", "Total"],
    ...rows.map(({ order, item }) => [
      order.number,
      wib(order.paidAt!),
      order.status,
      item.sku,
      item.productName,
      item.finishName,
      item.unitPriceIdr,
      item.quantity,
      item.unitPriceIdr * item.quantity,
    ]),
  ]
    .map((row) => row.map(cell).join(",") + "\r\n")
    .join("");
}
