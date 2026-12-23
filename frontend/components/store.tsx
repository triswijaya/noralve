"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Offers } from "@/lib/offers";
import { change, normalize, read, write, type Item } from "@/lib/storage";

export type Overlay =
  "collection" | "discover" | "menu" | "bag" | "search" | "zoom" | "clear" | null;

type Store = {
  /** False until the saved bag has been read from the browser. */
  ready: boolean;
  offers: Offers;
  cart: Item[];
  update: (next: Item | Item[]) => void;
  overlay: Overlay;
  open: (overlay: Overlay) => void;
};

const Context = createContext<Store>(null!);
export const useStore = () => useContext(Context);

export default function StoreProvider({
  offers,
  children,
}: {
  offers: Offers;
  children: ReactNode;
}) {
  const [cart, setCart] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [overlay, show] = useState<Overlay>(null);
  const trigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => setCart(normalize(read("bag"), offers.available));
    const close = () => show(null);
    sync();
    setReady(true);
    window.addEventListener("storage", sync);
    window.addEventListener("popstate", close);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("popstate", close);
    };
  }, []);

  function update(next: Item | Item[]) {
    const items = change(cart, next, offers.available);
    write("bag", items);
    setCart(items);
  }

  function open(next: Overlay) {
    if (next) trigger.current = document.activeElement as HTMLElement;
    else {
      const el = trigger.current;
      if (el?.isConnected && el !== document.body)
        requestAnimationFrame(() => el.focus({ preventScroll: true }));
    }
    show(next);
  }

  return (
    <Context.Provider value={{ ready, offers, cart, update, overlay, open }}>
      {children}
    </Context.Provider>
  );
}
