import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const plans = [
  { id: 'starter', name: 'Starter', pricePerSeat: 29 },
  { id: 'growth', name: 'Growth', pricePerSeat: 59 },
  { id: 'scale', name: 'Scale', pricePerSeat: 99 },
];

const customers = [
  { id: 'cus_2041', company: 'Halvorsen Freight Systems', billingEmail: 'ap@halvorsenfreight.com', plan: 'scale', seats: 84, status: 'active', since: '2023-03-14' },
  { id: 'cus_2057', company: 'Brightwater Dental Group', billingEmail: 'billing@brightwaterdental.com', plan: 'growth', seats: 22, status: 'active', since: '2023-08-02' },
  { id: 'cus_2063', company: 'Kestrel Analytics', billingEmail: 'finance@kestrel.io', plan: 'growth', seats: 15, status: 'past_due', since: '2024-01-19' },
  { id: 'cus_2078', company: 'Oakridge Property Management', billingEmail: 'accounts@oakridgepm.com', plan: 'starter', seats: 6, status: 'active', since: '2024-05-07' },
  { id: 'cus_2090', company: 'Marisol Foods Co.', billingEmail: 'ap@marisolfoods.com', plan: 'scale', seats: 120, status: 'active', since: '2022-11-28' },
  { id: 'cus_2102', company: 'Tidewater Credit Union', billingEmail: 'vendor.payments@tidewatercu.org', plan: 'growth', seats: 40, status: 'canceled', since: '2023-06-11' },
];

const invoices = [
  { id: 'inv_88412', number: 'RC-2026-0412', customer: 'cus_2041', status: 'paid', issuedAt: '2026-11-01', dueAt: '2026-11-15', lines: [{ description: 'Scale plan · 84 seats · Nov 2026', quantity: 84, unitPrice: 99 }, { description: 'Usage overage · 12,400 API calls', quantity: 1, unitPrice: 186 }] },
  { id: 'inv_88431', number: 'RC-2026-0431', customer: 'cus_2063', status: 'past_due', issuedAt: '2026-11-01', dueAt: '2026-11-15', lines: [{ description: 'Growth plan · 15 seats · Nov 2026', quantity: 15, unitPrice: 59 }], attempts: [{ at: '2026-11-15', method: 'Visa ·· 4417', result: 'declined: insufficient funds' }, { at: '2026-11-18', method: 'Visa ·· 4417', result: 'declined: insufficient funds' }] },
  { id: 'inv_88440', number: 'RC-2026-0440', customer: 'cus_2090', status: 'open', issuedAt: '2026-12-01', dueAt: '2026-12-15', lines: [{ description: 'Scale plan · 120 seats · Dec 2026', quantity: 120, unitPrice: 99 }] },
];

const metrics = { mrr: 41870, mrrDelta: 0.034, arr: 502440, churn: 0.011, subscriptions: 312 };

async function main() {
  for (const p of plans) await prisma.plan.create({ data: p });
  for (const c of customers) await prisma.customer.create({ data: c });
  for (const i of invoices) await prisma.invoice.create({ data: { ...i, lines: { create: i.lines } } });
  await prisma.snapshot.create({ data: metrics });
}

main().finally(() => prisma.$disconnect());
