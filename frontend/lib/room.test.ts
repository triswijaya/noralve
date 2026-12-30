import { expect, test } from "vitest";
import type { Offers } from "./offers";
import { errors, example, place, recommend, type Space } from "./room";

const offers: Offers = {
  prices: { ledge: 24_900_000, fold: 7_900_000, span: 69_900_000 },
  available: ["NL-LDG-WNT", "NL-LDG-OAK", "NL-FLD-UMB", "NL-SPN-WNT", "NL-SPN-OAK"],
};
const room = (changes: Partial<Space>): Space => ({ ...example, ...changes });

test("suggests Ledge for the example room", () => {
  const result = recommend(example, offers);
  expect(result).toMatchObject({ m: "ledge", price: 24_900_000, warnings: [] });
});

test("never suggests something above the budget", () => {
  expect(recommend(room({ budget: 10_000_000 }), offers).m).toBe("fold");
  expect(recommend(room({ budget: 5_000_000 }), offers)).toEqual({
    warnings: [],
    minimum: 7_900_000,
  });
});

test("suggests Span for a television only when it has HDMI eARC", () => {
  const cinema = room({ intent: "cinema", budget: 100_000_000 });
  expect(recommend({ ...cinema, earc: true }, offers).m).toBe("span");

  const without = recommend(cinema, offers);
  expect(without.m).toBeUndefined();
  expect(without.warnings).toEqual(["Span requires a television with HDMI eARC."]);
});

test("suggests Span only when the room is deep enough", () => {
  const focused = room({ intent: "focused", budget: 100_000_000 });
  expect(recommend(focused, offers).m).toBe("span");

  const shallow = recommend({ ...focused, depth: 2.5, seat: 2 }, offers);
  expect(shallow.m).toBe("ledge");
  expect(shallow.warnings).toHaveLength(2);
});

test("shows another finish when the preferred one is sold out", () => {
  const pale = room({ intent: "portable", finish: "pale" });
  const result = recommend(pale, offers);
  expect(result.f?.sku).toBe("NL-FLD-UMB");
  expect(result.warnings).toEqual(["Chalk is unavailable. Showing Burnt umber instead."]);
});

test("skips products that are sold out or not for sale", () => {
  const noLedge = { ...offers, prices: { ...offers.prices, ledge: undefined } };
  expect(recommend(example, noLedge).m).toBe("fold");
  expect(recommend(example, { ...offers, available: [] }).minimum).toBe(0);
});

test("keeps the speakers inside the room, the same distance from the middle", () => {
  for (const width of [2, 4.2, 12]) {
    const [left, right] = place("span", room({ width })).points;
    expect(left[0]).toBeGreaterThanOrEqual(0.48 - 1e-9);
    expect(left[0] + right[0]).toBeCloseTo(width);
  }
});

test("explains what is wrong with a room", () => {
  expect(errors(example)).toEqual({});
  expect(errors(room({ width: 1 })).width).toBe("Enter a value between 2 and 12.");
  expect(errors(room({ depth: 3, seat: 2.9 })).seat).toBe(
    "Leave at least 0.3 m behind your seat.",
  );
  expect(errors(room({ budget: 26_000_001 })).budget).toBe("Use steps of Rp100.000.");
  expect(errors(room({ width: Number.NaN })).width).toBeDefined();
});
