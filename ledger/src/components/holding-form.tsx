'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { ASSET_CATEGORIES, LIABILITY_CATEGORIES } from '@/lib/categories';
import type { Holding, HoldingDraft, HoldingKind } from '@/lib/types';

const PAPER = '#F4EFE6';
const INK = '#171511';
const INK_SOFT = '#3D372D';

interface FormProps {
  initial: Holding | null;
  defaultKind: HoldingKind;
  onClose: () => void;
  onSave: (draft: HoldingDraft) => void;
}

export default function HoldingForm({ initial, defaultKind, onClose, onSave }: FormProps) {
  const [kind, setKind] = useState<HoldingKind>(initial?.kind ?? defaultKind);
  const [name, setName] = useState(initial?.name ?? '');
  const [ticker, setTicker] = useState(initial?.ticker ?? '');
  const [category, setCategory] = useState(
    initial?.category ?? (defaultKind === 'asset' ? 'public_equity' : 'mortgage')
  );
  const [quantity, setQuantity] = useState<string>(String(initial?.quantity ?? 1));
  const [costBasis, setCostBasis] = useState<string>(String(initial?.cost_basis ?? ''));
  const [currentValue, setCurrentValue] = useState<string>(String(initial?.current_value ?? ''));
  const [acquired, setAcquired] = useState(initial?.acquired ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const onKindChange = (k: HoldingKind) => {
    setKind(k);
    // Reset category to a valid one for the new kind
    setCategory(k === 'asset' ? 'public_equity' : 'mortgage');
  };

  const cats = kind === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;

  const submit = () => {
    if (!name.trim()) return alert('Name is required.');
    onSave({
      kind, name: name.trim(),
      ticker: (ticker || '').trim() || null,
      category,
      quantity: Number(quantity) || 1,
      cost_basis: Number(costBasis) || 0,
      current_value: Number(currentValue) || 0,
      acquired: acquired || null,
      notes: notes.trim() || null,
    });
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4"
      style={{ background: '#17151199' }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl"
        style={{ background: PAPER, border: `1px solid ${INK}`, maxHeight: '90vh', overflowY: 'auto', fontFamily: "'Manrope', system-ui, sans-serif" }}
      >
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: `1px solid ${INK}` }}>
          <h3 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 26, letterSpacing: '-0.01em' }}>
            <em>{initial ? 'Edit holding' : 'New holding'}</em>
          </h3>
          <button onClick={onClose} className="p-1 hover:opacity-60"><X size={18} /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Field label="Type">
            <div className="flex gap-2">
              {(['asset', 'liability'] as HoldingKind[]).map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onKindChange(k)}
                  className="flex-1 px-3 py-2 text-sm capitalize"
                  style={{
                    border: `1px solid ${INK}`,
                    background: kind === k ? INK : 'transparent',
                    color: kind === k ? PAPER : INK,
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Name *">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={kind === 'asset' ? 'e.g. Hedera, Skatedex equity, Basquiat deck set' : 'e.g. Office mortgage, line of credit'}
              className="w-full px-3 py-2 outline-none"
              style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14 }}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2 outline-none cursor-pointer"
                style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14 }}
              >
                {Object.entries(cats).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Ticker / symbol (optional)">
              <input
                value={ticker}
                onChange={e => setTicker(e.target.value.toUpperCase())}
                placeholder="HBAR, AAPL…"
                className="w-full px-3 py-2 outline-none"
                style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14, fontFamily: "'JetBrains Mono', monospace" }}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity">
              <input
                type="number"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                step="any"
                className="w-full px-3 py-2 outline-none"
                style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14, fontFamily: "'JetBrains Mono', monospace" }}
              />
            </Field>
            <Field label={kind === 'asset' ? 'Cost basis ($)' : 'Original ($)'}>
              <input
                type="number"
                value={costBasis}
                onChange={e => setCostBasis(e.target.value)}
                step="any"
                className="w-full px-3 py-2 outline-none"
                style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14, fontFamily: "'JetBrains Mono', monospace" }}
              />
            </Field>
            <Field label={kind === 'asset' ? 'Current value ($)' : 'Balance ($)'}>
              <input
                type="number"
                value={currentValue}
                onChange={e => setCurrentValue(e.target.value)}
                step="any"
                className="w-full px-3 py-2 outline-none"
                style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14, fontFamily: "'JetBrains Mono', monospace" }}
              />
            </Field>
          </div>

          <Field label={kind === 'asset' ? 'Acquired (optional)' : 'Origination (optional)'}>
            <input
              type="date"
              value={acquired}
              onChange={e => setAcquired(e.target.value)}
              className="w-full px-3 py-2 outline-none"
              style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 14 }}
            />
          </Field>

          <Field label="Notes">
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Provenance, mark methodology, ownership %, anything you'd want a partner to know."
              className="w-full px-3 py-2 outline-none resize-none"
              style={{ border: `1px solid ${INK}`, background: PAPER, fontSize: 13 }}
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2 px-6 py-4" style={{ borderTop: `1px solid ${INK}` }}>
          <button onClick={onClose} className="px-4 py-2" style={{ border: `1px solid ${INK}`, fontSize: 13 }}>Cancel</button>
          <button onClick={submit} className="px-4 py-2 hover:opacity-85" style={{ background: INK, color: PAPER, fontSize: 13 }}>
            {initial ? 'Save changes' : 'Add holding'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.15em', color: INK_SOFT, textTransform: 'uppercase', marginBottom: 6 }}>
        {label}
      </div>
      {children}
    </label>
  );
}
