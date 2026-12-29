import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { apiUrl } from "./api";
import type { OrderStatus } from "./orders";

export const statuses: Record<OrderStatus, string> = {
  pending_payment: "Waiting for payment",
  paid: "Paid, to be shipped",
  shipped: "Shipped",
  completed: "Completed",
  expired: "Expired",
  cancelled: "Cancelled",
};

/** Reads from the admin API as the person who is logged in. The API checks what they may see. */
export async function adminGet<T>(path: string): Promise<T> {
  const session = (await cookies()).get("noralve_admin");
  if (!session) redirect("/admin/login");
  const res = await fetch(apiUrl() + "/api/admin" + path, {
    headers: { Cookie: "noralve_admin=" + session.value },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 401) redirect("/admin/login");
  if (res.status === 403 || res.status === 404) notFound();
  if (!res.ok) throw new Error("The admin API answered with status " + res.status);
  return res.json();
}

export const getAdmin = cache(() =>
  adminGet<{ email: string; role: "owner" | "staff" | "viewer" }>("/session"),
);
