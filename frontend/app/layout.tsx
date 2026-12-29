import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { pages } from "@/lib/pages";
import "@/styles/base.css";

const instrument = localFont({
  src: "./fonts/instrumentsans-latin.woff2",
  variable: "--font-instrument",
  weight: "400 700",
});

const [title, description] = pages["/"];
export const metadata: Metadata = {
  title: { default: title + " | Noralve", template: "%s | Noralve" },
  description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={instrument.variable}>
      <body>{children}</body>
    </html>
  );
}
