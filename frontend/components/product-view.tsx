"use client";

import { useEffect, useRef, useState } from "react";
import {
  angles,
  catalog,
  descriptions,
  guide,
  intent,
  models,
  money,
  room,
  views,
  type Finish,
  type Model,
  type View,
} from "@/lib/catalog";
import { updateQuery } from "@/lib/browser";
import { base, frame, group } from "@/lib/photos";
import { maxPerItem, read, write } from "@/lib/storage";
import Photo, { decodeFinish, stageSize } from "./photo";
import ProductCards from "./product-cards";
import { useStore } from "./store";
import { FAQ, Icon, Link } from "./ui";
import Zoom from "./zoom";

export default function ProductView({
  m,
  requested,
  initialView,
}: {
  m: Model;
  requested?: string;
  initialView: View;
}) {
  const p = catalog[m],
    { overlay, open, update, cart, offers } = useStore();
  const [f, finish] = useState(() => p.finishes.find((x) => x.id === requested) || base(m));
  const [v, angle] = useState<View>(initialView);
  const next = useRef({ f, v }),
    serial = useRef(0),
    touch = useRef([0, 0]);
  const [failed, error] = useState(false),
    [busy, pending] = useState(false);
  const [outgoing, fade] = useState<{ f: Finish; v: View } | null>(null);
  useEffect(() => {
    if (!outgoing) return;
    const id = setTimeout(() => fade(null), 410);
    return () => clearTimeout(id);
  }, [outgoing]);
  const count = cart.find((i) => i.sku === f.sku)?.qty || 0,
    price = offers.prices[m],
    available = offers.available.includes(f.sku);
  useEffect(() => {
    if (requested) {
      if (requested === f.id) write(m, f.id);
    } else {
      const saved = p.finishes.find((x) => x.id === read(m));
      if (saved) {
        finish(saved);
        next.current.f = saved;
      }
    }
    return () => {
      serial.current++;
    };
  }, []);
  async function select(item: Finish, view: View) {
    const ticket = ++serial.current;
    next.current = { f: item, v: view };
    error(false);
    pending(true);
    try {
      await decodeFinish(item, view, item !== f);
      if (ticket !== serial.current) return;
      if (item !== f || view !== v) fade({ f, v });
      finish(item);
      angle(view);
      write(m, item.id);
      updateQuery({ finish: item.id, view });
    } catch {
      if (ticket === serial.current) error(true);
    } finally {
      if (ticket === serial.current) pending(false);
    }
  }
  function shift(by: number) {
    select(next.current.f, views[(views.indexOf(next.current.v) + 4 + by) % 4]);
  }
  const alt = p.name + " in " + f.name,
    caption = angles[v] + " · " + f.name;
  const plan = room(intent[m]);
  return (
    <>
      <section className="wrap purchase">
        <div className="crumb">
          <Link className="" href="/collection">
            Collection
          </Link>{" "}
          &nbsp; / &nbsp; {p.name}
        </div>
        <div
          className="gallery"
          aria-label="Product gallery"
          role="group"
          aria-busy={busy}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              shift(e.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <div
            className="stage"
            onTouchStart={(e) => (touch.current = [e.touches[0].clientX, e.touches[0].clientY])}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touch.current[0];
              if (
                Math.abs(dx) > 45 &&
                Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - touch.current[1])
              )
                shift(dx < 0 ? 1 : -1);
            }}
          >
            {outgoing && (
              <Photo
                name={frame(outgoing.f, outgoing.v)}
                size={stageSize}
                early
                alt=""
                className="previous"
              />
            )}
            <Photo
              key={f.sku + v}
              name={frame(f, v)}
              size={stageSize}
              early
              alt={alt + ", " + angles[v]}
            />
            <button className="expand" aria-label="Enlarge image" onClick={() => open("zoom")}>
              <Icon name="expand" />
            </button>
            <div className="arrows">
              <button className="square" aria-label="Previous image" onClick={() => shift(-1)}>
                <Icon name="back" />
              </button>
              <button className="square" aria-label="Next image" onClick={() => shift(1)}>
                <Icon />
              </button>
            </div>
          </div>
          <div className="thumbs">
            {views.map((x) => (
              <button
                key={x}
                aria-label={angles[x]}
                aria-pressed={v === x}
                onClick={() => select(next.current.f, x)}
              >
                <Photo name={frame(f, x)} size="72px" early alt="" />
              </button>
            ))}
            <small aria-live="polite">{caption}</small>
          </div>
          {failed && (
            <p role="alert">
              Image unavailable.{" "}
              <button className="quiet" onClick={() => select(next.current.f, next.current.v)}>
                Retry
              </button>
            </p>
          )}
        </div>
        <div className="buy">
          <p className="eyebrow">{p.category}</p>
          <h1>{p.name}</h1>
          <p>{descriptions[m]}</p>
          <div className="price">
            {price ? (
              <>
                {money(price)}
                {m === "span" ? " per pair" : ""} <small>Demo price</small>
              </>
            ) : (
              "Not for sale right now"
            )}
          </div>
          <fieldset>
            <legend>Finish</legend>
            <div>
              <span aria-live="polite">{f.name}</span>
              <div className="swatches">
                {p.finishes.map((x) => (
                  <label key={x.id} title={x.name}>
                    <input
                      type="radio"
                      name="finish"
                      aria-label={x.name}
                      checked={f === x}
                      onClick={() => {
                        if (f === x && busy) select(x, next.current.v);
                      }}
                      onChange={() => select(x, next.current.v)}
                    />
                    <i
                      style={{ backgroundColor: x.color }}
                      className={m === "fold" ? "" : "timber"}
                    />
                  </label>
                ))}
              </div>
            </div>
          </fieldset>
          {requested && !p.finishes.some((x) => x.id === requested) && (
            <small>Unknown finish. The default was selected.</small>
          )}
          <small className="stock" role="status">
            {!available
              ? "Unavailable in the demo"
              : count >= maxPerItem
                ? "You can order up to " + maxPerItem + " of this finish"
                : "Available in the demo"}
          </small>
          <button
            className="primary"
            disabled={busy || !available || count >= maxPerItem}
            onClick={() => {
              update({ sku: f.sku, qty: count + 1 });
              open("bag");
            }}
          >
            {!available
              ? "Unavailable"
              : count >= maxPerItem
                ? "Bag limit reached"
                : "Add to demo bag"}
            <Icon name="bag" />
          </button>
          <Link href={plan}>Plan a place for {p.name}</Link>
        </div>
      </section>
      <section className={"context " + m}>
        <Photo
          name={group(f).scene}
          portrait={group(f).portrait}
          size={m === "fold" ? "(max-width:720px) 100vw, 50vw" : "100vw"}
          alt={
            alt +
            {
              ledge: " on a stone shelf",
              fold: " beside a seated listener",
              span: " facing a chair at dusk",
            }[m]
          }
        />
        <div className="wrap split block">
          <h2>{p.headline}</h2>
          <div>
            <p>{p.description}</p>
            <small>
              {p.name} &nbsp; / &nbsp; {f.name}
            </small>
          </div>
        </div>
      </section>
      <section className="detail">
        <Link className="" href="/materials">
          <Photo
            name={frame(f, "macro")}
            size="(max-width:720px) 100vw, 52vw"
            alt={alt + ", surface detail"}
          />
        </Link>
        <div>
          <p className="eyebrow">{f.name}</p>
          <h2>{p.materialTitle}</h2>
          <p>{p.material}</p>
          <Link href={"/materials#" + (m === "fold" ? "ceramic" : "timber")}>
            Materials &amp; Craft
          </Link>
        </div>
      </section>
      <section className="split wrap block story">
        <div>
          <h2>Specifications</h2>
          <p>Concept hardware · Subject to validation</p>
          <Link href={guide(m)}>Setup &amp; care</Link>
        </div>
        <FAQ
          rows={[
            ["Dimensions", p.dims + " · Width × height × depth"],
            ["Proposed audio & power", p.drivers + ". " + p.power + "."],
            ["Proposed connections", p.input + "."],
            [
              "Demo order information",
              <>
                Prices in rupiah {m === "span" ? "cover both cabinets" : "are for one speaker"}. Orders
                are simulated locally. No payment or shipping takes place.{" "}
                <Link href="/project#demo-terms">Demo terms</Link>
              </>,
            ],
          ]}
        />
      </section>
      <section className="wrap block ruled">
        <h2>Other ways to listen.</h2>
        <ProductCards list={models.filter((x) => x !== m)} />
      </section>
      {overlay === "zoom" && <Zoom f={f} v={v} />}
    </>
  );
}
