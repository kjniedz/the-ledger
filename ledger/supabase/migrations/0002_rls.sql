-- ============================================================
-- The Ledger — Row Level Security
-- ============================================================

-- Enable RLS
alter table workspaces        enable row level security;
alter table workspace_members enable row level security;
alter table holdings          enable row level security;
alter table nav_snapshots     enable row level security;

-- ----------------------------------------
-- Helpers
-- ----------------------------------------
-- Returns the role a user has in a given workspace, or null.
create or replace function membership_role(_workspace_id uuid)
returns member_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from workspace_members
  where workspace_id = _workspace_id
    and user_id = auth.uid()
  limit 1
$$;

-- Convenience: is the user any kind of member?
create or replace function is_member(_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from workspace_members
    where workspace_id = _workspace_id
      and user_id = auth.uid()
  )
$$;

-- Convenience: can the user write?
create or replace function can_edit(_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select membership_role(_workspace_id) in ('owner', 'editor')
$$;

-- ----------------------------------------
-- Workspaces
-- ----------------------------------------
-- Visible to any member.
create policy "workspaces_select_member"
  on workspaces for select
  using (is_member(id));

-- Only the owner can update or delete the workspace itself.
create policy "workspaces_update_owner"
  on workspaces for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "workspaces_delete_owner"
  on workspaces for delete
  using (owner_id = auth.uid());

-- Authenticated users can create workspaces (they become owner).
create policy "workspaces_insert_authed"
  on workspaces for insert
  with check (owner_id = auth.uid());

-- ----------------------------------------
-- Workspace members
-- ----------------------------------------
-- A member can see who else is in the workspace.
create policy "members_select_member"
  on workspace_members for select
  using (is_member(workspace_id));

-- Only the workspace owner manages membership.
create policy "members_insert_owner"
  on workspace_members for insert
  with check (
    exists (select 1 from workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

create policy "members_update_owner"
  on workspace_members for update
  using (
    exists (select 1 from workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

create policy "members_delete_owner"
  on workspace_members for delete
  using (
    exists (select 1 from workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

-- ----------------------------------------
-- Holdings
-- ----------------------------------------
-- Read: any member (including viewers).
create policy "holdings_select_member"
  on holdings for select
  using (is_member(workspace_id));

-- Write: only owners or editors.
create policy "holdings_insert_editor"
  on holdings for insert
  with check (can_edit(workspace_id));

create policy "holdings_update_editor"
  on holdings for update
  using (can_edit(workspace_id))
  with check (can_edit(workspace_id));

create policy "holdings_delete_editor"
  on holdings for delete
  using (can_edit(workspace_id));

-- ----------------------------------------
-- NAV snapshots
-- ----------------------------------------
-- Read: any member. Snapshots are always written by the cron job
-- via security-definer function, so no INSERT policy is needed for users.
create policy "snapshots_select_member"
  on nav_snapshots for select
  using (is_member(workspace_id));
