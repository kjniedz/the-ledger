'use client';

import { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Edit2, Trash2, TrendingUp, TrendingDown, Search, ArrowUpDown,
  Layers, LogOut, Lock, ArrowDownCircle, ArrowUpCircle, Eye
} from 'lucide-react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip
} from 'recharts';
import HoldingForm from './holding-form';
import NavHistoryChart from './nav-history-chart';
import WorkspaceSwitcher from './workspace-switcher';
import { ASSET_CATEGORIES, LIABILITY_CATEGORIES, getCategory } from '@/lib/categories';
import { createHolding, updateHolding, deleteHolding, signOut } from '@/app/workspace/[slug]/actions';
import type { Holding, HoldingDraft, NavSnapshot, Workspace, MemberRole, HoldingKind } from '@/lib/types';

const PAPER = '#F4EFE6';
const PAPER_DEEP = '#EBE4D5';
const INK = '#171511';
const INK_SOFT = '#3D372D';
const RULE = '#1715111A';
const GAIN = '#2F5D3A';
const LOSS = '#8B3A2E';
const ACCENT = '#A66B2C';

const fmtMoney = (n: number, compact = false): string => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  const opts: Intl.NumberFormatOptions = compact && Math.abs(n) >= 10000
    ? { notation: 'compact', maximumFractionDigits: 1 }
    : { maximumFractionDigits: 0 };
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...opts }).format(n);
};
const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

interface LedgerProps {
  workspace: Workspace;
  role: MemberRole;
  canEdit: boolean;
  allWorkspaces: Workspace[];
  holdings: Holding[];
  snapshots: NavSnapshot[];
  userEmail: string;
}

