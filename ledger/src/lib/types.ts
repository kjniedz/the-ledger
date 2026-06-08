export type WorkspaceType = 'personal' | 'company';
export type MemberRole = 'owner' | 'editor' | 'viewer';
export type HoldingKind = 'asset' | 'liability';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  type: WorkspaceType;
  owner_id: string;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
}

export interface Holding {
  id: string;
  workspace_id: string;
  kind: HoldingKind;
  category: string;
  name: string;
  ticker: string | null;
  quantity: number;
  cost_basis: number;
  current_value: number;
  acquired: string | null;
  notes: string | null;
  auto_price: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NavSnapshot {
  id: string;
  workspace_id: string;
  taken_at: string;
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  by_category: Record<string, number>;
}

export type HoldingDraft = Pick<
  Holding,
  'kind' | 'category' | 'name' | 'ticker' | 'quantity' | 'cost_basis' | 'current_value' | 'acquired' | 'notes'
>;
