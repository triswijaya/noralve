"use client";

import { useSend, values } from "./admin-forms";

export function ReportForm({ from, to }: { from: string; to: string }) {
  const { send, busy, status } = useSend();
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        const form = values(e);
        const [from, to] = [String(form.get("from")), String(form.get("to"))];
        send("GET", "/reports/sales?" + new URLSearchParams({ from, to }), undefined, async (res) => {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(await res.blob());
          link.download = `noralve-sales-${from}-to-${to}.csv`;
          link.click();
          URL.revokeObjectURL(link.href);
        });
      }}
    >
      <label>
        From
        <input name="from" type="date" defaultValue={from} required />
      </label>
      <label>
        To
        <input name="to" type="date" defaultValue={to} required />
      </label>
      <button className="action" disabled={busy}>
        Download CSV
      </button>
      {status}
    </form>
  );
}
