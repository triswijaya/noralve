"use client";

import { money, product } from "@/lib/catalog";
import { focus } from "@/lib/browser";
import { frame } from "@/lib/photos";
import { maxPerItem, skus, total, type Line } from "@/lib/storage";
import Photo from "./photo";
import { useStore } from "./store";
import { Icon, Link } from "./ui";

export function Lines({ lines, edit = false }: { lines: Line[]; edit?: boolean }) {
  const { update } = useStore();
  return (
    <>
      {lines.map((l) => {
        const { f, m } = skus.get(l.sku)!;
        const unit = m === "span" ? "pair" : "speaker";
        const change = (qty: number) => {
          update({ sku: l.sku, qty });
          if (!qty) focus("bag-body");
        };
        return (
          <div className="line" key={l.sku}>
            <Photo name={frame(f)} size="150px" early alt={l.name + " in " + l.finish} />
            <div>
              <div className="between">
                <Link href={product(m, f.id)} className="">
                  {l.name}
                </Link>
                <span>{money(l.qty * l.price)}</span>
              </div>
              <small>{l.finish}</small>
              <small>
                {l.qty} × {money(l.price)} per {unit}
              </small>
              {edit && (
                <>
                  <div className="between">
                    <div className="stepper">
                      <button
                        className="square"
                        disabled={l.qty <= 1}
                        aria-label={"Decrease " + l.name}
                        onClick={() => change(l.qty - 1)}
                      >
                        <Icon name="minus" />
                      </button>
                      {l.qty}
                      <button
                        className="square"
                        disabled={l.qty >= maxPerItem}
                        aria-label={"Increase " + l.name}
                        onClick={() => change(l.qty + 1)}
                      >
                        <Icon name="plus" />
                      </button>
                    </div>
                    <button className="quiet" onClick={() => change(0)}>
                      Remove
                    </button>
                  </div>
                  {l.qty >= maxPerItem && <small>You can order up to {maxPerItem}.</small>}
                </>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
export function Summary({ lines }: { lines: Line[] }) {
  return (
    <aside className="summary">
      <h2>Order summary</h2>
      <Lines lines={lines} />
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{total(lines)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd>Included in demo</dd>
        </div>
        <div>
          <dt>Tax</dt>
          <dd>Not calculated in this demonstration</dd>
        </div>
        <div>
          <dt>Demo total</dt>
          <dd>{total(lines)}</dd>
        </div>
      </dl>
    </aside>
  );
}
export function Empty() {
  return (
    <div className="empty">
      <h2>Your bag is empty.</h2>
      <Link href="/collection">Explore the collection</Link>
    </div>
  );
}
