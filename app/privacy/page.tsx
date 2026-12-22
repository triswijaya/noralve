import PrivacyView from "@/components/privacy-view";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/privacy");

export default function Page() {
  return <PrivacyView />;
}
