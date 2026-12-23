"use client";

import { useState } from "react";
import { focus } from "@/lib/browser";
import { search } from "@/lib/search";
import Dialog from "./dialog";
import { useStore } from "./store";
import { Icon, Link } from "./ui";

export default function Search() {
  const [q, edit] = useState("");
  const { offers } = useStore();
  const results = search(q, offers.available);
  return (
    <Dialog title="Search">
      <div className="find">
        <Icon name="search" />
        <input
          type="search"
          id="query"
          aria-label="Search Noralve"
          placeholder="Objects, materials, guides"
          maxLength={100}
          value={q}
          onChange={(e) => edit(e.target.value)}
        />
        {q && (
          <button
            onClick={() => {
              edit("");
              focus("query");
            }}
          >
            Clear
          </button>
        )}
      </div>
      <p className="eyebrow" role="status">
        {q.trim() ? results.length + " results" : "Suggestions"}
      </p>
      {results.map((x) => (
        <Link key={x.path} href={x.path} className="choice">
          <span>
            {x.title}
            <small>{x.detail}</small>
          </span>
        </Link>
      ))}
      {!results.length && <p>We couldn’t find a match. Try “Fold”, “timber” or “care”.</p>}
    </Dialog>
  );
}
