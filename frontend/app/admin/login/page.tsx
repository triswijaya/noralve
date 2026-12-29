import type { Metadata } from "next";
import { LoginForm } from "@/components/admin-forms";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <main className="login">
      <Logo />
      <h1>Store admin</h1>
      <LoginForm />
    </main>
  );
}
