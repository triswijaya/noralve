import { catalog, money, type Model } from "./catalog";
import type { Offers } from "./offers";

export const intents = {
  ambient: "Everyday listening",
  focused: "Focused stereo",
  portable: "Moving between rooms",
  cinema: "TV & cinema",
};
export const fields = {
  width: ["Room width (m)", 2, 12],
  depth: ["Room depth (m)", 2, 15],
  seat: ["Seat from front wall (m)", 0.8, 14.7],
  budget: ["Budget (Rp)", 0, 300_000_000],
} as const;
export const budgetStep = 100_000;
export type Field = keyof typeof fields;
export type Space = Record<Field, number> & {
  intent: keyof typeof intents;
  earc: boolean;
  finish: "any" | "warm" | "pale";
};
export const example: Space = {
  width: 4.2,
  depth: 5,
  seat: 2.7,
  budget: 26_000_000,
  intent: "ambient",
  earc: false,
  finish: "any",
};
export function errors(s: Space) {
  const result: Partial<Record<keyof Space, string>> = {};
  if (
    !s ||
    typeof s.intent !== "string" ||
    !Object.hasOwn(intents, s.intent) ||
    typeof s.earc !== "boolean" ||
    !["any", "warm", "pale"].includes(s.finish)
  )
    return { intent: "Choose a listening style and finish." };
  for (const k of Object.keys(fields) as Field[]) {
    const [, min, max] = fields[k],
      show = (n: number) => (k === "budget" ? money(n) : n.toLocaleString("en-US"));
    if (!Number.isFinite(s[k]) || s[k] < min || s[k] > max)
      result[k] =
        "Enter a value between " +
        show(min) +
        " and " +
        show(max) +
        ".";
    else if (!Number.isInteger(k === "budget" ? s[k] / budgetStep : s[k] * 10))
      result[k] = "Use steps of " + (k === "budget" ? money(budgetStep) : "0.1 m") + ".";
  }
  if (!result.seat && s.seat > s.depth - 0.3 + 1e-8)
    result.seat = "Leave at least 0.3 m behind your seat.";
  return result;
}
/** Where the speakers go, in metres from the left and front walls. */
export function place(m: Model, s: Space) {
  const center = s.width / 2,
    sep = Math.min(2 * (s.seat - 0.48) * Math.tan(Math.PI / 6), s.width - 0.96);
  const points =
    m === "span"
      ? [
          [center - sep / 2, 0.48],
          [center + sep / 2, 0.48],
        ]
      : [[center, m === "ledge" ? 0.35 : Math.max(0.4, s.seat - 0.75)]];
  return { sep, points };
}
export function recommend(s: Space, { prices, available }: Offers) {
  if (Object.keys(errors(s)).length) throw new Error("Invalid room");
  const { sep } = place("span", s),
    fits = sep >= 1 && s.depth >= 2.8;
  const tv = s.intent === "cinema";
  const ranked: Model[] = tv
    ? ["span"]
    : s.intent === "portable"
      ? ["fold"]
      : s.intent === "focused"
        ? ["span", "ledge", "fold"]
        : s.seat <= 2.2
          ? ["ledge", "fold", "span"]
          : ["ledge", "span", "fold"];
  const warnings: string[] = [];
  if (tv && !s.earc) warnings.push("Span requires a television with HDMI eARC.");
  if (!fits && (tv || s.intent === "focused"))
    warnings.push(
      "Span needs room depth of at least 2.8 m and space for 1 m between speakers. Check your seat distance.",
    );
  const candidates = ranked
    .filter((m) => m !== "span" || (fits && (!tv || s.earc)))
    .filter((m) => prices[m] && catalog[m].finishes.some((f) => available.includes(f.sku)));
  const m = candidates.find((m) => prices[m]! <= s.budget);
  if (!m)
    return {
      warnings,
      minimum: candidates.length ? Math.min(...candidates.map((k) => prices[k]!)) : 0,
    };
  const p = catalog[m],
    preferred = p.finishes.find((x) => ["oak", "chalk"].includes(x.id) === (s.finish === "pale"))!;
  const f = available.includes(preferred.sku)
    ? preferred
    : p.finishes.find((x) => available.includes(x.sku))!;
  if (f !== preferred)
    warnings.push(preferred.name + " is unavailable. Showing " + f.name + " instead.");
  if (s.intent === "focused" && m !== "span")
    warnings.push(
      "A single-speaker alternative. The stereo pair falls outside your room or budget.",
    );
  const angle = Math.round((2 * Math.atan(sep / 2 / (s.seat - 0.48)) * 180) / Math.PI);
  if (m === "span" && angle < 55)
    warnings.push(
      "The room width narrows the stereo angle below 55°. Treat this as a starting point.",
    );
  const reasons = {
    span: [
      tv
        ? "The primary cabinet proposes HDMI eARC for your television."
        : "Two cabinets suit a fixed stereo seat.",
      "Start about " + sep.toFixed(1) + " m apart, at an included angle of " + angle + "°.",
    ],
    ledge: [
      "A single mains-powered cabinet gives the room a permanent listening point.",
      "Start on an open sideboard facing your seat.",
    ],
    fold: [
      "The proposed battery lets Fold move with you.",
      "Try a tabletop close to your seat, within easy reach.",
    ],
  }[m];
  return { m, p, f, price: prices[m]!, points: place(m, s).points, reasons, warnings };
}
