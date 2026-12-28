"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { catalog, models, product } from "@/lib/catalog";
import { discover } from "@/lib/navigation";
import { isCheckout } from "@/lib/pages";
import { base, frame } from "@/lib/photos";
import Photo from "./photo";
import { useStore } from "./store";
import { Icon, Link, Logo } from "./ui";

export default function Header() {
  const path = usePathname(),
    minimal = isCheckout(path);
  const { cart, open, overlay } = useStore(),
    [solid, setSolid] = useState(false);
  const count = cart.reduce((s, i) => s + i.qty, 0),
    panels = overlay === "collection" || overlay === "discover";
  useEffect(() => {
    const check = () => {
      if (scrollY > 48) setSolid(true);
      else if (scrollY < 12) setSolid(false);
    };
    const resize = () => {
      if ((innerWidth < 900 && panels) || (innerWidth >= 900 && overlay === "menu")) open(null);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", resize);
    };
  }, [path, overlay]);
  if (minimal)
    return (
      <header className="head compact">
        <Logo />
        <span>{path === "/checkout" ? "Demo checkout" : "Your order"}</span>
        {path === "/checkout" ? (
          <button onClick={() => open("bag")}>Return to bag</button>
        ) : (
          <Link href="/" className="">
            Home
          </Link>
        )}
      </header>
    );
  return (
    <header
      className={"head " + (path === "/" ? "home " : "") + (solid || overlay ? "solid" : "")}
      onClick={(e) => {
        if (panels && (e.target as Element).closest("a")) open(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && panels) open(null);
      }}
      onBlur={(e) => {
        if (panels && !e.currentTarget.contains(e.relatedTarget)) open(null);
      }}
    >
      <button className="square mobile" aria-label="Open menu" onClick={() => open("menu")}>
        <Icon name="menu" />
      </button>
      <Logo />
      <nav className="desktop" aria-label="Main">
        {(["collection", "discover"] as const).map((id) => (
          <div key={id}>
            <button
              aria-expanded={overlay === id}
              aria-controls={id + "-panel"}
              onClick={() => open(overlay === id ? null : id)}
            >
              {id === "collection" ? "Collection" : "Discover"}
              <Icon name="chevron" />
            </button>
            <div className="drop" id={id + "-panel"} hidden={overlay !== id}>
              {overlay === id &&
                (id === "collection" ? (
                  <div className="wrap mega">
                    <div>
                      <Link href="/collection" className="choice">
                        All objects
                      </Link>
                      <Link href="/collection#compare" className="choice">
                        Compare models
                      </Link>
                    </div>
                    {models.map((m) => (
                      <Link key={m} className="model-link" href={product(m)}>
                        <Photo name={frame(base(m))} size="22vw" alt="" early />
                        <span>
                          {catalog[m].name}
                          <Icon />
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="wrap discover">
                    {discover.map(([label, to], i) => (
                      <Link key={to} className="model-link" href={to}>
                        <Photo
                          name={i ? "ledge/walnut-macro" : "scenes/courtyard"}
                          alt=""
                          size="39vw"
                          early
                        />
                        <span>
                          {label}
                          <Icon />
                        </span>
                      </Link>
                    ))}
                  </div>
                ))}
            </div>
          </div>
        ))}
        <Link className="" href="/listening-room">
          Listening Room
        </Link>
        <Link className="" href="/support">
          Support
        </Link>
      </nav>
      <div className="utilities">
        <button className="square" aria-label="Search" onClick={() => open("search")}>
          <Icon name="search" />
        </button>
        <button
          className="square"
          aria-label={"Bag, " + count + " items"}
          onClick={() => open("bag")}
        >
          <Icon name="bag" />
          {count > 0 && <sup>{count}</sup>}
        </button>
      </div>
      {panels && (
        <div className="shade" onMouseDown={(e) => e.preventDefault()} onClick={() => open(null)} />
      )}
    </header>
  );
}
