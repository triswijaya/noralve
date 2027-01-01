import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PasswordForm } from "@/components/password-form";
import { getAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Account" };

export default async function Page() {
  const { email, role } = await getAdmin();
  if (role === "viewer") notFound();
  return (
    <>
      <h1>Account</h1>
      <div className="columns">
        <section>
          <h2>Change password</h2>
          <PasswordForm />
        </section>
        <section>
          <h2>Logged in as</h2>
          <p>
            {email}
            <br />
            {role === "owner"
              ? "Owner: orders, prices, stock and activity"
              : "Staff: orders only"}
          </p>
        </section>
      </div>
    </>
  );
}
