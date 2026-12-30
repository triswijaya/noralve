import { Link } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>This page does not exist, or your account is not allowed to open it.</p>
      <Link href="/admin">All orders</Link>
    </>
  );
}
