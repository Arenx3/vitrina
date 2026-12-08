'use client';
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';

export function RevenueChart({ series }: { series: { month: string; starter: number; growth: number; scale: number }[] }) {
  return (
    <AreaChart width={880} height={260} data={series}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="month" />
      <YAxis />
      <Tooltip />
      <Area dataKey="starter" stackId="mrr" />
      <Area dataKey="growth" stackId="mrr" />
      <Area dataKey="scale" stackId="mrr" />
    </AreaChart>
  );
}
