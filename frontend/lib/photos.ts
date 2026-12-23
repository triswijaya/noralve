import { catalog, models, type Finish, type Model, type View } from "./catalog";

/** A path under public/images, without the extension. */
export type Frame = string;

const modelOf = (f: Finish) =>
  models.find((m) => catalog[m].finishes.some((x) => x.sku === f.sku))!;

export const base = (m: Model): Finish => catalog[m].finishes[0];

export const frame = (f: Finish, view: View | "macro" = "hero"): Frame =>
  `${modelOf(f)}/${f.id}-${view}`;

export function group(f: Finish): { scene: Frame; portrait?: Frame } {
  const scene = `scenes/${modelOf(f)}-${f.id}`;
  return modelOf(f) === "ledge" ? { scene, portrait: scene + "-portrait" } : { scene };
}

export function size(name: Frame) {
  if (name.endsWith("-macro")) return { width: 2000, height: 1400 };
  if (!name.startsWith("scenes/")) return { width: 1800, height: 1530 };
  if (name === "scenes/home-portrait") return { width: 941, height: 1672 };
  if (name === "scenes/garden") return { width: 1774, height: 887 };
  if (name.endsWith("-portrait") || name === "scenes/courtyard" || name.startsWith("scenes/fold"))
    return { width: 1122, height: 1402 };
  return { width: 1672, height: 941 };
}
