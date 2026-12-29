import { apiUrl } from "./api";
import { skus, type Line } from "./storage";

export type OrderStatus =
  "pending_payment" | "paid" | "expired" | "cancelled" | "shipped" | "completed";

export type OrderItem = {
  sku: string;
  productName: string;
  finishName: string;
  unitPriceIdr: number;
  quantity: number;
};

type ApiOrder = {
  number: string;
  status: OrderStatus;
  expiresAt: string;
  trackingNumber: string | null;
  items: OrderItem[];
};

export const wib = (time: string | Date) =>
  new Date(time).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }) + " WIB";

export async function getOrder(token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const res = await fetch(apiUrl() + "/api/orders/" + token, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("The orders API answered with status " + res.status);
  const { order } = (await res.json()) as { order: ApiOrder };

  const expiresAt = new Date(order.expiresAt);
  // The API closes late orders once a minute, so the deadline can pass a little earlier.
  const late = order.status === "pending_payment" && expiresAt <= new Date();
  const status: OrderStatus = late ? "expired" : order.status;
  const lines: Line[] = order.items.map((item) => ({
    sku: item.sku,
    qty: item.quantity,
    name: item.productName,
    finish: item.finishName,
    price: item.unitPriceIdr,
    model: skus.get(item.sku)!.m,
  }));
  return { number: order.number, status, expiresAt, lines, trackingNumber: order.trackingNumber };
}
