import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { change, clearAll, normalize, priced, read, savedOrders, saveOrder, total } from "./storage";

const available = ["NL-LDG-WNT", "NL-FLD-UMB"];
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
});
afterEach(() => {
  clearAll();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("cleans up a bag that was changed by hand", () => {
  expect(
    normalize(
      [
        { sku: "NL-LDG-WNT", qty: 6 },
        { sku: "NL-LDG-WNT", qty: 6 },
        { sku: "NL-FLD-UMB", qty: -1 },
        { sku: "NL-FLD-UMB", qty: 1.5 },
        { sku: "NL-FLD-CHK", qty: 1 },
        { sku: "UNKNOWN", qty: 1 },
        null,
      ],
      available,
    ),
  ).toEqual([{ sku: "NL-LDG-WNT", qty: 10 }]);
  expect(normalize("not a bag", available)).toEqual([]);
});

test("adds, changes and removes items", () => {
  const one = change([], { sku: "NL-LDG-WNT", qty: 1 }, available);
  const two = change(one, { sku: "NL-FLD-UMB", qty: 2 }, available);
  expect(change(two, { sku: "NL-LDG-WNT", qty: 3 }, available)).toEqual([
    { sku: "NL-LDG-WNT", qty: 3 },
    { sku: "NL-FLD-UMB", qty: 2 },
  ]);
  expect(change(two, { sku: "NL-LDG-WNT", qty: 0 }, available)).toEqual([
    { sku: "NL-FLD-UMB", qty: 2 },
  ]);
});

test("counts the total in rupiah", () => {
  const lines = priced(
    [
      { sku: "NL-LDG-WNT", qty: 1 },
      { sku: "NL-FLD-UMB", qty: 2 },
    ],
    { ledge: 24_900_000, fold: 7_900_000 },
  );
  expect(total(lines)).toBe("Rp40.700.000");
});

const order = (n: number) => ({ token: String(n).padStart(43, "a"), number: "NRL-" + n });

test("remembers the last ten orders for 30 days, each one once", () => {
  vi.useFakeTimers({ now: 0 });
  for (let n = 1; n <= 12; n++) saveOrder(order(n));
  saveOrder(order(12));
  expect(savedOrders().map((o) => o.number)).toEqual(
    [12, 11, 10, 9, 8, 7, 6, 5, 4, 3].map((n) => "NRL-" + n),
  );

  vi.setSystemTime(29 * DAY);
  saveOrder(order(13));
  vi.setSystemTime(31 * DAY);
  expect(savedOrders().map((o) => o.number)).toEqual(["NRL-13"]);
  expect(read("orders")).toHaveLength(1);
});

test("ignores saved orders with a strange link", () => {
  localStorage.setItem(
    "noralve.orders",
    JSON.stringify([{ token: "../admin", number: "NRL-1", time: Date.now() }]),
  );
  expect(savedOrders()).toEqual([]);
});

test("still works when the browser blocks storage", () => {
  const blocked = () => {
    throw new Error("Blocked");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
  saveOrder(order(1));
  expect(savedOrders()).toHaveLength(1);
});
