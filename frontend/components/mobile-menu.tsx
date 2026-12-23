"use client";

import { collection, discover } from "@/lib/navigation";
import Dialog from "./dialog";
import { Icon, Link } from "./ui";

export default function MobileMenu() {
  return (
    <Dialog title="Menu">
      <nav>
        {[collection, discover].map((rows, i) => (
          <details key={i}>
            <summary>
              {i ? "Discover" : "Collection"}
              <Icon name="plus" />
            </summary>
            {rows.map(([label, to]) => (
              <Link key={to} className="choice" href={to}>
                {label}
              </Link>
            ))}
          </details>
        ))}
        <Link className="choice" href="/listening-room">
          Listening Room
        </Link>
        <Link className="choice" href="/support">
          Support
        </Link>
        <Link className="choice" href="/project">
          About this concept
        </Link>
      </nav>
    </Dialog>
  );
}
