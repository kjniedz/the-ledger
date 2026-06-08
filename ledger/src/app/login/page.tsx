'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{
        background: '#F4EFE6',
        color: '#171511',
        backgroundImage: 'radial-gradient(#17151108 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        fontFamily: "'Manrope', system-ui, sans-serif",
      }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
      />
      <div className="w-full max-w-sm">
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 11,
            letterSpacing: '0.18em',
            color: '#3D372D',
            marginBottom: 8,
          }}
        >
          THE LEDGER · PRIVATE ACCESS
        </div>
        <h1
          style={{
            fontFamily: "'Instrument Serif', serif",
            fontSize: 56,
            lineHeight: 0.95,
            letterSpacing: '-0.02em',
            marginBottom: 24,
          }}
        >
          <em>Sign in.</em>
        </h1>

        {sent ? (
          <p style={{ fontSize: 14, color: '#3D372D' }}>
            Check <strong>{email}</strong> for a magic link. You can close this tab.
          </p>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full px-3 py-2.5 outline-none"
              style={{ border: '1px solid #171511', background: '#F4EFE6', fontSize: 14 }}
            />
            <button
              disabled={busy}
              className="w-full px-4 py-2.5 disabled:opacity-50"
              style={{ background: '#171511', color: '#F4EFE6', fontSize: 13, fontWeight: 500 }}
            >
              {busy ? 'Sending…' : 'Send magic link'}
            </button>
            {error && (
              <p style={{ fontSize: 12, color: '#8B3A2E' }}>{error}</p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
