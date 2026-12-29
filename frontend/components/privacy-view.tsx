"use client";

import { useState } from "react";
import { clearAll, savedOrders } from "@/lib/storage";
import Dialog from "./dialog";
import { useStore } from "./store";
import { Link } from "./ui";

export default function PrivacyView() {
  const { overlay, open, update, ready } = useStore(),
    [message, announce] = useState("");
  const recent = ready ? savedOrders() : [];
  return (
    <section className="wrap narrow block">
      <p className="eyebrow">Your data</p>
      <h1>Privacy</h1>
      <p>
        When you place an order, the store saves the items, the price and the name, mobile number
        and address you entered. The people who run the store see them to handle the order. After 30
        days they are removed, and only the items and the price stay. This is a demonstration, so
        please keep the example details instead of your own.
      </p>
      <p>
        You open your order with a secret link. That page shows the items and the status, never the
        name or address.
      </p>
      <p>
        Your browser stores preferred finishes, bag quantities, any room you explicitly save and the
        links to your last ten orders, for up to 30 days. If storage is unavailable, changes last
        only in the current session. Search terms and product choices may appear in browser history.
      </p>
      {recent.length > 0 && (
        <section className="recent">
          <h2>Orders from this browser</h2>
          {recent.map((o) => (
            <Link key={o.token} className="choice" href={"/orders/" + o.token}>
              <span>
                {o.number}
                <small>{new Date(o.time).toLocaleDateString("en-GB")}</small>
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
            This removes your bag, saved room, finish choices and the links to your orders from this
            browser. The orders themselves stay in the store.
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
