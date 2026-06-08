import {
  TrendingUp, Coins, Building2, Landmark, Layers, Palette, Gem, Banknote,
  Wrench, Car, HandCoins, MoreHorizontal,
  Home, Briefcase, CreditCard, Receipt
} from 'lucide-react';

export interface CategoryDef {
  key: string;
  label: string;
  short: string;
  color: string;
  icon: any;
}

export const ASSET_CATEGORIES: Record<string, CategoryDef> = {
  public_equity:    { key: 'public_equity', label: 'Public Equity',     short: 'EQUITY',  color: '#3A4A6B', icon: TrendingUp },
  crypto:           { key: 'crypto',        label: 'Digital Assets',    short: 'CRYPTO',  color: '#A66B2C', icon: Coins },
  private:          { key: 'private',       label: 'Private / Venture', short: 'PRIVATE', color: '#5C4A3A', icon: Building2 },
  fund:             { key: 'fund',          label: 'Fund Interest',     short: 'FUND',    color: '#2F5D3A', icon: Landmark },
  real_estate:      { key: 'real_estate',   label: 'Real Estate',       short: 'RE',      color: '#6B4A3A', icon: Layers },
  art:              { key: 'art',           label: 'Art',               short: 'ART',     color: '#722E3F', icon: Palette },
  collectible:      { key: 'collectible',   label: 'Collectibles',      short: 'COLLECT', color: '#4A4A2F', icon: Gem },
  cash:             { key: 'cash',          label: 'Cash & Equivalents',short: 'CASH',    color: '#3D372D', icon: Banknote },
  equipment:        { key: 'equipment',     label: 'Equipment',         short: 'EQUIP',   color: '#54625A', icon: Wrench },
  vehicle:          { key: 'vehicle',       label: 'Vehicles',          short: 'VEHICLE', color: '#475569', icon: Car },
  loan_receivable:  { key: 'loan_receivable', label: 'Loans Receivable',short: 'LOAN-R',  color: '#7A6A2F', icon: HandCoins },
  other_asset:      { key: 'other_asset',   label: 'Other Assets',      short: 'OTHER',   color: '#5A5A5A', icon: MoreHorizontal },
};

export const LIABILITY_CATEGORIES: Record<string, CategoryDef> = {
  mortgage:         { key: 'mortgage',         label: 'Mortgage',         short: 'MORT',    color: '#5C2E2E', icon: Home },
  business_loan:    { key: 'business_loan',    label: 'Business Loan',    short: 'BIZLOAN', color: '#702E3F', icon: Briefcase },
  credit_line:      { key: 'credit_line',      label: 'Credit Line',      short: 'CREDIT',  color: '#8B3A2E', icon: CreditCard },
  accounts_payable: { key: 'accounts_payable', label: 'Accounts Payable', short: 'AP',      color: '#6B4A2E', icon: Receipt },
  other_liability:  { key: 'other_liability',  label: 'Other Liabilities',short: 'OTHER',   color: '#5A3A3A', icon: MoreHorizontal },
};

export function getCategory(kind: 'asset' | 'liability', key: string): CategoryDef {
  const map = kind === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;
  return map[key] || { key, label: key, short: key.toUpperCase(), color: '#3D372D', icon: MoreHorizontal };
}
