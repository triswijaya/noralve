import type { Metadata } from "next";
import { LoginForm, VisitorButton } from "@/components/admin-forms";
import { AdminLogo } from "@/components/ui";
import { apiUrl } from "@/lib/api";

export const metadata: Metadata = { title: "Log in" };

export default async function Page() {
  const visitors = await fetch(apiUrl() + "/api/admin/session/visitor", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  return (
    <main className="login">
      <AdminLogo />
      <h1>Store admin</h1>
      <LoginForm />
      {visitors.ok && (
        <section>
          <h2>Just looking?</h2>
          <p>See the admin without an account. Buyer details are hidden and nothing can be changed.</p>
          <VisitorButton />
        </section>
      )}
    </main>
  );
}
