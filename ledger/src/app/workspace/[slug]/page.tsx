import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Ledger from '@/components/ledger';
import type { Holding, NavSnapshot, Workspace, MemberRole } from '@/lib/types';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function WorkspacePage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Workspace (RLS will filter to ones the user can see)
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (!workspace) notFound();

  // Membership + role
  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspace.id)
    .eq('user_id', user.id)
    .single();

  if (!membership) notFound();
  const role = membership.role as MemberRole;
  const canEdit = role === 'owner' || role === 'editor';

  // All workspaces this user has access to (for switcher)
  const { data: allMemberships } = await supabase
    .from('workspace_members')
    .select('workspaces!inner(id, name, slug, type, owner_id, created_at)')
    .eq('user_id', user.id);

  const allWorkspaces: Workspace[] =
    (allMemberships ?? []).map((m: any) => m.workspaces);

  // Holdings for this workspace
  const { data: holdings } = await supabase
    .from('holdings')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('current_value', { ascending: false });

  // Last 90 days of snapshots
  const ninety = new Date();
  ninety.setDate(ninety.getDate() - 90);
  const { data: snapshots } = await supabase
    .from('nav_snapshots')
    .select('*')
    .eq('workspace_id', workspace.id)
    .gte('taken_at', ninety.toISOString())
    .order('taken_at', { ascending: true });

  return (
    <Ledger
      workspace={workspace as Workspace}
      role={role}
      canEdit={canEdit}
      allWorkspaces={allWorkspaces}
      holdings={(holdings ?? []) as Holding[]}
      snapshots={(snapshots ?? []) as NavSnapshot[]}
      userEmail={user.email ?? ''}
    />
  );
}
