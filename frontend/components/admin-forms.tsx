"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

const openPage = (path: string) => window.location.assign(path);

/** Sends a change to the admin API, then loads the page again with the new data. */
export function useSend() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const send = (method: string, path: string, body?: object, done?: (res: Response) => void | Promise<void>) =>
    start(async () => {
      setMessage(null);
      let problem = "";
      try {
        const res = await fetch("/api/admin" + path, {
          method,
          headers: body && { "Content-Type": "application/json" },
          body: body && JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) {
          const { code, message, details } = await res.json();
          if (code === "UNAUTHENTICATED") return openPage("/admin/login");
          problem = details?.fields?.[0]?.message ?? message;
        } else if (done) return await done(res);
      } catch {
        problem = "The server could not be reached. Please try again.";
      }
      start(() => {
        setMessage(problem ? { error: true, text: problem } : { error: false, text: "Saved." });
        router.refresh();
      });
    });

  const status = message && <p role={message.error ? "alert" : "status"}>{message.text}</p>;
  return { send, busy, status };
}

/** Reads the form and keeps the page from loading again. */
export function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}

export function LoginForm() {
  const { send, busy, status } = useSend();
  return (
    <form
      onSubmit={(e) => {
        const form = values(e);
        const body = { email: form.get("email"), password: form.get("password") };
        send("POST", "/session", body, () => openPage("/admin"));
      }}
    >
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {status}
      <button className="action" disabled={busy}>
        Log in
      </button>
    </form>
  );
}

export function VisitorButton() {
  const { send, busy, status } = useSend();
  return (
    <>
      {status}
      <button
        className="quiet"
        disabled={busy}
        onClick={() => send("POST", "/session/visitor", undefined, () => openPage("/admin"))}
      >
        Look around as a visitor
      </button>
    </>
  );
}

export function LogoutButton() {
  const { send, busy } = useSend();
  return (
    <button
      className="quiet"
      disabled={busy}
      onClick={() => send("DELETE", "/session", undefined, () => openPage("/admin/login"))}
    >
      Log out
    </button>
  );
}

export function ShipForm({ number }: { number: string }) {
  const { send, busy, status } = useSend();
  return (
    <form
      onSubmit={(e) => {
        const trackingNumber = values(e).get("trackingNumber");
        send("POST", `/orders/${number}/ship`, { trackingNumber });
      }}
    >
      <label>
        Tracking number
        <input name="trackingNumber" autoComplete="off" minLength={5} maxLength={40} required />
      </label>
      {status}
      <button className="action" disabled={busy}>
        Mark as shipped
      </button>
    </form>
  );
}

export function CompleteButton({ number }: { number: string }) {
  const { send, busy, status } = useSend();
  return (
    <>
      {status}
      <button
        className="action"
        disabled={busy}
        onClick={() => send("POST", `/orders/${number}/complete`)}
      >
        Mark as completed
      </button>
    </>
  );
}

export function ProductForm(product: { slug: string; priceIdr: number; active: boolean }) {
  const { send, busy, status } = useSend();
  return (
    <form
      className="inline"
      onSubmit={(e) => {
        const form = values(e);
        send("PATCH", "/products/" + product.slug, {
          priceIdr: Number(form.get("priceIdr")),
          active: form.has("active"),
        });
      }}
    >
      <label>
        Price (Rp)
        <input
          name="priceIdr"
          type="number"
          min={1}
          max={1_000_000_000}
          defaultValue={product.priceIdr}
          required
        />
      </label>
      <label className="check">
        <input name="active" type="checkbox" defaultChecked={product.active} />
        For sale
      </label>
      <button className="action" disabled={busy}>
        Save
      </button>
      {status}
    </form>
  );
}

export function StockForm({ sku, name }: { sku: string; name: string }) {
  const { send, busy, status } = useSend();
  return (
    <form
      className="inline"
      aria-label={"Adjust stock of " + name}
      onSubmit={(e) => {
        const form = values(e);
        const body = { change: Number(form.get("change")), reason: form.get("reason") };
        send("POST", `/variants/${sku}/stock`, body);
      }}
    >
      <label>
        Add or remove
        <input name="change" type="number" min={-10000} max={10000} placeholder="-2" required />
      </label>
      <label>
        Reason
        <input name="reason" maxLength={200} placeholder="Stock count" required />
      </label>
      <button className="action" disabled={busy}>
        Adjust
      </button>
      {status}
    </form>
  );
}
