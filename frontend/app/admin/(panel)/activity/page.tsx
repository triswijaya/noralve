import type { Metadata } from "next";
import { adminGet } from "@/lib/admin";
import { money } from "@/lib/catalog";
import { wib } from "@/lib/orders";

export const metadata: Metadata = { title: "Activity" };

type Values = Record<string, unknown>;
type Entry = {
  id: number;
  email: string;
  action: string;
  subject: string;
  before: Values;
  after: Values;
  note: string | null;
  createdAt: string;
};

const actions: Record<string, string> = {
  "order.shipped": "Shipped order",
  "order.completed": "Completed order",
  "product.updated": "Changed product",
  "stock.adjusted": "Adjusted stock",
  "password.changed": "Changed their password",
};
const names: Record<string, string> = {
  status: "Status",
  trackingNumber: "Tracking number",
  priceIdr: "Price",
  active: "For sale",
  stock: "Stock",
};

function show(key: string, value: unknown) {
  if (value === undefined) return "none";
  if (key === "priceIdr") return money(Number(value));
  if (key === "active") return value ? "yes" : "no";
  return String(value);
}

export default async function Page() {
  const { activity } = await adminGet<{ activity: Entry[] }>("/activity");
  return (
    <>
      <h1>Activity</h1>
      <p>The last 100 changes made in the admin.</p>
      {activity.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Who</th>
                <th>What</th>
                <th>Change</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a) => (
                <tr key={a.id}>
                  <td>{wib(a.createdAt)}</td>
                  <td>{a.email}</td>
                  <td>
                    {actions[a.action] ?? a.action} {a.subject}
                  </td>
                  <td>
                    {Object.keys(a.after)
                      .filter((key) => a.before[key] !== a.after[key])
                      .map((key) => (
                        <div key={key}>
                          {names[key] ?? key}: {show(key, a.before[key])} to {show(key, a.after[key])}
                        </div>
                      ))}
                  </td>
                  <td>{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
