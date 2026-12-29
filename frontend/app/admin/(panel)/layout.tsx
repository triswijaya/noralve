import type { ReactNode } from "react";
import { LogoutButton } from "@/components/admin-forms";
import { Link, Logo } from "@/components/ui";
import { getAdmin } from "@/lib/admin";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { email, role } = await getAdmin();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="admin-head">
        <Logo />
        <nav aria-label="Admin">
          <Link href="/admin" className="">
            Orders
          </Link>
          <Link href="/admin/products" className="">
            Products
          </Link>
          {role === "owner" && (
            <Link href="/admin/activity" className="">
              Activity
            </Link>
          )}
        </nav>
        <div>
          <span>
            {email} ({role})
          </span>
          <LogoutButton />
        </div>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
