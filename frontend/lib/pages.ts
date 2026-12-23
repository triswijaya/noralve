import type { Metadata } from "next";
import { catalog, descriptions, guide, models, product } from "./catalog";

export const pages: Record<string, [string, string]> = {
  "/": [
    "Sound, given space.",
    "Explore three objects for listening in a fictional audio collection by Tristanto Wijaya.",
  ],
  "/collection": [
    "Collection",
    "Compare Ledge, Fold and Span by finish, dimensions and the way you listen.",
  ],
  "/listening-room": [
    "Listening Room",
    "Find a starting position for your seat, speaker and room.",
  ],
  "/philosophy": ["Philosophy", "Objects for listening, designed from the room inwards."],
  "/materials": [
    "Materials & Craft",
    "Study the timber rails, ceramic surfaces and graphite details across the collection.",
  ],
  "/support": [
    "Product guides",
    "Explore placement, proposed connections and care for the collection.",
  ],
  "/contact": ["Contact", "Preview a local enquiry about a Noralve object."],
  "/checkout": ["Demo checkout", "Review your selection and simulate a guest order."],
  "/order-confirmation": ["Demo receipt", "Revisit a local demo order."],
  "/project": [
    "About this concept",
    "The design decisions behind this independent portfolio project.",
  ],
  "/privacy": ["Privacy", "Manage your saved room, bag, finishes and local receipts."],
};
for (const m of models) {
  pages[product(m)] = [catalog[m].name, descriptions[m]];
  pages[guide(m)] = [catalog[m].name + " guide", catalog[m].placement];
}

export const isCheckout = (path: string) => ["/checkout", "/order-confirmation"].includes(path);

export function pageMetadata(path: string): Metadata {
  const [title, description] = pages[path];
  return { title, description, robots: { index: !isCheckout(path) } };
}
