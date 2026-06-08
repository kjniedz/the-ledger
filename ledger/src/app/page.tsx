import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Find workspaces this user is a member of, prefer 'personal' if owner
  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces!inner(slug, type, owner_id)')
    .eq('user_id', user.id);

  if (!memberships || memberships.length === 0) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F4EFE6',
          color: '#171511',
          padding: 24,
          fontFamily: "'Manrope', system-ui, sans-serif",
          textAlign: 'center',
        }}
      >
        <div>
          <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 48, marginBottom: 8 }}>
            <em>No workspaces yet.</em>
          </h1>
          <p style={{ color: '#3D372D' }}>
            Ask the workspace owner to grant you access, or seed your first workspace via SQL (see README).
          </p>
        </div>
      </div>
    );
  }

  // Prefer personal workspace owned by the user
  const preferred =
    memberships.find((m: any) => m.workspaces.type === 'personal' && m.workspaces.owner_id === user.id) ||
    memberships[0];

  redirect(`/workspace/${(preferred as any).workspaces.slug}`);
}
