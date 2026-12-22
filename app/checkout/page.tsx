import CheckoutForm from "@/components/checkout-form";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/checkout");

export default function Page() {
  return <CheckoutForm />;
}
