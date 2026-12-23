import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import Footer from "@/components/footer";
import Header from "@/components/header";
import Overlays from "@/components/overlays";
import StoreProvider from "@/components/store";
import { getOffers } from "@/lib/offers";
import { pages } from "@/lib/pages";
import "@/styles/base.css";
import "@/styles/editorial.css";
import "@/styles/shop.css";
import "@/styles/service.css";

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

export default async function RootLayout({ children }: { children: ReactNode }) {
  const offers = await getOffers();
  return (
    <html lang="en" className={instrument.variable}>
      <body>
        <StoreProvider offers={offers}>
          <a className="skip" href="#main">
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <Overlays />
        </StoreProvider>
      </body>
    </html>
  );
}
