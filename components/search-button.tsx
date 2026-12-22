"use client";

import { useStore } from "./store";
import { Icon } from "./ui";

export default function SearchButton({ children }: { children: React.ReactNode }) {
  const { open } = useStore();
  return (
    <button className="text-link" onClick={() => open("search")}>
      {children}
      <Icon name="search" />
    </button>
  );
}
