# The Ledger

Private balance sheet for personal + company holdings. Built on Next.js 15 (App Router) + Supabase. Designed for a single editor (you) and read-only partner access.

## What's in the box

- **Two workspaces** — Personal (just you) and Company (you edit, partners view). Workspace + member model is generic; add more later if you need.
- **Real balance sheet** — Assets and Liabilities are first-class. Net Worth = Assets − Liabilities, rolled up across the workspace.
- **Twelve asset categories** — public equity, crypto, private/venture, fund interests, real estate, art, collectibles, cash, equipment, vehicles, loans receivable, other.
- **Five liability categories** — mortgage, business loan, credit line, accounts payable, other.
- **Daily NAV snapshots** — pg_cron writes a snapshot every morning. Chart shows Net Worth, Assets, and Liabilities over time.
- **Magic-link auth** — Supabase passwordless. You invite partners by email; they get viewer access only.
- **RLS everywhere** — every row is gated by workspace membership. No client can read or write a workspace they don't belong to.

## Stack

| | |
|---|---|
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Auth + DB | Supabase (Postgres, RLS, magic link, pg_cron) |
| Styling | Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide |
| Deploy | Netlify + Supabase Cloud |

## Setup (one time)

### 1. Install dependencies

This scaffold ships with everything wired up — no `create-next-app` step needed.

```bash
cd ledger
npm install
```

### 2. Spin up Supabase

```bash
npx supabase init
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push   # applies the three migrations in supabase/migrations/
```

The migrations:
- `0001_schema.sql` — tables, indexes, types
- `0002_rls.sql` — row-level security policies
- `0003_snapshots.sql` — `take_nav_snapshot()` function and pg_cron schedule

Enable pg_cron in your Supabase dashboard under **Database → Extensions** before running the third migration if it's not already on.

### 3. Environment

Copy `.env.example` to `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Set the same values in **Netlify → Site settings → Environment variables**. Add the production URL to **Supabase → Authentication → URL Configuration → Redirect URLs**: `https://your-domain.netlify.app/auth/callback` (and any custom domain).

### 4. Bootstrap your workspaces

After your first sign-in, create your two workspaces. Easiest path: SQL editor in Supabase, run as service role:

```sql
-- Replace <your-uuid> with your auth.users.id
insert into workspaces (name, slug, type, owner_id) values
  ('Personal', 'personal', 'personal', '<your-uuid>'),
  ('Black Mountain Investment Group', 'bmi', 'company', '<your-uuid>');

insert into workspace_members (workspace_id, user_id, role)
select id, owner_id, 'owner' from workspaces where owner_id = '<your-uuid>';
```

### 5. Invite partners

The minimal flow (no UI for invites in this scaffold — you can add one):

```sql
-- Send them a Supabase magic link first (Authentication → Users → Invite user)
-- Once they have an account, grant them viewer access:
insert into workspace_members (workspace_id, user_id, role)
values (
  (select id from workspaces where slug = 'bmi'),
  '<their-uuid>',
  'viewer'
);
```

## Project structure

```
src/
├── middleware.ts                          # Auth guard
├── app/
│   ├── page.tsx                           # / → redirects based on auth + memberships
│   ├── login/page.tsx                     # Magic link form
│   ├── auth/callback/route.ts             # Supabase auth callback
│   └── workspace/[slug]/
│       ├── page.tsx                       # Server component, fetches data, gates by RLS
│       └── actions.ts                     # Server actions for CRUD
├── lib/
│   ├── supabase/{client,server,middleware}.ts
│   ├── categories.ts                      # Asset + liability category definitions
│   └── types.ts                           # Shared TS types
└── components/
    ├── ledger.tsx                         # Main dashboard (client)
    ├── holding-form.tsx                   # Add/edit modal
    ├── nav-history-chart.tsx              # NAV over time
    └── workspace-switcher.tsx             # Personal ⇄ Company

supabase/migrations/                       # SQL — schema, RLS, snapshots
```

## Read-only enforcement

Three layers, defense in depth:

1. **RLS policy** on `holdings` blocks INSERT/UPDATE/DELETE for `viewer` role members.
2. **Server actions** check the role before any mutation and throw if the user isn't an editor.
3. **UI** hides the New, Edit, and Delete controls when the current user's role is `viewer`.

You can never accidentally show a partner a button that does nothing — the role flows from the DB to the UI.

## Adding price feeds (later)

The scaffold marks values manually, which is correct for art, private equity, real estate, and fund interests. For public equities and crypto, add a second edge function that hits CoinGecko (free) or Finnhub (free tier) and updates `current_value` on holdings where `auto_price = true`. There's a column for that flag in the schema; the function is left as an exercise — happy to write it when you're ready.

## Deploy to Netlify

1. Push the repo to GitHub.
2. In Netlify: **Add new site → Import an existing project → GitHub** → pick the repo. Netlify auto-detects Next.js and uses the included `netlify.toml`.
3. Add the three environment variables under **Site settings → Environment variables** (use the production URL for `NEXT_PUBLIC_SITE_URL`, e.g. `https://your-site.netlify.app`).
4. Trigger a deploy.
5. Back in Supabase: **Authentication → URL Configuration**, add your Netlify URL to both **Site URL** and **Redirect URLs** (with `/auth/callback` appended).

The `@netlify/plugin-nextjs` plugin handles SSR, server actions, and middleware automatically — nothing else to configure.

Push migrations on schema change with `npx supabase db push`. The pg_cron snapshot job runs in Supabase regardless of whether Netlify is up, so your history chart keeps building even when nobody's logged in.

## Local development

```bash
npm install
npm run dev
```

App is at `http://localhost:3000`. Magic links from Supabase will redirect to `http://localhost:3000/auth/callback` as long as that URL is in your Supabase redirect list.
