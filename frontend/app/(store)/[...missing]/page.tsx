import { notFound } from "next/navigation";

// Unknown addresses end up here, so the 404 page keeps the store's header and footer.
export default function Page() {
  notFound();
}
