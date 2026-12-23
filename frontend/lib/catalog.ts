import catalog from "./catalog.json";
export type Model = keyof typeof catalog;
export type Finish = (typeof catalog.ledge.finishes)[number];
export const models = Object.keys(catalog) as Model[];
export { catalog };
export const money = (cents: number) => "$" + (cents / 100).toLocaleString("en-US");
export const angles = {
  hero: "Perspective",
  front: "Front",
  rear: "Rear",
  controls: "Controls",
};
export type View = keyof typeof angles;
export const views = Object.keys(angles) as View[];
export const descriptions = {
  ledge:
    "A wireless speaker for the shelf or sideboard. Twenty-four timber rails frame a single concept enclosure.",
  fold: "A battery speaker for the bedside, the kitchen sill and the short walk between them. Just 164 mm wide.",
  span: "A stereo pair for a favourite seat. The primary cabinet proposes an HDMI eARC connection for a compatible television.",
};
export const intent = { ledge: "ambient", fold: "portable", span: "focused" };
export const widths = { ledge: 430, fold: 164, span: 228 };
export const categories = {
  all: "All",
  shelf: "Shelf & sideboard",
  portable: "Portable",
  stereo: "Stereo",
};
export const category = { ledge: "shelf", fold: "portable", span: "stereo" };
export const product = (m: Model, f?: string, v?: string) =>
  "/products/" + m + (f ? "?finish=" + f + (v ? "&view=" + v : "") : "");
export const guide = (m: Model) => "/support/" + m;
export const room = (use: string) => "/listening-room?intent=" + use + "#room-form";
export const isModel = (value: string): value is Model => (models as string[]).includes(value);
