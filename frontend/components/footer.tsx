"use client";

import { usePathname } from "next/navigation";
import { groups } from "@/lib/navigation";
import { isCheckout } from "@/lib/pages";
import { Link, Logo } from "./ui";

export default function Footer() {
  const minimal = isCheckout(usePathname());
  if (minimal)
    return (
      <footer className="simple wrap">
        <Link className="" href="/project">
          About this concept
        </Link>
        <Link className="" href="/privacy">
          Privacy
        </Link>
      </footer>
    );
  return (
    <>
      <aside className="ownership wrap">
        <h2>A place for every question.</h2>
        <div>
          <Link href="/support">Product guides</Link>
          <Link href="/support#care">Care for your object</Link>
          <Link href="/listening-room">Plan your room</Link>
        </div>
      </aside>
      <footer className="foot">
        <div className="wrap">
          <div className="foot-main">
            <div>
              <Logo />
              <p>Objects for listening.</p>
            </div>
            {Object.entries(groups).map(([title, links]) => (
              <nav aria-label={title} key={title}>
                <h3>{title}</h3>
                {links.map(([label, to]) => (
                  <Link key={to} href={to} className="">
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="foot-base">
            <span>© {new Date().getFullYear()} Noralve</span>
            <p>Fictional audio brand and digital experience by Tristanto Wijaya.</p>
            <span>Rupiah · Demonstration pricing</span>
          </div>
        </div>
      </footer>
    </>
  );
}
