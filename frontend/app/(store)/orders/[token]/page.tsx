import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Summary } from "@/components/order";
import { OpenOrderActions, PrintButton } from "@/components/order-actions";
import { Link } from "@/components/ui";
import { getOrder, wib, type OrderStatus } from "@/lib/orders";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const texts: Record<OrderStatus, [title: string, text: string]> = {
  pending_payment: ["Waiting for payment.", "The items are held for you until the order closes."],
  paid: [
    "Your order is paid.",
    "This was a simulated payment. No money was taken and nothing will be shipped.",
  ],
  expired: [
    "This order has closed.",
    "It was not paid in time, so the items are for sale again. No money was taken.",
  ],
  cancelled: [
    "This order was cancelled.",
    "The items are for sale again. No money was taken.",
  ],
  shipped: ["Your order is on its way.", "This is a demonstration. Nothing is really shipped."],
  completed: ["Your order is complete.", "This is a demonstration. Nothing was really shipped."],
};

export default async function Page({ params }: PageProps<"/orders/[token]">) {
  const { token } = await params;
  const order = await getOrder(token);
  if (!order) notFound();

  const [title, text] = texts[order.status];
  return (
    <div className="wrap block checkout receipt">
      <section>
        <p className="eyebrow">Order &nbsp; / &nbsp; {order.number}</p>
        <div role="status">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
        {order.status === "pending_payment" && (
          <>
            <p>Pay before {wib(order.expiresAt)}.</p>
            <OpenOrderActions token={token} />
          </>
        )}
        {order.trackingNumber && <p>Tracking number: {order.trackingNumber}</p>}
        <p>Only people with the link to this page can see the order. Keep it if you need it later.</p>
        <PrintButton>Print order</PrintButton>
        <br />
        <Link className="quiet" href="/privacy">
          Orders from this browser
        </Link>
        <br />
        <Link href="/collection">Continue exploring</Link>
      </section>
      <Summary lines={order.lines} />
    </div>
  );
}
