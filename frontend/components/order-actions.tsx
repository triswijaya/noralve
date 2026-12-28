"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "./ui";

export function PayButton({ token }: { token: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);

  const pay = () =>
    start(async () => {
      setFailed(false);
      try {
        const res = await fetch("/api/orders/" + token + "/simulated-payment", {
          method: "POST",
          signal: AbortSignal.timeout(15000),
        });
        // 409 means the order has closed. The refreshed page says so.
        if (!res.ok && res.status !== 409) throw new Error("Status " + res.status);
        start(() => router.refresh());
      } catch {
        start(() => setFailed(true));
      }
    });

  return (
    <>
      <button className="primary" disabled={busy} onClick={pay}>
        Pay (simulated)
        <Icon />
      </button>
      {failed && <p role="alert">The payment did not go through. Please try again.</p>}
    </>
  );
}

export function PrintButton() {
  return (
    <button className="quiet" onClick={() => window.print()}>
      Print order
    </button>
  );
}
