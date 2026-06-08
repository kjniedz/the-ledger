-- ============================================================
-- The Ledger — Schema
-- ============================================================

-- Enable extensions
create extension if not exists "uuid-ossp";

-- ----------------------------------------
-- Workspaces
-- ----------------------------------------
create type workspace_type as enum ('personal', 'company');

create table workspaces (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  slug        text not null unique,
  type        workspace_type not null,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index idx_workspaces_owner on workspaces(owner_id);

-- ----------------------------------------
-- Members
-- ----------------------------------------
create type member_role as enum ('owner', 'editor', 'viewer');

create table workspace_members (
  id            uuid primary key default uuid_generate_v4(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          member_role not null default 'viewer',
  created_at    timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index idx_members_user on workspace_members(user_id);
create index idx_members_workspace on workspace_members(workspace_id);

-- ----------------------------------------
-- Holdings (assets and liabilities)
-- ----------------------------------------
create type holding_kind as enum ('asset', 'liability');

create table holdings (
  id              uuid primary key default uuid_generate_v4(),
  workspace_id    uuid not null references workspaces(id) on delete cascade,
  kind            holding_kind not null default 'asset',
  category        text not null,
  -- Asset categories: public_equity | crypto | private | fund | real_estate
  --                 | art | collectible | cash | equipment | vehicle
  --                 | loan_receivable | other_asset
  -- Liability categories: mortgage | business_loan | credit_line
  --                     | accounts_payable | other_liability
  name            text not null,
  ticker          text,
  quantity        numeric(20, 8) default 1,
  cost_basis      numeric(20, 2) default 0,
  -- For assets: what you paid. For liabilities: original principal.
  current_value   numeric(20, 2) default 0,
  -- For assets: current mark. For liabilities: outstanding balance.
  acquired        date,
  notes           text,
  auto_price      boolean default false,
  -- Reserved for future price-feed integration (CoinGecko, etc.)
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_holdings_workspace on holdings(workspace_id);
create index idx_holdings_kind on holdings(workspace_id, kind);
create index idx_holdings_category on holdings(workspace_id, category);

-- Auto-update updated_at
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger holdings_updated_at
  before update on holdings
  for each row execute function set_updated_at();

-- ----------------------------------------
-- NAV Snapshots
-- ----------------------------------------
create table nav_snapshots (
  id                  uuid primary key default uuid_generate_v4(),
  workspace_id        uuid not null references workspaces(id) on delete cascade,
  taken_at            timestamptz not null default now(),
  total_assets        numeric(20, 2) not null default 0,
  total_liabilities   numeric(20, 2) not null default 0,
  net_worth           numeric(20, 2) not null default 0,
  by_category         jsonb not null default '{}'::jsonb
);

create index idx_snapshots_workspace_time on nav_snapshots(workspace_id, taken_at desc);
