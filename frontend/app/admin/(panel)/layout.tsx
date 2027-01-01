import type { ReactNode } from "react";
import { LogoutButton } from "@/components/admin-forms";
import { AdminLogo, Link } from "@/components/ui";
import { getAdmin } from "@/lib/admin";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { email, role } = await getAdmin();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="admin-head">
        <AdminLogo />
        <nav aria-label="Admin">
          <Link href="/admin" className="">
            Orders
          </Link>
          <Link href="/admin/products" className="">
            Products
          </Link>
          {role !== "staff" && (
            <Link href="/admin/activity" className="">
              Activity
            </Link>
          )}
        </nav>
        <div>
          {role === "viewer" ? (
            <span>Visitor</span>
          ) : (
            <Link href="/admin/account" className="quiet">
              {email} ({role})
            </Link>
          )}
          <LogoutButton />
        </div>
      </header>
      <main id="main">
        {role === "viewer" && (
          <p className="visitor">
            You are looking around as a visitor. Buyer details are hidden and you cannot change
            anything.
          </p>
        )}
        {children}
      </main>
    </>
  );
}
