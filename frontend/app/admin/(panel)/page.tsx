import type { Metadata } from "next";
import { Link } from "@/components/ui";
import { adminGet, statuses } from "@/lib/admin";
import { money } from "@/lib/catalog";
import { wib, type OrderStatus } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

type Row = {
  number: string;
  status: OrderStatus;
  buyerName: string;
  city: string;
  totalIdr: number;
  createdAt: string;
};

export default async function Page({ searchParams }: PageProps<"/admin">) {
  const params = await searchParams;
  const status = String(params.status ?? "");
  const search = String(params.search ?? "").trim();
  const page = Math.max(1, Number.parseInt(String(params.page)) || 1);

  const address = (to: number) => {
    const query = new URLSearchParams();
    if (Object.hasOwn(statuses, status)) query.set("status", status);
    if (search) query.set("search", search.slice(0, 20));
    if (to > 1) query.set("page", String(to));
    return query.size ? "?" + query : "";
  };
  const { orders, hasMore } = await adminGet<{ orders: Row[]; hasMore: boolean }>(
    "/orders" + address(page),
  );

  return (
    <>
      <h1>Orders</h1>
      <form className="filters">
        <label>
          Order number
          <input name="search" type="search" maxLength={20} defaultValue={search} />
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="action">Show</button>
      </form>
      {orders.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Buyer</th>
                <th>Status</th>
                <th className="number">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.number}>
                  <td>
                    <Link href={"/admin/orders/" + o.number} className="quiet">
                      {o.number}
                    </Link>
                  </td>
                  <td>{wib(o.createdAt)}</td>
                  <td>
                    {o.buyerName}, {o.city}
                  </td>
                  <td>{statuses[o.status]}</td>
                  <td className="number">{money(o.totalIdr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No orders found.</p>
      )}
      <div className="between">
        {page > 1 && (
          <Link href={"/admin" + address(page - 1)} className="quiet">
            Newer orders
          </Link>
        )}
        {hasMore && (
          <Link href={"/admin" + address(page + 1)} className="quiet">
            Older orders
          </Link>
        )}
      </div>
    </>
  );
}
