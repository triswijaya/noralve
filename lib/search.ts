import { catalog, models, product, type Model } from "./catalog";
import { pages } from "./pages";

const index = Object.entries(pages)
  .filter(([p]) => !["/", "/checkout", "/order-confirmation"].includes(p))
  .map(([path, [title, detail]]) => {
    const m = path.split("/")[2] as Model;
    const tags = catalog[m]
      ? [
          catalog[m].input,
          catalog[m].power,
          path.includes("support")
            ? "setup controls connections care"
            : "speaker " + catalog[m].category,
        ].join(" ")
      : "";
    return { path, title, detail, tags };
  });
for (const m of models)
  for (const f of catalog[m].finishes)
    index.push({
      path: product(m, f.id),
      title: catalog[m].name + " · " + f.name,
      detail: f.stock ? "View finish" : "Unavailable · View finish",
      tags: f.sku,
    });
index.push(
  {
    path: "/support#care",
    title: "Care for your object",
    detail: "Looking after the finish",
    tags: "clean care",
  },
  {
    path: "/support#faq",
    title: "Frequently asked questions",
    detail: "Model choice, TV audio and demo orders",
    tags: "faq help",
  },
);
export function search(q: string) {
  const words = q.toLowerCase().trim().split(/\s+/);
  if (!words[0])
    return index.filter((x) =>
      ["/collection", "/listening-room", "/materials", "/support"].includes(x.path),
    );
  return index
    .map((x) => {
      const t = x.title.toLowerCase(),
        all = (t + " " + x.detail + " " + x.tags).toLowerCase();
      return {
        x,
        score:
          t === words.join(" ")
            ? 100
            : t.startsWith(words.join(" "))
              ? 80
              : words.reduce((n, w) => n + (t.includes(w) ? 6 : all.includes(w) ? 1 : 0), 0),
      };
    })
    .filter((a) => a.score)
    .sort((a, b) => b.score - a.score)
    .map((a) => a.x);
}
