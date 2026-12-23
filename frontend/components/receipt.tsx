"use client";

import { receipts } from "@/lib/storage";
import { Summary } from "./order";
import { useStore } from "./store";
import { Link } from "./ui";

export default function Receipt({ order }: { order?: string }) {
  const { ready } = useStore();
  const r = ready ? receipts().find((x) => x.id === order) : null;
  if (!r)
    return (
      <div className="wrap block narrow">
        <h1>Demo receipt</h1>
        <p>This demo receipt is no longer stored on this device.</p>
        <Link href="/collection">Collection</Link>
        <br />
        <Link href="/project">About this concept</Link>
      </div>
    );
  return (
    <section className="wrap block checkout receipt">
      <div>
        <p className="eyebrow">Confirmation &nbsp; / &nbsp; {r.id}</p>
        <h1>Your demo order is complete.</h1>
        <p>No payment or shipping has been initiated.</p>
        <p>
          This receipt is available in this browser for up to 30 days, subject to local storage and
          a ten-order limit.
        </p>
        <button className="quiet" onClick={() => window.print()}>
          Print receipt
        </button>
        <br />
        <Link className="quiet" href="/privacy">
          View saved receipts
        </Link>
        <br />
        <Link href="/collection">Continue exploring</Link>
      </div>
      <Summary lines={r.lines} />
    </section>
  );
}
