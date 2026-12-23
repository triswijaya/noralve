import type { Model } from "@/lib/catalog";
import { example, recommend, type Space } from "@/lib/room";

export function Plan({ s, points = [] }: { s: Space; points?: number[][] }) {
  const k = Math.min(510 / s.width, 323 / s.depth),
    w = s.width * k,
    h = s.depth * k,
    c = w / 2,
    y = s.seat * k;
  const description =
    "Room " +
    s.width +
    " × " +
    s.depth +
    " m. Seat centred " +
    s.seat +
    " m from the front wall. " +
    points
      .map(
        ([a, b]) => "Speaker " + a.toFixed(2) + " m from left, " + b.toFixed(2) + " m from front.",
      )
      .join(" ");
  return (
    <figure className="plan">
      <svg viewBox="0 0 680 460" role="img" aria-label={description}>
        <g
          transform={"translate(" + (340 - c) + " " + (233 - h / 2) + ")"}
          fill="none"
          stroke="#6c675a"
          strokeWidth={1.5}
        >
          <rect width={w} height={h} fill="#f8f6f1" />
          <path d={"M0 0H" + w} strokeWidth={5} />
          <g fill="#4e4c42" stroke="none" textAnchor="middle" fontSize={20}>
            <text x={c} y="-20">
              Front
            </text>
            <text x={c} y={h + 33}>
              {s.width} m
            </text>
            <text x={w + 44} y={h / 2}>
              {s.depth} m
            </text>
          </g>
          {points.map(([px, py], i) => (
            <g key={i}>
              <line x1={px * k} y1={py * k} x2={c} y2={y} strokeDasharray="5 6" />
              <rect x={px * k - 10} y={py * k - 6} width={20} height={12} rx={2} fill="#545c43" />
            </g>
          ))}
          <circle cx={c} cy={y} r="8" fill="#a15b39" stroke="none" />
          <path
            d={"M" + (c - 15) + " " + y + "a15 15 0 0 0 30 0"}
            stroke="#a15b39"
            strokeWidth={3}
          />
        </g>
      </svg>
      <figcaption>{description}</figcaption>
    </figure>
  );
}
export function GuidePlan({ m }: { m: Model }) {
  const s: Space = {
    ...example,
    budget: 4500,
    intent: m === "span" ? "focused" : m === "fold" ? "portable" : "ambient",
  };
  return <Plan s={s} points={recommend(s).points} />;
}
