import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/order-actions";
import { Link } from "@/components/ui";
import { getAdminOrder, hasSlip } from "@/lib/admin";
import { wib } from "@/lib/orders";

export const metadata: Metadata = { title: "Packing slip" };

export default async function Page({ params }: PageProps<"/admin/orders/[number]/slip">) {
  const { number } = await params;
  const order = await getAdminOrder(number);
  if (!hasSlip(order)) notFound();

  return (
    <>
      <Link href={"/admin/orders/" + order.number} className="quiet">
        Back to the order
      </Link>
      <h1>Packing slip</h1>
      <div className="columns">
        <section>
          <h2>Send to</h2>
          <p className="address">
            {order.buyerName}
            <br />
            {order.address}
            <br />
            {order.city} {order.postalCode}
            <br />
            {order.buyerPhone}
          </p>
        </section>
        <section>
          <h2>From Noralve</h2>
          <p>
            Order {order.number}
            <br />
            Ordered {wib(order.createdAt)}
            {order.trackingNumber && (
              <>
                <br />
                Tracking number {order.trackingNumber}
              </>
            )}
          </p>
        </section>
      </div>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>SKU</th>
            <th className="number">Quantity</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.sku}>
              <td>
                {i.productName}, {i.finishName}
              </td>
              <td>{i.sku}</td>
              <td className="number">{i.quantity}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={2}>Items in this package</th>
            <td className="number">{order.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="print">
        <PrintButton className="action">Print</PrintButton>
      </p>
    </>
  );
}
