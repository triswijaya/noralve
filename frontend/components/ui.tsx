import NextLink from "next/link";
import type { ReactNode } from "react";

const strokes = {
  arrow: "M3 12h17m-6-6 6 6-6 6",
  down: "M12 3v17m-6-6 6 6 6-6",
  back: "M21 12H4m6-6-6 6 6 6",
  chevron: "m6 9 6 6 6-6",
  search: "M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5",
  bag: "M5 8h14l1 13H4L5 8Zm4 0V6a3 3 0 0 1 6 0v2",
  menu: "M3 8h18M3 16h18",
  close: "m6 6 12 12M18 6 6 18",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  expand: "M14 4h6v6M20 4l-6 6M4 14v6h6M4 20l6-6",
};
export type Glyph = keyof typeof strokes;
export function Icon({ name = "arrow" }: { name?: Glyph }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={strokes[name]} />
    </svg>
  );
}
export function Link({
  href,
  children,
  className = "text-link",
  label,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <NextLink href={href} className={className || undefined} aria-label={label}>
      {children}
      {["text-link", "choice", "primary"].includes(className) && <Icon />}
    </NextLink>
  );
}
function Wordmark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 181 23">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="square"
        d="M2 21V2l16 19V2M47 11.5c0 5.7-3.5 9.5-9.4 9.5S28 17.2 28 11.5 31.7 2 37.6 2 47 5.8 47 11.5ZM58 21V2h10c4.1 0 6.7 2.2 6.7 5.6s-2.6 5.5-6.7 5.5H58m9.4 0 8.2 7.9M86 21 94.5 2 103 21m-13.4-7.9h9.8M114 2v19h14M134 2l8.4 19L151 2M179 2h-17v19h17m-17-9.6h14.2"
      />
    </svg>
  );
}
export function Logo() {
  return (
    <Link href="/" label="Noralve home" className="logo">
      <Wordmark />
    </Link>
  );
}
/** Loads the store from the start, because the admin and the store have different styles. */
export function AdminLogo() {
  return (
    <a href="/" aria-label="Go to the store" className="logo">
      <Wordmark />
    </a>
  );
}
export function FAQ({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="rows">
      {rows.map(([title, answer]) => (
        <details key={title}>
          <summary>
            {title}
            <Icon name="plus" />
          </summary>
          <div>{answer}</div>
        </details>
      ))}
    </div>
  );
}
