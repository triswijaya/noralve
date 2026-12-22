"use client";

import { useState } from "react";
import { clearAll, receipts, total } from "@/lib/storage";
import Dialog from "./dialog";
import { useStore } from "./store";
import { Link } from "./ui";

export default function PrivacyView() {
  const { overlay, open, update, ready } = useStore(),
    [message, announce] = useState("");
  const recent = ready ? receipts() : [];
  return (
    <section className="wrap narrow block">
      <p className="eyebrow">Local data</p>
      <h1>Privacy</h1>
      <p>
        Your browser stores preferred finishes, bag quantities and any room you explicitly save.
        Demo receipts contain a reference, a date and the items selected. We keep up to ten for 30
        days, removing expired entries when you revisit.
      </p>
      <p>
        Your contact draft and example delivery fields stay in the form while it is open. They are
        excluded from receipts. Search terms and product choices may appear in browser history.
      </p>
      <p>
        If storage is unavailable, changes last only in the current session. A hosted copy may also
        create ordinary web server request logs.
      </p>
      {recent.length > 0 && (
        <section className="recent">
          <h2>Saved demo receipts</h2>
          {recent.map((r) => (
            <Link key={r.id} className="choice" href={"/order-confirmation?order=" + r.id}>
              <span>
                {r.id}
                <small>
                  {new Date(r.time).toLocaleDateString("en-GB")} · {total(r.lines)} USD
                </small>
              </span>
            </Link>
          ))}
        </section>
      )}
      <button className="quiet" onClick={() => open("clear")}>
        Clear local data
      </button>
      <p role="status">{message}</p>
      <Link href="/contact">Contact</Link>
      {overlay === "clear" && (
        <Dialog title="Clear local data?">
          <p>
            This removes your bag, saved room, finish choices and all demo receipts for this
            edition. Browser history is separate.
          </p>
          <button
            className="primary"
            onClick={() => {
              update([]);
              const ok = clearAll();
              announce(
                ok ? "Local data cleared." : "Session cleared. Browser storage is inaccessible.",
              );
              open(null);
            }}
          >
            Confirm clear
          </button>
          <button className="quiet" onClick={() => open(null)}>
            Cancel
          </button>
        </Dialog>
      )}
    </section>
  );
}