export default function Ledger({
  workspace, role, canEdit, allWorkspaces, holdings, snapshots, userEmail,
}: LedgerProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState<Holding | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formKind, setFormKind] = useState<HoldingKind>('asset');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [sortKey, setSortKey] = useState<'name' | 'cost_basis' | 'value' | 'pl' | 'pct'>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Split by kind
  const assets = useMemo(() => holdings.filter(h => h.kind === 'asset'), [holdings]);
  const liabilities = useMemo(() => holdings.filter(h => h.kind === 'liability'), [holdings]);

  // Totals
  const totals = useMemo(() => {
    const assetValue = assets.reduce((s, h) => s + Number(h.current_value), 0);
    const assetCost = assets.reduce((s, h) => s + Number(h.cost_basis), 0);
    const liabValue = liabilities.reduce((s, h) => s + Number(h.current_value), 0);
    const pl = assetValue - assetCost;
    const pct = assetCost > 0 ? (pl / assetCost) * 100 : 0;
    return {
      assetValue, assetCost, liabValue, pl, pct,
      netWorth: assetValue - liabValue,
    };
  }, [assets, liabilities]);

  // Allocation
  const allocation = useMemo(() => {
    const map: Record<string, number> = {};
    assets.forEach(h => { map[h.category] = (map[h.category] || 0) + Number(h.current_value); });
    return Object.entries(map)
      .map(([cat, val]) => {
        const def = ASSET_CATEGORIES[cat] || getCategory('asset', cat);
        return {
          cat, label: def.label, color: def.color, value: val,
          pct: totals.assetValue > 0 ? (val / totals.assetValue) * 100 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [assets, totals.assetValue]);

  const filterRows = (rows: Holding[]) => {
    let out = rows;
    if (filterCat !== 'all') out = out.filter(h => h.category === filterCat);
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(h =>
        h.name.toLowerCase().includes(q) ||
        (h.ticker || '').toLowerCase().includes(q) ||
        (h.notes || '').toLowerCase().includes(q)
      );
    }
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...out].sort((a, b) => {
      let av: any, bv: any;
      if (sortKey === 'value') { av = a.current_value; bv = b.current_value; }
      else if (sortKey === 'pl') { av = a.current_value - a.cost_basis; bv = b.current_value - b.cost_basis; }
      else if (sortKey === 'pct') {
        av = a.cost_basis > 0 ? (a.current_value - a.cost_basis) / a.cost_basis : 0;
        bv = b.cost_basis > 0 ? (b.current_value - b.cost_basis) / b.cost_basis : 0;
      }
      else if (sortKey === 'cost_basis') { av = a.cost_basis; bv = b.cost_basis; }
      else { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  };

  const visibleAssets = useMemo(() => filterRows(assets), [assets, filterCat, search, sortKey, sortDir]);
  const visibleLiabilities = useMemo(() => filterRows(liabilities), [liabilities, filterCat, search, sortKey, sortDir]);

  const toggleSort = (k: typeof sortKey) => {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir('desc'); }
  };

  const handleSave = (draft: HoldingDraft) => {
    startTransition(async () => {
      try {
        if (editing) {
          await updateHolding(workspace.id, workspace.slug, editing.id, draft);
        } else {
          await createHolding(workspace.id, workspace.slug, draft);
        }
        setShowForm(false);
        setEditing(null);
        router.refresh();
      } catch (e: any) {
        alert(e.message);
      }
    });
  };

  const handleDelete = (h: Holding) => {
    if (!confirm(`Remove "${h.name}"?`)) return;
    startTransition(async () => {
      try {
        await deleteHolding(workspace.id, workspace.slug, h.id);
        router.refresh();
      } catch (e: any) {
        alert(e.message);
      }
    });
  };

  const openNew = (kind: HoldingKind) => {
    setEditing(null);
    setFormKind(kind);
    setShowForm(true);
  };

  return (
    <div
      style={{
        background: PAPER, color: INK,
        fontFamily: "'Manrope', system-ui, sans-serif",
        minHeight: '100vh',
        backgroundImage: `radial-gradient(${INK}08 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8 md:py-12">

        {/* Masthead */}
        <header className="flex flex-wrap items-end justify-between gap-6 pb-6" style={{ borderBottom: `1px solid ${INK}` }}>
          <div className="min-w-0">
            <div className="flex items-center gap-3 mb-2 flex-wrap" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.18em', color: INK_SOFT }}>
              <span>PRIVATE BALANCE SHEET</span>
              <span style={{ width: 28, height: 1, background: INK_SOFT }}></span>
              <WorkspaceSwitcher current={workspace} all={allWorkspaces} />
              {!canEdit && (
                <span className="flex items-center gap-1.5" style={{ color: ACCENT }}>
                  <Eye size={11} /> VIEW ONLY
                </span>
              )}
            </div>
            <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 'clamp(40px, 6vw, 72px)', lineHeight: 0.95, letterSpacing: '-0.02em' }}>
              {workspace.name}<span style={{ color: ACCENT }}>.</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <>
                <button
                  onClick={() => openNew('asset')}
                  className="flex items-center gap-2 px-3 py-2 transition-opacity hover:opacity-80"
                  style={{ background: INK, color: PAPER, fontSize: 13 }}
                >
                  <Plus size={14} /> Asset
                </button>
                <button
                  onClick={() => openNew('liability')}
                  className="flex items-center gap-2 px-3 py-2 transition-opacity hover:opacity-80"
                  style={{ border: `1px solid ${INK}`, fontSize: 13 }}
                >
                  <Plus size={14} /> Liability
                </button>
              </>
            )}
            <form action={signOut}>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3 py-2 hover:opacity-70"
                style={{ fontSize: 12, color: INK_SOFT }}
                title={userEmail}
              >
                <LogOut size={13} />
              </button>
            </form>
          </div>
        </header>

        {/* Hero metrics */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-px py-8" style={{ background: RULE }}>
          <Metric
            label="Net Worth"
            value={fmtMoney(totals.netWorth)}
            big
          />
          <Metric
            label="Total Assets"
            value={fmtMoney(totals.assetValue)}
            sub={`${assets.length} ${assets.length === 1 ? 'position' : 'positions'}`}
          />
          <Metric
            label="Total Liabilities"
            value={fmtMoney(totals.liabValue)}
            sub={`${liabilities.length} ${liabilities.length === 1 ? 'item' : 'items'}`}
          />
          <Metric
            label="Unrealized P&L"
            value={fmtMoney(totals.pl)}
            sub={totals.assetCost > 0 ? fmtPct(totals.pct) : null}
            tone={totals.pl >= 0 ? 'gain' : 'loss'}
          />
        </section>

        {/* History chart */}
        {snapshots.length > 1 && (
          <section className="py-8" style={{ borderTop: `1px solid ${RULE}` }}>
            <div className="flex items-baseline justify-between mb-4">
              <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 28, letterSpacing: '-0.01em' }}>
                <em>Trajectory</em>
              </h2>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: INK_SOFT, letterSpacing: '0.15em' }}>
                LAST 90 DAYS
              </span>
            </div>
            <NavHistoryChart snapshots={snapshots} />
          </section>
        )}

        {/* Allocation */}
        {assets.length > 0 && (
          <section className="grid md:grid-cols-5 gap-8 py-8" style={{ borderTop: `1px solid ${RULE}`, borderBottom: `1px solid ${RULE}` }}>
            <div className="md:col-span-2">
              <div className="flex items-baseline justify-between mb-4">
                <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 28, letterSpacing: '-0.01em' }}><em>Allocation</em></h2>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: INK_SOFT, letterSpacing: '0.15em' }}>BY CATEGORY</span>
              </div>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={allocation} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={95} innerRadius={55} stroke={PAPER} strokeWidth={3}>
                      {allocation.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: INK, border: 'none', color: PAPER, fontSize: 12, fontFamily: "'Manrope', sans-serif" }}
                      formatter={(v: any) => fmtMoney(Number(v))}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="md:col-span-3">
              <div className="flex items-baseline justify-between mb-4">
                <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 28, letterSpacing: '-0.01em' }}><em>Composition</em></h2>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: INK_SOFT, letterSpacing: '0.15em' }}>% OF ASSETS</span>
              </div>
              <div className="space-y-3">
                {allocation.map(a => (
                  <button
                    key={a.cat}
                    onClick={() => setFilterCat(a.cat === filterCat ? 'all' : a.cat)}
                    className="w-full text-left transition-opacity hover:opacity-80"
                    style={{ borderBottom: `1px solid ${RULE}`, paddingBottom: 10 }}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2.5">
                        <span style={{ width: 10, height: 10, background: a.color, display: 'inline-block' }}></span>
                        <span style={{ fontSize: 14, fontWeight: 500 }}>{a.label}</span>
                      </div>
                      <div className="flex items-center gap-4" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
                        <span style={{ color: INK_SOFT }}>{a.pct.toFixed(1)}%</span>
                        <span style={{ minWidth: 80, textAlign: 'right' }}>{fmtMoney(a.value, true)}</span>
                      </div>
                    </div>
                    <div style={{ height: 3, background: PAPER_DEEP, position: 'relative' }}>
                      <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${a.pct}%`, background: a.color }}></div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 py-5" style={{ borderTop: `1px solid ${RULE}` }}>
          <div className="flex items-center gap-2 px-3 py-1.5" style={{ border: `1px solid ${INK}`, background: PAPER }}>
            <Search size={13} strokeWidth={2} style={{ color: INK_SOFT }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search holdings…"
              className="outline-none bg-transparent"
              style={{ fontSize: 13, width: 180 }}
            />
          </div>
          <select
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
            className="px-3 py-1.5 outline-none cursor-pointer"
            style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 12, fontWeight: 500, letterSpacing: '0.03em' }}
          >
            <option value="all">All categories</option>
            <optgroup label="Assets">
              {Object.entries(ASSET_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </optgroup>
            <optgroup label="Liabilities">
              {Object.entries(LIABILITY_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </optgroup>
          </select>
        </div>

        {/* Assets table */}
        <Section
          title="Assets"
          icon={<ArrowUpCircle size={16} style={{ color: GAIN }} />}
          count={visibleAssets.length}
          totalLabel="Total"
          totalValue={fmtMoney(totals.assetValue)}
        >
          {visibleAssets.length === 0 ? (
            <EmptyRow message={assets.length === 0 ? 'No assets yet.' : 'No assets match your filters.'} />
          ) : (
            <Table
              rows={visibleAssets}
              kind="asset"
              canEdit={canEdit}
              onEdit={(h) => { setEditing(h); setFormKind(h.kind); setShowForm(true); }}
              onDelete={handleDelete}
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={toggleSort}
            />
          )}
        </Section>

        {/* Liabilities table */}
        {(liabilities.length > 0 || canEdit) && (
          <Section
            title="Liabilities"
            icon={<ArrowDownCircle size={16} style={{ color: LOSS }} />}
            count={visibleLiabilities.length}
            totalLabel="Total"
            totalValue={fmtMoney(totals.liabValue)}
          >
            {visibleLiabilities.length === 0 ? (
              <EmptyRow message={liabilities.length === 0 ? 'No liabilities recorded.' : 'No liabilities match your filters.'} />
            ) : (
              <Table
                rows={visibleLiabilities}
                kind="liability"
                canEdit={canEdit}
                onEdit={(h) => { setEditing(h); setFormKind(h.kind); setShowForm(true); }}
                onDelete={handleDelete}
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={toggleSort}
              />
            )}
          </Section>
        )}

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 pt-6 mt-4" style={{ borderTop: `1px solid ${INK}` }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.15em', color: INK_SOFT }}>
            <em style={{ fontFamily: "'Instrument Serif', serif", fontSize: 14, letterSpacing: 0, color: INK }}>The Ledger</em>
            <span style={{ marginLeft: 12 }}>
              · {role.toUpperCase()} · {userEmail.toUpperCase()}
            </span>
          </div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.1em', color: INK_SOFT }}>
            MARK AS OF {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}
          </div>
        </footer>
      </div>

      {showForm && (
        <HoldingForm
          initial={editing}
          defaultKind={formKind}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function Metric({ label, value, sub, big, tone }: {
  label: string; value: string; sub?: string | null; big?: boolean; tone?: 'gain' | 'loss';
}) {
  const color = tone === 'gain' ? GAIN : tone === 'loss' ? LOSS : INK;
  return (
    <div className="p-6" style={{ background: PAPER }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.2em', color: INK_SOFT, textTransform: 'uppercase', marginBottom: 12 }}>
        {label}
      </div>
      <div style={{
        fontFamily: "'Instrument Serif', serif",
        fontSize: big ? 'clamp(36px, 4.5vw, 56px)' : 'clamp(28px, 3.2vw, 40px)',
        lineHeight: 1, letterSpacing: '-0.015em', color,
      }}>
        {value}
      </div>
      {sub && (
        <div className="mt-2" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: tone ? color : INK_SOFT, letterSpacing: '0.04em' }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function Section({ title, icon, count, totalLabel, totalValue, children }: {
  title: string; icon: React.ReactNode; count: number;
  totalLabel: string; totalValue: string; children: React.ReactNode;
}) {
  return (
    <section className="py-6" style={{ borderTop: `1px solid ${RULE}` }}>
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          {icon}
          <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 28, letterSpacing: '-0.01em' }}>
            <em>{title}</em>
          </h2>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: INK_SOFT, marginLeft: 4 }}>
            ({count})
          </span>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: INK_SOFT }}>
          {totalLabel}: <span style={{ color: INK, fontWeight: 500 }}>{totalValue}</span>
        </div>
      </div>
      {children}
    </section>
  );
}

function EmptyRow({ message }: { message: string }) {
  return (
    <div className="py-8 text-center" style={{ border: `1px dashed ${INK}30`, color: INK_SOFT, fontSize: 13 }}>
      {message}
    </div>
  );
}

function Table({ rows, kind, canEdit, onEdit, onDelete, sortKey, sortDir, onSort }: {
  rows: Holding[]; kind: HoldingKind; canEdit: boolean;
  onEdit: (h: Holding) => void; onDelete: (h: Holding) => void;
  sortKey: string; sortDir: 'asc' | 'desc'; onSort: (k: any) => void;
}) {
  const showPL = kind === 'asset';
  const cols = showPL
    ? '1.4fr 0.7fr 0.9fr 0.9fr 0.9fr 0.6fr 0.4fr'
    : '1.6fr 0.8fr 1fr 1fr 0.4fr';

  return (
    <div style={{ borderTop: `1px solid ${INK}`, borderBottom: `1px solid ${INK}` }}>
      <div
        className="hidden md:grid items-center px-4 py-3"
        style={{
          gridTemplateColumns: cols, gap: 12,
          borderBottom: `1px solid ${INK}`,
          fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
          letterSpacing: '0.15em', color: INK_SOFT, textTransform: 'uppercase',
        }}
      >
        <SortHead label="Holding" k="name" sortKey={sortKey} sortDir={sortDir} onClick={onSort} />
        <span>Category</span>
        <SortHead label={showPL ? 'Cost' : 'Original'} k="cost_basis" sortKey={sortKey} sortDir={sortDir} onClick={onSort} align="right" />
        <SortHead label={showPL ? 'Value' : 'Balance'} k="value" sortKey={sortKey} sortDir={sortDir} onClick={onSort} align="right" />
        {showPL && <SortHead label="P&L" k="pl" sortKey={sortKey} sortDir={sortDir} onClick={onSort} align="right" />}
        {showPL && <SortHead label="Return" k="pct" sortKey={sortKey} sortDir={sortDir} onClick={onSort} align="right" />}
        <span></span>
      </div>
      {rows.map(h => (
        <Row key={h.id} h={h} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} cols={cols} showPL={showPL} />
      ))}
    </div>
  );
}

function SortHead({ label, k, sortKey, sortDir, onClick, align }: any) {
  const active = sortKey === k;
  return (
    <button
      onClick={() => onClick(k)}
      className="flex items-center gap-1 hover:opacity-70"
      style={{
        textAlign: align || 'left',
        justifyContent: align === 'right' ? 'flex-end' : 'flex-start',
        color: active ? INK : INK_SOFT,
        fontFamily: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit',
      }}
    >
      {label}
      <ArrowUpDown size={10} style={{ opacity: active ? 1 : 0.4 }} />
    </button>
  );
}

function Row({ h, canEdit, onEdit, onDelete, cols, showPL }: {
  h: Holding; canEdit: boolean;
  onEdit: (h: Holding) => void; onDelete: (h: Holding) => void;
  cols: string; showPL: boolean;
}) {
  const cat = getCategory(h.kind, h.category);
  const pl = Number(h.current_value) - Number(h.cost_basis);
  const pct = h.cost_basis > 0 ? (pl / h.cost_basis) * 100 : null;
  const Icon = cat.icon;

  return (
    <div
      className="grid items-center px-4 py-4 transition-colors hover:bg-[#EBE4D5]/40 group"
      style={{ gridTemplateColumns: cols, gap: 12, borderBottom: `1px solid ${RULE}`, fontSize: 14 }}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <div style={{ width: 28, height: 28, background: cat.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={14} style={{ color: cat.color }} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span style={{ fontWeight: 500 }} className="truncate">{h.name}</span>
              {h.ticker && (
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, padding: '2px 5px', background: PAPER_DEEP, color: INK_SOFT, letterSpacing: '0.05em' }}>
                  {h.ticker}
                </span>
              )}
            </div>
            {h.quantity && Number(h.quantity) !== 1 && (
              <div style={{ fontSize: 11, color: INK_SOFT, fontFamily: "'JetBrains Mono', monospace" }}>
                QTY {Number(h.quantity).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.1em', color: cat.color }}>
        {cat.short}
      </div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", textAlign: 'right' }}>{fmtMoney(Number(h.cost_basis))}</div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, textAlign: 'right' }}>{fmtMoney(Number(h.current_value))}</div>
      {showPL && (
        <div style={{ fontFamily: "'JetBrains Mono', monospace", color: pl >= 0 ? GAIN : LOSS, textAlign: 'right', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
          {pl >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
          {fmtMoney(pl)}
        </div>
      )}
      {showPL && (
        <div style={{ fontFamily: "'JetBrains Mono', monospace", color: pl >= 0 ? GAIN : LOSS, textAlign: 'right' }}>
          {pct === null ? '—' : fmtPct(pct)}
        </div>
      )}
      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {canEdit ? (
          <>
            <button onClick={() => onEdit(h)} className="p-1.5 hover:bg-[#171511]/10" title="Edit">
              <Edit2 size={13} />
            </button>
            <button onClick={() => onDelete(h)} className="p-1.5 hover:bg-[#8B3A2E]/10" title="Delete" style={{ color: LOSS }}>
              <Trash2 size={13} />
            </button>
          </>
        ) : (
          <span className="p-1.5" title="Read only" style={{ color: INK_SOFT }}><Lock size={12} /></span>
        )}
      </div>
    </div>
  );
}
