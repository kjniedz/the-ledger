'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { HoldingDraft } from '@/lib/types';

async function assertEditor(workspaceId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single();

  if (!membership || (membership.role !== 'owner' && membership.role !== 'editor')) {
    throw new Error('Forbidden — viewers cannot modify holdings.');
  }
  return { supabase, user };
}

export async function createHolding(
  workspaceId: string,
  slug: string,
  draft: HoldingDraft
) {
  const { supabase, user } = await assertEditor(workspaceId);

  const { error } = await supabase.from('holdings').insert({
    workspace_id: workspaceId,
    kind: draft.kind,
    category: draft.category,
    name: draft.name,
    ticker: draft.ticker || null,
    quantity: draft.quantity,
    cost_basis: draft.cost_basis,
    current_value: draft.current_value,
    acquired: draft.acquired || null,
    notes: draft.notes || null,
    created_by: user.id,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/workspace/${slug}`);
}

export async function updateHolding(
  workspaceId: string,
  slug: string,
  id: string,
  draft: HoldingDraft
) {
  const { supabase } = await assertEditor(workspaceId);

  const { error } = await supabase
    .from('holdings')
    .update({
      kind: draft.kind,
      category: draft.category,
      name: draft.name,
      ticker: draft.ticker || null,
      quantity: draft.quantity,
      cost_basis: draft.cost_basis,
      current_value: draft.current_value,
      acquired: draft.acquired || null,
      notes: draft.notes || null,
    })
    .eq('id', id)
    .eq('workspace_id', workspaceId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workspace/${slug}`);
}

export async function deleteHolding(
  workspaceId: string,
  slug: string,
  id: string
) {
  const { supabase } = await assertEditor(workspaceId);

  const { error } = await supabase
    .from('holdings')
    .delete()
    .eq('id', id)
    .eq('workspace_id', workspaceId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workspace/${slug}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
