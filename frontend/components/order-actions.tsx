"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Icon } from "./ui";

/** What the buyer can do with an order that is not paid yet. */
export function OpenOrderActions({ token }: { token: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);

  const send = (action: "simulated-payment" | "cancel") =>
    start(async () => {
      setFailed(false);
      try {
        const res = await fetch(`/api/orders/${token}/${action}`, {
          method: "POST",
          signal: AbortSignal.timeout(15000),
        });
        // 409 means the order was paid or closed meanwhile. The refreshed page says so.
        if (!res.ok && res.status !== 409) throw new Error("Status " + res.status);
        start(() => router.refresh());
      } catch {
        start(() => setFailed(true));
      }
    });

  return (
    <>
      <button className="primary" disabled={busy} onClick={() => send("simulated-payment")}>
        Pay (simulated)
        <Icon />
      </button>
      {failed && <p role="alert">That did not go through. Please try again.</p>}
      <button
        className="quiet"
        disabled={busy}
        onClick={() => {
          if (window.confirm("Cancel this order? The items go back on sale.")) send("cancel");
        }}
      >
        Cancel order
      </button>
      <br />
    </>
  );
}

export function PrintButton({
  className = "quiet",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <button className={className} onClick={() => window.print()}>
      {children}
    </button>
  );
}
