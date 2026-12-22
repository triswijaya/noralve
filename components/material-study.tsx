"use client";

import { useState } from "react";
import { catalog, product, type Model } from "@/lib/catalog";
import { base, frame } from "@/lib/photos";
import Photo from "./photo";
import { Link } from "./ui";

export default function MaterialStudy({ m }: { m: Model }) {
  const [f, pick] = useState(base(m)),
    timber = m === "ledge";
  return (
    <section id={timber ? "timber" : "ceramic"} className="material split wrap block ruled">
      <div>
        <p className="eyebrow">{timber ? "Timber / Ledge & Span" : "Ceramic / Fold"}</p>
        <h2>{timber ? "A rhythm in wood." : "Soft to the eye."}</h2>
        <p>
          {timber
            ? "Follow the grain from the top edge to the shadow beneath it. The same vertical rhythm repeats across twenty-four rails on Ledge and eighteen on each Span cabinet."
            : "On Fold, light settles over a continuous curve. The proposed ceramic coating lends the small aluminium shell a muted, powdery colour."}
        </p>
        <div className="tabs">
          {catalog[m].finishes.map((x) => (
            <button key={x.sku} aria-pressed={x === f} onClick={() => pick(x)}>
              {x.name}
            </button>
          ))}
        </div>
        <Link href={product(m, f.id, "controls")}>
          See {catalog[m].name} in {f.name}
        </Link>
        {timber && (
          <>
            <br />
            <Link href={product("span", f.id, "front")}>See the pair</Link>
          </>
        )}
      </div>
      <figure>
        <Photo
          name={frame(f, timber ? "macro" : "controls")}
          alt={f.name + " detail"}
          size="(max-width:720px) 100vw, 48vw"
        />
        <figcaption>
          {catalog[m].name} &nbsp; / &nbsp; {f.name}
        </figcaption>
      </figure>
    </section>
  );
}
