import { getCustomers } from '@/lib/queries';

export default async function CustomersPage() {
  const customers = await getCustomers();
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <button className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Add customer</button>
      </header>
      <div className="flex gap-2">
        <input placeholder="Search by company or email" className="w-72 rounded-md border px-3 py-1.5 text-sm" />
        <select className="rounded-md border px-2 text-sm"><option>All plans</option><option>Starter</option><option>Growth</option><option>Scale</option></select>
        <select className="rounded-md border px-2 text-sm"><option>Any status</option><option>Active</option><option>Past due</option><option>Canceled</option></select>
      </div>
      <table className="w-full text-sm">
        <thead><tr><th>Company</th><th>Plan</th><th>Seats</th><th>MRR</th><th>Status</th><th>Customer since</th></tr></thead>
        <tbody>{customers.map((c) => <tr key={c.id}><td>{c.company}<br /><span className="text-muted-foreground">{c.billingEmail}</span></td><td>{c.plan}</td><td>{c.seats}</td><td>{c.mrr}</td><td>{c.status}</td><td>{c.since}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
