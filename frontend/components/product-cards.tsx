"use client";

import { catalog, money, product, widths, type Model } from "@/lib/catalog";
import { base, frame } from "@/lib/photos";
import Photo from "./photo";
import { useStore } from "./store";
import { Icon, Link } from "./ui";

export default function ProductCards({ list }: { list: Model[] }) {
  const { prices } = useStore().offers;
  return (
    <div className="cards">
      {list.map((m) => {
        const p = catalog[m],
          price = prices[m];
        return (
          <Link href={product(m)} className="card" key={m}>
            <div>
              <Photo name={frame(base(m))} alt={p.alt} size="(max-width:720px) 95vw, 32vw" early />
            </div>
            <span>
              {p.name}
              <Icon />
            </span>
            <p>
              {p.category} · {widths[m]} mm wide{m === "span" ? " each" : ""}
            </p>
            <p>
              {price ? money(price) + (m === "span" ? " per pair" : "") : "Not for sale right now"}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
