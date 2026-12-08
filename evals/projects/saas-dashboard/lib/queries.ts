import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const pct = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export async function getMetrics() {
  const s = await prisma.snapshot.findFirstOrThrow({ orderBy: { takenAt: 'desc' } });
  return {
    mrr: usd.format(s.mrr), mrrDelta: pct.format(s.mrrDelta),
    arr: usd.format(s.arr), arrDelta: pct.format(s.arrDelta ?? 0),
    churn: pct.format(s.churn), churnDelta: pct.format(s.churnDelta ?? 0),
    subscriptions: String(s.subscriptions), subscriptionsDelta: pct.format(s.subscriptionsDelta ?? 0),
    mrrByPlan: await prisma.mrrByPlan.findMany({ orderBy: { month: 'asc' } }),
  };
}

export async function getRecentInvoices(take: number) {
  const rows = await prisma.invoice.findMany({ take, orderBy: { issuedAt: 'desc' }, include: { customer: true, lines: true } });
  return rows.map((i) => ({ id: i.id, number: i.number, customer: i.customer.company, amount: usd.format(i.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)), status: i.status, dueAt: day.format(i.dueAt) }));
}

export async function getCustomers() {
  const rows = await prisma.customer.findMany({ include: { plan: true }, orderBy: { company: 'asc' } });
  return rows.map((c) => ({ id: c.id, company: c.company, billingEmail: c.billingEmail, plan: c.plan.name, seats: c.seats, mrr: usd.format(c.seats * c.plan.pricePerSeat), status: c.status, since: day.format(c.since) }));
}

export async function getInvoice(id: string) {
  const i = await prisma.invoice.findUniqueOrThrow({ where: { id }, include: { customer: true, lines: true, attempts: true } });
  const subtotal = i.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const tax = Math.round(subtotal * 0.0825 * 100) / 100;
  return {
    number: i.number, customer: i.customer.company, status: i.status, dueAt: day.format(i.dueAt),
    lines: i.lines.map((l) => ({ id: l.id, description: l.description, quantity: l.quantity, unitPrice: usd.format(l.unitPrice), amount: usd.format(l.quantity * l.unitPrice) })),
    subtotal: usd.format(subtotal), tax: usd.format(tax), total: usd.format(subtotal + tax),
    attempts: i.attempts.map((a) => ({ at: day.format(a.at), method: a.method, result: a.result })),
  };
}
