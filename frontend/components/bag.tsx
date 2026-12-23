"use client";

import { usePathname } from "next/navigation";
import { priced, total } from "@/lib/storage";
import Dialog from "./dialog";
import { Empty, Lines } from "./order";
import { useStore } from "./store";
import { Icon, Link } from "./ui";

export default function Bag() {
  const { cart, open, offers } = useStore(),
    path = usePathname(),
    lines = priced(cart, offers.prices);
  return (
    <Dialog title="Your bag">
      <div id="bag-body" tabIndex={-1}>
        {lines.length ? <Lines edit lines={lines} /> : <Empty />}
      </div>
      {lines.length > 0 && (
        <div className="bag-end">
          <div className="between" role="status">
            <span>Subtotal</span>
            <span>{total(lines)}</span>
          </div>
          <small>Demo only. No payment will be taken.</small>
          {path === "/checkout" ? (
            <button className="primary" onClick={() => open(null)}>
              Continue checkout
              <Icon />
            </button>
          ) : (
            <Link href="/checkout" className="primary">
              Demo checkout
            </Link>
          )}
        </div>
      )}
    </Dialog>
  );
}
