import type { Metadata } from "next";
import { ReportForm } from "@/components/report-form";
import { Link } from "@/components/ui";
import { adminGet, getAdmin, statuses } from "@/lib/admin";
import { money } from "@/lib/catalog";
import { wib, type OrderStatus } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

type Row = {
  number: string;
  status: OrderStatus;
  // Empty when the order is older than 30 days.
  buyerName: string | null;
  city: string | null;
  totalIdr: number;
  createdAt: string;
};

type Summary = {
  toShip: number;
  lowStock: { sku: string; productName: string; finishName: string; stock: number }[];
  sales: { orders: number; totalIdr: number };
};

const DAY = 24 * 60 * 60 * 1000;
/** A date in Jakarta the way a date field needs it, like 2026-12-30. */
const day = (time: number) =>
  new Date(time).toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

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
  const [{ role }, { orders, hasMore }, { toShip, lowStock, sales }] = await Promise.all([
    getAdmin(),
    adminGet<{ orders: Row[]; hasMore: boolean }>("/orders" + address(page)),
    adminGet<Summary>("/summary"),
  ]);

  return (
    <>
      <h1>Orders</h1>
      <div className="overview">
        <section>
          <h2>{toShip}</h2>
          <p>
            <Link href="/admin?status=paid" className="quiet">
              To be shipped
            </Link>
          </p>
        </section>
        <section>
          <h2>{money(sales.totalIdr)}</h2>
          <p>
            Sold in the last 30 days, {sales.orders} {sales.orders === 1 ? "order" : "orders"}
          </p>
        </section>
        <section>
          <h2>{lowStock.length}</h2>
          <p>
            <Link href="/admin/products" className="quiet">
              Low on stock
            </Link>
          </p>
          {lowStock.map((v) => (
            <small key={v.sku}>
              {v.productName} in {v.finishName}: {v.stock} left
            </small>
          ))}
        </section>
      </div>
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
                  <td>{o.buyerName ? `${o.buyerName}, ${o.city}` : "Removed"}</td>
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
      {role !== "staff" && (
        <section className="product">
          <h2>Sales report</h2>
          <p>Everything that was paid for in these days, without the buyers. Opens in a spreadsheet.</p>
          <ReportForm from={day(Date.now() - 29 * DAY)} to={day(Date.now())} />
        </section>
      )}
    </>
  );
}
