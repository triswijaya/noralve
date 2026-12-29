import type { Metadata } from "next";
import { CompleteButton, ShipForm } from "@/components/admin-forms";
import { Link } from "@/components/ui";
import { adminGet, getAdmin, statuses } from "@/lib/admin";
import { money } from "@/lib/catalog";
import { wib, type OrderItem, type OrderStatus } from "@/lib/orders";

export const metadata: Metadata = { title: "Order" };

type Order = {
  number: string;
  status: OrderStatus;
  // Empty when the order is older than 30 days.
  buyerName: string | null;
  buyerPhone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  totalIdr: number;
  createdAt: string;
  paidAt: string | null;
  trackingNumber: string | null;
  items: OrderItem[];
};

export default async function Page({ params }: PageProps<"/admin/orders/[number]">) {
  const { number } = await params;
  const [{ role }, { order }] = await Promise.all([
    getAdmin(),
    adminGet<{ order: Order }>("/orders/" + number),
  ]);
  const mayChange = role !== "viewer";
  return (
    <>
      <Link href="/admin" className="quiet">
        All orders
      </Link>
      <h1>{order.number}</h1>
      <div className="columns">
        <section>
          <h2>Status</h2>
          <p>{statuses[order.status]}</p>
          <p>
            Ordered {wib(order.createdAt)}
            {order.paidAt && (
              <>
                <br />
                Paid {wib(order.paidAt)}
              </>
            )}
            {order.trackingNumber && (
              <>
                <br />
                Tracking number {order.trackingNumber}
              </>
            )}
          </p>
          {mayChange && order.status === "paid" && <ShipForm number={order.number} />}
          {mayChange && order.status === "shipped" && <CompleteButton number={order.number} />}
        </section>
        <section>
          <h2>Send to</h2>
          {order.buyerName ? (
            <p>
              {order.buyerName}
              <br />
              {order.buyerPhone}
              <br />
              {order.address}
              <br />
              {order.city} {order.postalCode}
            </p>
          ) : (
            <p>The buyer details were removed after 30 days.</p>
          )}
        </section>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>SKU</th>
              <th className="number">Price</th>
              <th className="number">Quantity</th>
              <th className="number">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.sku}>
                <td>
                  {i.productName}, {i.finishName}
                </td>
                <td>{i.sku}</td>
                <td className="number">{money(i.unitPriceIdr)}</td>
                <td className="number">{i.quantity}</td>
                <td className="number">{money(i.unitPriceIdr * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={4}>Order total</th>
              <td className="number">{money(order.totalIdr)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
