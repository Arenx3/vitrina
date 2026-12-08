import { getInvoice } from '@/lib/queries';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const invoice = await getInvoice((await params).id);
  return (
    <div className="max-w-3xl space-y-6">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Invoice {invoice.number}</p>
          <h1 className="text-2xl font-semibold">{invoice.customer}</h1>
          <p className="text-sm">{invoice.status} · due {invoice.dueAt}</p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-md border px-3 py-1.5 text-sm">Download PDF</button>
          <button className="rounded-md border px-3 py-1.5 text-sm">Send reminder</button>
          <button className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Mark as paid</button>
        </div>
      </header>
      <table className="w-full text-sm">
        <thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
        <tbody>{invoice.lines.map((l) => <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td><td>{l.unitPrice}</td><td>{l.amount}</td></tr>)}</tbody>
        <tfoot><tr><td colSpan={3}>Subtotal</td><td>{invoice.subtotal}</td></tr><tr><td colSpan={3}>Tax</td><td>{invoice.tax}</td></tr><tr><td colSpan={3}>Total</td><td>{invoice.total}</td></tr></tfoot>
      </table>
      <section>
        <h2 className="font-medium">Payment attempts</h2>
        <ul className="text-sm">{invoice.attempts.map((a) => <li key={a.at}>{a.at} · {a.method} · {a.result}</li>)}</ul>
      </section>
    </div>
  );
}
