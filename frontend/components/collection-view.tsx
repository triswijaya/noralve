"use client";

import { useState } from "react";
import {
  catalog,
  categories,
  category,
  models,
  money,
  product,
  widths,
  type Model,
} from "@/lib/catalog";
import { updateQuery } from "@/lib/browser";
import ProductCards from "./product-cards";
import { useStore } from "./store";
import { Link } from "./ui";

export default function CollectionView({
  initialCategory,
  initialCompare,
}: {
  initialCategory: string;
  initialCompare: Model[];
}) {
  const { prices } = useStore().offers;
  const [filter, select] = useState(initialCategory);
  const [chosen, compare] = useState(initialCompare);
  const list = models.filter((m) => filter === "all" || category[m] === filter);
  function choose(ms: Model[]) {
    compare(ms);
    updateQuery({ compare: ms.join(",") });
  }
  const rows: [string, (m: Model) => string][] = [
    [
      "Demo price",
      (m) => {
        const price = prices[m];
        if (!price) return "Not for sale right now";
        return money(price) + (m === "span" ? " per pair" : " per speaker");
      },
    ],
    ["Width × height × depth", (m) => catalog[m].dims],
    ["Proposed power", (m) => catalog[m].power],
    ["Proposed connections", (m) => catalog[m].input],
    ["Placement", (m) => catalog[m].placement],
  ];
  return (
    <div className="wrap">
      <div className="block intro">
        <h1>The collection</h1>
        <p className="lead">Three ways to make room for listening.</p>
      </div>
      <div className="between filters">
        <div className="tabs">
          {Object.entries(categories).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={key === filter}
              onClick={() => {
                select(key);
                updateQuery({ category: key === "all" ? null : key });
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <small role="status">
          {list.length} {list.length === 1 ? "object" : "objects"}
        </small>
      </div>
      <ProductCards list={list} />
      <section id="compare" className="block">
        <h2>Compare models</h2>
        <div className="tabs">
          {models.map((m) => (
            <label key={m}>
              <input
                type="checkbox"
                checked={chosen.includes(m)}
                onChange={() =>
                  choose(models.filter((x) => (x === m ? !chosen.includes(x) : chosen.includes(x))))
                }
              />
              {catalog[m].name}
            </label>
          ))}
        </div>
        {chosen.length < 2 ? (
          <p>
            Select at least two models.{" "}
            <button className="quiet" onClick={() => choose(models)}>
              Select all
            </button>
          </p>
        ) : (
          <div className="table" role="region" aria-label="Comparison table" tabIndex={0}>
            <table>
              <caption>Concept specifications</caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  {chosen.map((m) => (
                    <th key={m} scope="col">
                      <Link href={product(m)}>{catalog[m].name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    Relative size
                    <br />
                    <small>Front elevation</small>
                  </th>
                  {chosen.map((m) => (
                    <td key={m}>
                      <div className="silhouettes" role="img" aria-label={catalog[m].dims}>
                        {Array.from({ length: m === "span" ? 2 : 1 }, (_, i) => (
                          <i
                            key={i}
                            style={{
                              width: widths[m] * 0.17,
                              height: { ledge: 292, fold: 110, span: 625 }[m] * 0.17,
                            }}
                          />
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                {rows.map(([label, cell]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {chosen.map((m) => (
                      <td key={m}>{cell(m)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Link href="/listening-room">Plan your room</Link>
      </section>
    </div>
  );
}
