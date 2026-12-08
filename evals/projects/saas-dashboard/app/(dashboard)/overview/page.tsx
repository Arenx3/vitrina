import { RevenueChart } from '@/components/revenue-chart';
import { getMetrics, getRecentInvoices } from '@/lib/queries';

export default async function OverviewPage() {
  const m = await getMetrics();
  const invoices = await getRecentInvoices(8);
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <select className="rounded-md border px-2 py-1 text-sm"><option>Last 12 months</option></select>
      </header>
      <section className="grid grid-cols-4 gap-4">
        <Kpi label="MRR" value={m.mrr} delta={m.mrrDelta} />
        <Kpi label="ARR" value={m.arr} delta={m.arrDelta} />
        <Kpi label="Net revenue churn" value={m.churn} delta={m.churnDelta} />
        <Kpi label="Active subscriptions" value={m.subscriptions} delta={m.subscriptionsDelta} />
      </section>
      <section className="rounded-lg border p-4">
        <h2 className="mb-4 font-medium">MRR by plan</h2>
        <RevenueChart series={m.mrrByPlan} />
      </section>
      <section className="rounded-lg border">
        <h2 className="p-4 font-medium">Recent invoices</h2>
        <table className="w-full text-sm">
          <thead><tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Status</th><th>Due</th></tr></thead>
          <tbody>{invoices.map((i) => <tr key={i.id}><td>{i.number}</td><td>{i.customer}</td><td>{i.amount}</td><td>{i.status}</td><td>{i.dueAt}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}

function Kpi({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{delta} vs last month</p>
    </div>
  );
}
