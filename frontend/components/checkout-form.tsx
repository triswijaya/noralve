"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { focus } from "@/lib/browser";
import { catalog, money } from "@/lib/catalog";
import { priced, saveOrder, skus } from "@/lib/storage";
import { Empty, Summary } from "./order";
import { useStore } from "./store";
import { Icon } from "./ui";

const example = {
  name: "Alex Linden",
  phone: "081200000000",
  address: "Jl. Contoh No. 14",
  city: "Jakarta",
  postalCode: "10110",
};
type Field = keyof typeof example;
type Errors = Partial<Record<Field, string>>;

const fields: { key: Field; label: string; max: number; error: string; pattern?: RegExp }[] = [
  { key: "name", label: "Full name", max: 100, error: "Enter a name." },
  {
    key: "phone",
    label: "Mobile number",
    max: 20,
    error: "Enter an Indonesian mobile number, such as 081200000000.",
    pattern: /^(\+62|0)8\d{7,11}$/,
  },
  { key: "address", label: "Address", max: 300, error: "Enter an address." },
  { key: "city", label: "City", max: 100, error: "Enter a city." },
  {
    key: "postalCode",
    label: "Postal code",
    max: 5,
    error: "Enter a postal code of 5 digits.",
    pattern: /^\d{5}$/,
  },
];

export default function CheckoutForm() {
  const { ready, cart, open, update, offers } = useStore();
  const router = useRouter();
  const [details, edit] = useState(example);
  const [stage, setStage] = useState<"details" | "review">("details");
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  // Trying the same order again reuses its key, so the API cannot create it twice.
  const attempt = useRef({ body: "", key: "" });

  const lines = priced(cart, offers.prices);
  const buyer = {
    name: details.name.trim(),
    phone: details.phone.replace(/[\s-]/g, ""),
    address: details.address.trim(),
    city: details.city.trim(),
    postalCode: details.postalCode.trim(),
  };

  function move(next: typeof stage) {
    setStage(next);
    setProblem("");
    focus("checkout-title");
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  function showErrors(wrong: typeof fields) {
    setErrors(Object.fromEntries(wrong.map((f) => [f.key, f.error])));
    if (wrong[0]) focus(wrong[0].key, true);
  }

  function review() {
    const wrong = fields.filter(({ key, pattern }) =>
      pattern ? !pattern.test(buyer[key]) : !buyer[key],
    );
    showErrors(wrong);
    if (!wrong.length) move("review");
  }

  async function order() {
    if (sending) return;
    setSending(true);
    setProblem("");
    const body = JSON.stringify({
      items: cart.map(({ sku, qty }) => ({ sku, quantity: qty })),
      buyer,
      expectedTotalIdr: lines.reduce((sum, l) => sum + l.qty * l.price, 0),
    });
    if (attempt.current.body !== body) attempt.current = { body, key: crypto.randomUUID() };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.current.key },
        body,
        signal: AbortSignal.timeout(15000),
      });
      const answer = await res.json();
      if (res.ok) {
        saveOrder(answer);
        router.push("/orders/" + answer.token);
        update([]);
        return;
      }
      explain(answer);
    } catch {
      setProblem("The store could not be reached. Your bag is still here, please try again.");
    }
    setSending(false);
  }

  function explain({ code, details }: { code: string; details?: any }) {
    if (code === "VALIDATION_FAILED") {
      const paths: string[] = details?.fields?.map((f: { path: string }) => f.path) ?? [];
      const wrong = fields.filter(({ key }) => paths.includes("buyer." + key));
      if (wrong.length) {
        setStage("details");
        showErrors(wrong);
        return;
      }
    }
    if (code === "PRICE_CHANGED")
      setProblem(
        `The price has changed. The total is now ${money(details.totalIdr)}. Place the order again if you agree.`,
      );
    else if (code === "OUT_OF_STOCK") {
      const names = details.skus.map((sku: string) => {
        const { m, f } = skus.get(sku)!;
        return catalog[m].name + " in " + f.name;
      });
      setProblem(
        `Not enough stock for ${names.join(" and ")}. Choose a smaller quantity, or another finish if it is sold out.`,
      );
    } else if (code === "RATE_LIMITED")
      setProblem("Too many orders from your connection. Please try again in 15 minutes.");
    else setProblem("The order could not be placed. Your bag is still here, please try again.");
    // Loads the current prices and availability.
    router.refresh();
  }

  if (!ready || !cart.length)
    return (
      <section className="block wrap">
        <h1>Demo checkout</h1>
        {problem && <p role="alert">{problem}</p>}
        {sending ? <p>Opening your order.</p> : ready && <Empty />}
      </section>
    );
  return (
    <form
      noValidate
      className="checkout wrap block"
      onSubmit={(e) => {
        e.preventDefault();
        if (stage === "details") review();
        else order();
      }}
    >
      <section>
        <p className="eyebrow">
          Guest checkout &nbsp; / &nbsp; {stage === "details" ? "1 of 2" : "2 of 2"}
        </p>
        <h1 tabIndex={-1} id="checkout-title">
          {stage === "details" ? "Details" : "Review"}
        </h1>
        {stage === "details" ? (
          <>
            <p>
              These example details are saved with the order. Please do not enter your real name or
              address.
            </p>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                edit(example);
                setErrors({});
              }}
            >
              Use example details
            </button>
            {fields.map(({ key, label, max }) => (
              <label key={key}>
                {label}
                <input
                  autoComplete="off"
                  id={key}
                  type={key === "phone" ? "tel" : "text"}
                  inputMode={key === "postalCode" ? "numeric" : undefined}
                  value={details[key]}
                  required
                  maxLength={max}
                  onChange={(e) => {
                    edit({ ...details, [key]: e.target.value });
                    setErrors({ ...errors, [key]: undefined });
                  }}
                  aria-invalid={!!errors[key]}
                  aria-describedby={errors[key] ? key + "-err" : undefined}
                />
                {errors[key] && <small id={key + "-err"}>{errors[key]}</small>}
              </label>
            ))}
          </>
        ) : (
          <>
            <h3>Delivery</h3>
            <p>
              {buyer.name}
              <br />
              {buyer.phone}
              <br />
              {buyer.address}
              <br />
              {buyer.city} {buyer.postalCode}
            </p>
            <div className="between">
              <button type="button" className="quiet" onClick={() => move("details")}>
                Edit details
              </button>
              <button type="button" className="quiet" onClick={() => open("bag")}>
                Edit bag
              </button>
            </div>
          </>
        )}
      </section>
      <Summary lines={lines} />
      <div className="payment-action">
        {problem && <p role="alert">{problem}</p>}
        <p>You pay on the next page. The payment is simulated and nothing will be shipped.</p>
        <button className="primary" type="submit" disabled={sending}>
          {stage === "details" ? "Review order" : "Place order"}
          <Icon />
        </button>
      </div>
    </form>
  );
}
