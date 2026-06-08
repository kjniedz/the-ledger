-- ============================================================
-- The Ledger — Daily NAV snapshots via pg_cron
-- ============================================================

-- Enable pg_cron (also enable in Supabase Dashboard → Database → Extensions)
create extension if not exists pg_cron;

-- ----------------------------------------
-- Snapshot function
-- ----------------------------------------
-- For every workspace, compute totals and category breakdown,
-- then insert a row into nav_snapshots.
create or replace function take_nav_snapshot()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ws record;
  assets_total numeric;
  liabilities_total numeric;
  category_breakdown jsonb;
begin
  for ws in select id from workspaces loop
    select coalesce(sum(current_value), 0) into assets_total
    from holdings where workspace_id = ws.id and kind = 'asset';

    select coalesce(sum(current_value), 0) into liabilities_total
    from holdings where workspace_id = ws.id and kind = 'liability';

    select coalesce(jsonb_object_agg(category, total), '{}'::jsonb) into category_breakdown
    from (
      select category, sum(current_value) as total
      from holdings
      where workspace_id = ws.id and kind = 'asset'
      group by category
    ) sub;

    insert into nav_snapshots (
      workspace_id, taken_at, total_assets, total_liabilities, net_worth, by_category
    ) values (
      ws.id, now(), assets_total, liabilities_total,
      assets_total - liabilities_total, category_breakdown
    );
  end loop;
end;
$$;

-- ----------------------------------------
-- Schedule daily at 06:00 UTC (~midnight Mountain)
-- ----------------------------------------
-- Wrapped so re-running the migration is idempotent.
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'daily-nav-snapshot') then
    perform cron.schedule(
      'daily-nav-snapshot',
      '0 6 * * *',
      $cron$select take_nav_snapshot();$cron$
    );
  end if;
end $$;

-- ----------------------------------------
-- Manual trigger (call this once after seeding to get a baseline)
-- ----------------------------------------
-- select take_nav_snapshot();
