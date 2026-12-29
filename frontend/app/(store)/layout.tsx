import type { ReactNode } from "react";
import Footer from "@/components/footer";
import Header from "@/components/header";
import Overlays from "@/components/overlays";
import StoreProvider from "@/components/store";
import { getOffers } from "@/lib/offers";
import "@/styles/editorial.css";
import "@/styles/shop.css";
import "@/styles/service.css";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const offers = await getOffers();
  return (
    <StoreProvider offers={offers}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <Overlays />
    </StoreProvider>
  );
}
