import { catalog, models, money, type Finish, type Model } from "./catalog";
import type { Offers } from "./offers";

export const maxPerItem = 10;
export type Item = { sku: string; qty: number };
export type Line = Item & {
  name: string;
  finish: string;
  price: number;
  model: Model;
};
export type SavedOrder = { token: string; number: string; time: number };
export const skus = new Map<string, { m: Model; f: Finish }>();
for (const m of models) for (const f of catalog[m].finishes) skus.set(f.sku, { m, f });
export function normalize(raw: unknown, available: string[]): Item[] {
  const counts = new Map<string, number>();
  if (Array.isArray(raw))
    for (const item of raw) {
      if (available.includes(item?.sku) && Number.isSafeInteger(item.qty) && item.qty > 0)
        counts.set(item.sku, Math.min(maxPerItem, (counts.get(item.sku) || 0) + item.qty));
    }
  return [...counts].map(([sku, qty]) => ({ sku, qty }));
}
export function priced(items: Item[], prices: Offers["prices"]): Line[] {
  return items.map((item) => {
    const { m, f } = skus.get(item.sku)!;
    return {
      ...item,
      model: m,
      name: catalog[m].name,
      finish: f.name,
      price: prices[m]!,
    };
  });
}
export function change(items: Item[], action: Item[] | Item, available: string[]) {
  if (Array.isArray(action)) return normalize(action, available);
  return normalize(
    items.some((i) => i.sku === action.sku)
      ? items.map((i) => (i.sku === action.sku ? action : i))
      : [...items, action],
    available,
  );
}
export const total = (lines: Line[]) => money(lines.reduce((s, l) => s + l.qty * l.price, 0));

const keys = ["bag", "room", "orders", ...models];
const prefix = "noralve.";
// Used when the browser blocks storage, so the bag still works for the visit.
const memory = new Map<string, string>();

export function read(key: string) {
  let data = memory.get(key);
  try {
    data = localStorage.getItem(prefix + key) ?? data;
  } catch {}
  try {
    return JSON.parse(data || "null");
  } catch {
    return null;
  }
}

/** Returns false when the value could only be kept for this visit. */
export function write(key: string, value: unknown) {
  const data = JSON.stringify(value);
  try {
    localStorage.setItem(prefix + key, data);
    memory.delete(key);
    return true;
  } catch {
    memory.set(key, data);
    return false;
  }
}

export function clearAll() {
  memory.clear();
  try {
    keys.forEach((k) => localStorage.removeItem(prefix + k));
    return true;
  } catch {
    return false;
  }
}

/** Links to orders placed in this browser, up to ten from the last 30 days. */
export function savedOrders(): SavedOrder[] {
  const data = read("orders"),
    now = Date.now();
  const valid = Array.isArray(data)
    ? data
        .filter(
          (o) =>
            /^[\w-]{43}$/.test(o?.token) &&
            typeof o.number === "string" &&
            Number.isInteger(o.time) &&
            now - o.time < 30 * 86400000,
        )
        .slice(0, 10)
    : [];
  if (data && JSON.stringify(valid) !== JSON.stringify(data)) write("orders", valid);
  return valid;
}
export function saveOrder({ token, number }: { token: string; number: string }) {
  const others = savedOrders().filter((o) => o.token !== token);
  write("orders", [{ token, number, time: Date.now() }, ...others].slice(0, 10));
}
