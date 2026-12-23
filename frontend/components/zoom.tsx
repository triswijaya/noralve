"use client";

import { useEffect, useRef, useState } from "react";
import { angles, type Finish, type View } from "@/lib/catalog";
import { frame } from "@/lib/photos";
import Dialog from "./dialog";
import Photo from "./photo";
import { Icon } from "./ui";

export default function Zoom({ f, v }: { f: Finish; v: View }) {
  const [scale, resize] = useState(2),
    lens = useRef<HTMLDivElement>(null);
  const start = useRef([0, 0, 0, 0]);
  useEffect(() => {
    const d = lens.current!;
    d.scrollLeft = (d.scrollWidth - d.clientWidth) / 2;
    d.scrollTop = (d.scrollHeight - d.clientHeight) / 2;
  }, [scale]);
  return (
    <Dialog title={f.name + " / " + angles[v]}>
      <div
        ref={lens}
        className="lens"
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") {
            const d = e.currentTarget;
            start.current = [e.clientX, e.clientY, d.scrollLeft, d.scrollTop];
            d.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          const d = e.currentTarget;
          if (d.hasPointerCapture(e.pointerId) && e.pointerType === "mouse") {
            const [x, y, l, t] = start.current;
            d.scrollTo(x - e.clientX + l, y - e.clientY + t);
          }
        }}
      >
        <div style={{ width: scale * 100 + "%", height: scale * 100 + "%" }}>
          <Photo name={frame(f, v)} alt={f.name + " " + angles[v]} early full />
        </div>
      </div>
      <div className="zoom-control">
        <button
          className="square"
          aria-label="Zoom out"
          disabled={scale <= 1}
          onClick={() => resize(scale - 0.5)}
        >
          <Icon name="minus" />
        </button>
        {scale}×
        <button
          className="square"
          aria-label="Zoom in"
          disabled={scale >= 3}
          onClick={() => resize(scale + 0.5)}
        >
          <Icon name="plus" />
        </button>
      </div>
    </Dialog>
  );
}
