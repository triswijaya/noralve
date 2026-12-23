import ContactForm from "@/components/contact-form";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/contact");

export default function Page() {
  return <ContactForm />;
}
