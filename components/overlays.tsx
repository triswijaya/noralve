"use client";

import Bag from "./bag";
import MobileMenu from "./mobile-menu";
import Search from "./search";
import { useStore } from "./store";

export default function Overlays() {
  const { overlay } = useStore();
  if (overlay === "menu") return <MobileMenu />;
  if (overlay === "search") return <Search />;
  if (overlay === "bag") return <Bag />;
  return null;
}
