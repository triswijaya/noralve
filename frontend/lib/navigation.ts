import { catalog, models, product } from "./catalog";

export const collection = [
  ["All objects", "/collection"],
  ...models.map((m) => [catalog[m].name, product(m)]),
  ["Compare models", "/collection#compare"],
];
export const discover = [
  ["Philosophy", "/philosophy"],
  ["Materials & Craft", "/materials"],
];
export const groups = {
  Explore: [["Collection", "/collection"], ["Listening Room", "/listening-room"], ...discover],
  Ownership: [
    ["Product guides", "/support"],
    ["Care", "/support#care"],
    ["FAQ", "/support#faq"],
    ["Contact", "/contact"],
  ],
  Project: [
    ["About this concept", "/project"],
    ["Demo terms", "/project#demo-terms"],
    ["Privacy", "/privacy"],
    ["Accessibility", "/project#accessibility"],
  ],
};
