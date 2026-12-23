"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { focus } from "@/lib/browser";
import { complete, priced } from "@/lib/storage";
import { Empty, Summary } from "./order";
import { useStore } from "./store";
import { Icon } from "./ui";

const example = {
  name: "Alex Linden",
  street: "14 Sample Lane",
  city: "Example City",
  destination: "United States",
};
const fields = [
  ["name", "Full name"],
  ["street", "Street address"],
  ["city", "City"],
] as const;
export default function CheckoutForm() {
  const { ready, cart, open, update, offers } = useStore();
  const router = useRouter();
  const [details, edit] = useState(example),
    [stage, step] = useState<"details" | "review" | "decline">("details");
  const [approve, choose] = useState(true),
    [errors, validate] = useState<string[]>([]),
    placed = useRef(false);
  function move(s: typeof stage) {
    step(s);
    focus("checkout-title");
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }
  function order() {
    if (!approve) {
      move("decline");
      return;
    }
    if (placed.current || !cart.length) return;
    placed.current = true;
    const id = complete(cart, offers.prices);
    update([]);
    router.push("/order-confirmation?order=" + id);
  }
  if (!ready || !cart.length)
    return (
      <section className="block wrap">
        <h1>Demo checkout</h1>
        {ready && <Empty />}
      </section>
    );
  return (
    <form
      noValidate
      className="checkout wrap block"
      onSubmit={(e) => {
        e.preventDefault();
        if (stage === "details") {
          const missing = fields.filter(([key]) => !details[key].trim()).map((x) => x[0]);
          validate(missing);
          if (missing.length) focus(missing[0], true);
          else move("review");
        } else if (stage === "review") order();
      }}
    >
      <section>
        <p className="eyebrow">
          Guest checkout &nbsp; / &nbsp; {stage === "details" ? "1 of 2" : "2 of 2"}
        </p>
        <h1 tabIndex={-1} id="checkout-title">
          {stage === "details" ? "Details" : stage === "review" ? "Review" : "Demo card declined."}
        </h1>
        {stage === "details" ? (
          <>
            <p>Use fictional details for this demonstration. No personal information is needed.</p>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                edit(example);
                validate([]);
              }}
            >
              Use example details
            </button>
            {fields.map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  autoComplete="off"
                  id={key}
                  value={details[key]}
                  required
                  maxLength={100}
                  onChange={(e) => {
                    edit({ ...details, [key]: e.target.value });
                    validate(errors.filter((x) => x !== key));
                  }}
                  aria-invalid={errors.includes(key)}
                  aria-describedby={errors.includes(key) ? key + "-err" : undefined}
                />
                {errors.includes(key) && (
                  <small id={key + "-err"}>Enter an example {label.toLowerCase()}.</small>
                )}
              </label>
            ))}
            <label>
              Demo destination
              <select
                value={details.destination}
                onChange={(e) => edit({ ...details, destination: e.target.value })}
              >
                {["United States", "Indonesia", "Denmark", "United Kingdom"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </>
        ) : stage === "review" ? (
          <>
            <h3>Example delivery</h3>
            <p>
              {details.name}
              <br />
              {details.street}
              <br />
              {details.city}, {details.destination}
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
        ) : (
          <p role="alert">
            This simulated payment was declined. Your details and bag are unchanged. Choose approval
            to complete the demonstration.
          </p>
        )}
        <div className="payment">
          <span>Demo card &nbsp; •••• 4242</span>
          <small>Simulation only</small>
        </div>
        <label>
          Demo outcome
          <select
            value={approve ? "approve" : "decline"}
            onChange={(e) => choose(e.target.value === "approve")}
          >
            <option value="approve">Approval</option>
            <option value="decline">Decline</option>
          </select>
        </label>
      </section>
      <Summary lines={priced(cart, offers.prices)} />
      <div className="payment-action">
        <p>No payment or shipping will be initiated.</p>
        {stage === "decline" ? (
          <>
            <button type="button" className="primary" onClick={order}>
              Retry
              <Icon />
            </button>
            <button type="button" className="quiet" onClick={() => move("review")}>
              Return to review
            </button>
          </>
        ) : (
          <button className="primary" type="submit">
            {stage === "details" ? "Review order" : "Place demo order"}
            <Icon />
          </button>
        )}
      </div>
    </form>
  );
}
