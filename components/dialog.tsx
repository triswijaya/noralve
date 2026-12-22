"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useStore } from "./store";
import { Icon } from "./ui";

export default function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null),
    { open, overlay } = useStore(),
    outside = useRef(false);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLInputElement>("input[type=search]")?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={"panel " + overlay}
      aria-label={title}
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          open(null);
        }
        if (e.key === "Tab") {
          const controls = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
            ),
          ).filter((el) => el.getClientRects().length && el.tabIndex >= 0);
          const first = controls[0],
            last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        open(null);
      }}
      onPointerDown={(e) => (outside.current = e.target === ref.current)}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) open(null);
        if (outside.current && e.target === ref.current) open(null);
      }}
    >
      <div className="inside">
        <div className="panel-top">
          <h2>{title}</h2>
          <button className="square" aria-label={"Close " + overlay} onClick={() => open(null)}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
