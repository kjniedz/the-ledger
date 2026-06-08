'use client';

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import type { NavSnapshot } from '@/lib/types';

const INK = '#171511';
const INK_SOFT = '#3D372D';
const PAPER = '#F4EFE6';
const RULE = '#1715111A';
const NET = '#171511';
const ASSETS = '#2F5D3A';
const LIABS = '#8B3A2E';

const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);

const fmtFull = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export default function NavHistoryChart({ snapshots }: { snapshots: NavSnapshot[] }) {
  const data = snapshots.map(s => ({
    date: new Date(s.taken_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    netWorth: Number(s.net_worth),
    assets: Number(s.total_assets),
    liabilities: Number(s.total_liabilities),
  }));

  return (
    <div style={{ width: '100%', height: 280, fontFamily: "'Manrope', sans-serif" }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={NET} stopOpacity={0.18} />
              <stop offset="100%" stopColor={NET} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="assetsGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ASSETS} stopOpacity={0.12} />
              <stop offset="100%" stopColor={ASSETS} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke={RULE} vertical={false} />
          <XAxis
            dataKey="date" tick={{ fontSize: 11, fill: INK_SOFT, fontFamily: "'JetBrains Mono', monospace" }}
            axisLine={{ stroke: RULE }} tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: INK_SOFT, fontFamily: "'JetBrains Mono', monospace" }}
            axisLine={false} tickLine={false} tickFormatter={fmt} width={60}
          />
          <Tooltip
            contentStyle={{ background: INK, border: 'none', color: PAPER, fontSize: 12, fontFamily: "'Manrope', sans-serif" }}
            formatter={(v: any) => fmtFull(Number(v))}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.08em', color: INK_SOFT }}
            iconType="plainline"
          />
          <Area type="monotone" dataKey="assets" name="ASSETS" stroke={ASSETS} strokeWidth={1.5} fill="url(#assetsGrad)" />
          <Area type="monotone" dataKey="liabilities" name="LIABILITIES" stroke={LIABS} strokeWidth={1.5} fill="none" strokeDasharray="3 3" />
          <Area type="monotone" dataKey="netWorth" name="NET WORTH" stroke={NET} strokeWidth={2.5} fill="url(#netGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
