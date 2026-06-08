'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ChevronDown, User, Briefcase } from 'lucide-react';
import type { Workspace } from '@/lib/types';

const PAPER = '#F4EFE6';
const INK = '#171511';
const INK_SOFT = '#3D372D';

export default function WorkspaceSwitcher({ current, all }: { current: Workspace; all: Workspace[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (all.length <= 1) {
    return <span style={{ color: INK }}>{current.name.toUpperCase()}</span>;
  }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 hover:opacity-70"
        style={{ color: INK, fontFamily: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit' }}
      >
        {current.name.toUpperCase()}
        <ChevronDown size={11} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && (
        <div
          className="absolute left-0 mt-2 z-40 min-w-[220px]"
          style={{ background: PAPER, border: `1px solid ${INK}` }}
        >
          {all.map(w => {
            const Icon = w.type === 'personal' ? User : Briefcase;
            const active = w.id === current.id;
            return (
              <Link
                key={w.id}
                href={`/workspace/${w.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 hover:bg-[#EBE4D5]"
                style={{
                  fontFamily: "'Manrope', system-ui, sans-serif",
                  fontSize: 13, letterSpacing: 0,
                  color: INK,
                  textTransform: 'none',
                  background: active ? '#EBE4D5' : 'transparent',
                  borderBottom: `1px solid ${INK}10`,
                }}
              >
                <Icon size={13} style={{ color: INK_SOFT }} />
                <span style={{ fontWeight: active ? 500 : 400 }}>{w.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
