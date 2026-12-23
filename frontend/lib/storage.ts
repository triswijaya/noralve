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
export type Receipt = { id: string; time: number; lines: Line[] };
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

export function receipts(): Receipt[] {
  const data = read("orders"),
    now = Date.now();
  const valid = Array.isArray(data)
    ? data
        .filter(
          (r) =>
            /^NL-DEMO-[A-F0-9]{12}$/.test(r?.id) &&
            Number.isInteger(r.time) &&
            r.time <= now &&
            now - r.time < 30 * 86400000 &&
            Array.isArray(r.lines) &&
            r.lines.length > 0 &&
            r.lines.every(
              (l: Line) =>
                l &&
                skus.get(l.sku)?.m === l.model &&
                models.includes(l.model) &&
                Number.isSafeInteger(l.qty) &&
                l.qty > 0 &&
                l.qty <= maxPerItem &&
                Number.isSafeInteger(l.price) &&
                l.price > 0 &&
                typeof l.name === "string" &&
                typeof l.finish === "string",
            ),
        )
        .slice(0, 10)
    : [];
  if (data && JSON.stringify(valid) !== JSON.stringify(data)) write("orders", valid);
  return valid;
}
export function complete(cart: Item[], prices: Offers["prices"]) {
  const id =
    "NL-DEMO-" +
    Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  const receipt = { id, time: Date.now(), lines: priced(cart, prices) };
  write("orders", [receipt, ...receipts()].slice(0, 10));
  write("bag", []);
  return id;
}
