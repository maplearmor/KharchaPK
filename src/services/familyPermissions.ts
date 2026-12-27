/**
 * Role-based family access control (RBAC) helpers for KharchaPK.
 * Protects private wallet balances & transactions from unauthorized viewers.
 */

import type {
  HouseholdMembership,
  HouseholdPermission,
  HouseholdRole,
} from '../types/domainV2';

export interface RolePermissionTemplate {
  canViewSharedLedger: boolean;
  canEditSharedBills: boolean;
  canManageBudgets: boolean;
  canManageMembers: boolean;
  canViewPrivateWallets: boolean;
  canExportReports: boolean;
}

export const ROLE_TEMPLATES: Record<HouseholdRole, RolePermissionTemplate> = {
  owner: {
    canViewSharedLedger: true,
    canEditSharedBills: true,
    canManageBudgets: true,
    canManageMembers: true,
    canViewPrivateWallets: true,
    canExportReports: true,
  },
  admin: {
    canViewSharedLedger: true,
    canEditSharedBills: true,
    canManageBudgets: true,
    canManageMembers: false,
    canViewPrivateWallets: false,
    canExportReports: true,
  },
  member: {
    canViewSharedLedger: true,
    canEditSharedBills: false,
    canManageBudgets: false,
    canManageMembers: false,
    canViewPrivateWallets: false,
    canExportReports: false,
  },
  viewer: {
    canViewSharedLedger: true,
    canEditSharedBills: false,
    canManageBudgets: false,
    canManageMembers: false,
    canViewPrivateWallets: false,
    canExportReports: false,
  },
};

/** Returns true if the given membership + permission set may view a wallet balance. */
export function canViewWallet(
  membership: HouseholdMembership,
  permission: HouseholdPermission | undefined,
  walletId: string
): boolean {
  if (membership.role === 'owner') return true;
  if (membership.privateWalletIds.includes(walletId)) return true;
  return Boolean(permission?.canViewPrivateWallets);
}

/** Filters a list of wallets down to those visible to the active member/role. */
export function filterVisibleWallets<T extends { id: string }>(
  wallets: ReadonlyArray<T>,
  membership: HouseholdMembership,
  permission: HouseholdPermission | undefined,
  allMemberships: ReadonlyArray<HouseholdMembership>
): T[] {
  if (membership.role === 'owner' || permission?.canViewPrivateWallets) {
    return [...wallets];
  }
  const privateToOthers = new Set<string>();
  for (const m of allMemberships) {
    if (m.id === membership.id) continue;
    for (const wid of m.privateWalletIds) privateToOthers.add(wid);
  }
  return wallets.filter((w) => !privateToOthers.has(w.id));
}
