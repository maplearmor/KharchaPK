import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Lock,
  Eye,
  Plus,
  History,
  Info,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ROLE_TEMPLATES, filterVisibleWallets } from '../services/familyPermissions';
import { formatPkr } from '../utils/hijri';
import type {
  HouseholdMembership,
  HouseholdPermission,
  HouseholdRole,
} from '../types/domainV2';

const PERMISSION_KEYS: ReadonlyArray<{
  key: keyof Omit<
    HouseholdPermission,
    'id' | 'createdAt' | 'updatedAt' | 'archivedAt' | 'syncStatus' | 'membershipId'
  >;
  en: string;
  ur: string;
}> = [
  { key: 'canViewSharedLedger', en: 'View shared ledger', ur: 'مشترکہ کھاتہ دیکھیں' },
  { key: 'canEditSharedBills', en: 'Edit shared bills', ur: 'مشترکہ بلز میں ترمیم' },
  { key: 'canManageBudgets', en: 'Manage budgets', ur: 'بجٹ کا انتظام' },
  { key: 'canManageMembers', en: 'Manage members', ur: 'اراکین کا انتظام' },
  { key: 'canViewPrivateWallets', en: 'View private wallets', ur: 'ذاتی والٹس دیکھیں' },
  { key: 'canExportReports', en: 'Export reports', ur: 'رپورٹس برآمد کریں' },
];

const ROLES: HouseholdRole[] = ['owner', 'admin', 'member', 'viewer'];

export const FamilyFinanceView: React.FC = () => {
  const { state, updateDomainV2, notify } = useStore();
  const isUr = state.settings.language === 'ur';

  const memberships = state.domainV2?.householdMemberships ?? [];
  const permissions = state.domainV2?.householdPermissions ?? [];
  const auditLog = state.domainV2?.auditLog ?? [];

  const [previewMembershipId, setPreviewMembershipId] = useState<string>('');
  const [selectedFamilyMemberId, setSelectedFamilyMemberId] = useState<string>(
    state.familyMembers[0]?.id ?? ''
  );
  const [newRole, setNewRole] = useState<HouseholdRole>('member');
  const [customName, setCustomName] = useState('');

  const roleLabel = (role: HouseholdRole) => {
    if (!isUr) return role.charAt(0).toUpperCase() + role.slice(1);
    if (role === 'owner') return 'مالک (Owner)';
    if (role === 'admin') return 'منتظم (Admin)';
    if (role === 'member') return 'رکن (Member)';
    return 'صرف ناظر (Viewer)';
  };

  const getPermissionFor = (membershipId: string, role: HouseholdRole): HouseholdPermission => {
    const existing = permissions.find((p) => p.membershipId === membershipId);
    if (existing) return existing;
    const tpl = ROLE_TEMPLATES[role];
    const now = new Date().toISOString();
    return {
      id: `perm-${membershipId}`,
      membershipId,
      ...tpl,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
  };

  const activePreviewMember = useMemo(() => {
    if (!previewMembershipId) return memberships[0];
    return memberships.find((m) => m.id === previewMembershipId) ?? memberships[0];
  }, [memberships, previewMembershipId]);

  const previewVisibleWallets = useMemo(() => {
    if (!activePreviewMember) return state.wallets;
    const perm = getPermissionFor(activePreviewMember.id, activePreviewMember.role);
    return filterVisibleWallets(state.wallets, activePreviewMember, perm, memberships);
  }, [activePreviewMember, memberships, permissions, state.wallets]);

  const handleSeedFromFamily = () => {
    if (state.familyMembers.length === 0) {
      notify(isUr ? 'پہلے ترتیبات میں خاندان کے افراد شامل کریں۔' : 'Add family members in Settings first.');
      return;
    }
    const now = new Date().toISOString();
    updateDomainV2(
      (domain) => {
        const existingMemberIds = new Set(domain.householdMemberships.map((m) => m.memberId));
        const addedMemberships: HouseholdMembership[] = [];
        const addedPerms: HouseholdPermission[] = [];

        state.familyMembers.forEach((fm, idx) => {
          if (existingMemberIds.has(fm.id)) return;
          const role: HouseholdRole =
            domain.householdMemberships.length === 0 && idx === 0
              ? 'owner'
              : fm.relation === 'wife'
                ? 'admin'
                : 'member';
          const msId = `ms-${fm.id}`;
          addedMemberships.push({
            id: msId,
            memberId: fm.id,
            displayName: fm.name,
            role,
            privateWalletIds: [],
            inviteStatus: 'active',
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          });
          addedPerms.push({
            id: `perm-${msId}`,
            membershipId: msId,
            ...ROLE_TEMPLATES[role],
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          });
        });

        return {
          ...domain,
          householdMemberships: [...domain.householdMemberships, ...addedMemberships],
          householdPermissions: [...domain.householdPermissions, ...addedPerms],
        };
      },
      {
        entityTable: 'householdMemberships',
        entityId: 'seed',
        action: 'create',
        summary: 'Synced household RBAC memberships from family profiles',
      }
    );
    notify(isUr ? 'خاندان کے افراد شامل کر دیے گئے۔' : 'Family members synced to permissions.');
  };

  const handleAddMembership = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedFm = state.familyMembers.find((f) => f.id === selectedFamilyMemberId);
    const displayName = (customName.trim() || matchedFm?.name || '').trim();
    if (!displayName) return;

    const now = new Date().toISOString();
    const msId = `ms-${Date.now()}`;
    const memberId = matchedFm?.id || `local-${Date.now()}`;

    updateDomainV2(
      (domain) => ({
        ...domain,
        householdMemberships: [
          ...domain.householdMemberships,
          {
            id: msId,
            memberId,
            displayName,
            role: newRole,
            privateWalletIds: [],
            inviteStatus: 'active',
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          },
        ],
        householdPermissions: [
          ...domain.householdPermissions,
          {
            id: `perm-${msId}`,
            membershipId: msId,
            ...ROLE_TEMPLATES[newRole],
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          },
        ],
      }),
      {
        entityTable: 'householdMemberships',
        entityId: msId,
        action: 'create',
        summary: `Added household member ${displayName} (${newRole})`,
      }
    );
    setCustomName('');
    notify(isUr ? `${displayName} شامل کر دیا گیا۔` : `Added ${displayName} as ${newRole}.`);
  };

  const handleRoleChange = (membershipId: string, nextRole: HouseholdRole) => {
    const now = new Date().toISOString();
    updateDomainV2(
      (domain) => {
        const nextMemberships = domain.householdMemberships.map((m) =>
          m.id === membershipId ? { ...m, role: nextRole, updatedAt: now } : m
        );
        const tpl = ROLE_TEMPLATES[nextRole];
        const hasPerm = domain.householdPermissions.some((p) => p.membershipId === membershipId);
        const nextPerms = hasPerm
          ? domain.householdPermissions.map((p) =>
              p.membershipId === membershipId ? { ...p, ...tpl, updatedAt: now } : p
            )
          : [
              ...domain.householdPermissions,
              {
                id: `perm-${membershipId}`,
                membershipId,
                ...tpl,
                createdAt: now,
                updatedAt: now,
                syncStatus: 'local_only' as const,
              },
            ];
        return {
          ...domain,
          householdMemberships: nextMemberships,
          householdPermissions: nextPerms,
        };
      },
      {
        entityTable: 'householdMemberships',
        entityId: membershipId,
        action: 'update',
        summary: `Changed role to ${nextRole} (template applied)`,
      }
    );
  };

  const handleTogglePermission = (
    membership: HouseholdMembership,
    permKey: (typeof PERMISSION_KEYS)[number]['key']
  ) => {
    const current = getPermissionFor(membership.id, membership.role);
    const nextVal = !current[permKey];
    const now = new Date().toISOString();
    updateDomainV2(
      (domain) => {
        const hasPerm = domain.householdPermissions.some((p) => p.membershipId === membership.id);
        const nextPerms = hasPerm
          ? domain.householdPermissions.map((p) =>
              p.membershipId === membership.id
                ? { ...p, [permKey]: nextVal, updatedAt: now }
                : p
            )
          : [
              ...domain.householdPermissions,
              { ...current, [permKey]: nextVal, updatedAt: now },
            ];
        return { ...domain, householdPermissions: nextPerms };
      },
      {
        entityTable: 'householdPermissions',
        entityId: membership.id,
        action: 'update',
        summary: `${membership.displayName}: ${permKey} → ${nextVal}`,
      }
    );
  };

  const handleTogglePrivateWallet = (membershipId: string, walletId: string) => {
    const now = new Date().toISOString();
    updateDomainV2(
      (domain) => ({
        ...domain,
        householdMemberships: domain.householdMemberships.map((m) => {
          if (m.id !== membershipId) return m;
          const exists = m.privateWalletIds.includes(walletId);
          return {
            ...m,
            privateWalletIds: exists
              ? m.privateWalletIds.filter((id) => id !== walletId)
              : [...m.privateWalletIds, walletId],
            updatedAt: now,
          };
        }),
      }),
      {
        entityTable: 'householdMemberships',
        entityId: membershipId,
        action: 'update',
        summary: `Updated private wallet access (${walletId})`,
      }
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Honest Cloud-Sync Disclaimer */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface">
                {isUr ? 'خاندان کے حقوق اور آڈٹ لاگ' : 'Family Finance & Permissions'}
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                {isUr
                  ? 'اراکین کے کردار (Owner, Admin, Member, Viewer)، ذاتی والٹ کی رازداری اور تمام تبدیلیوں کا آڈٹ۔'
                  : 'Configure role-based access (Owner, Admin, Member, Viewer), isolate private wallets, and inspect the audit trail.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedFromFamily}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold hover:opacity-90"
          >
            <Users className="w-3.5 h-3.5" />
            {isUr ? 'خاندان کے افراد سے ہم آہنگ کریں' : 'Sync From Family Profiles'}
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-low text-xs text-on-surface-variant flex items-start gap-2.5">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>
            {isUr
              ? 'نوٹ: مختلف ڈیوائسز پر خاندانی دعوت نامے اور ریئل ٹائم سنک کے لیے محفوظ کلاؤڈ بیک اینڈ (Cloud Sync) درکار ہوتا ہے۔ فی الحال تمام اختیارات اس ڈیوائس پر آف لائن محفوظ اور نافذ ہیں۔'
              : 'Note: Multi-device invitations and live family cloud sync require an authenticated cloud backend (not enabled in offline-local mode). Rules configured here apply locally on this device.'}
          </p>
        </div>
      </section>

      {/* Add Member + Live Role Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            <h2 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'رکن شامل کریں' : 'Add Member Role'}
            </h2>
          </div>

          <form onSubmit={handleAddMembership} className="flex flex-col gap-2.5">
            {state.familyMembers.length > 0 && (
              <select
                value={selectedFamilyMemberId}
                onChange={(e) => setSelectedFamilyMemberId(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface"
              >
                {state.familyMembers.map((fm) => (
                  <option key={fm.id} value={fm.id}>
                    {fm.name} ({fm.relation})
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={isUr ? 'اختیاری: نیا نام لکھیں' : 'Optional: custom member name'}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface"
            />
            <div className="flex gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as HouseholdRole)}
                className="flex-1 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabel(r)}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shrink-0"
              >
                {isUr ? 'شامل کریں' : 'Add'}
              </button>
            </div>
          </form>
        </section>

        {/* Live Role Wallet Isolation Preview */}
        <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <h2 className="font-headline font-bold text-base text-on-surface">
                {isUr ? 'رکن کے حساب سے والٹ پیش نظارہ' : 'Preview As Member / Role'}
              </h2>
            </div>
            {memberships.length > 0 && (
              <select
                value={activePreviewMember?.id ?? ''}
                onChange={(e) => setPreviewMembershipId(e.target.value)}
                className="rounded-full bg-surface-low border border-outline-variant px-3 py-1.5 text-xs font-semibold text-on-surface"
              >
                {memberships.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} ({roleLabel(m.role)})
                  </option>
                ))}
              </select>
            )}
          </div>

          {state.wallets.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-4 text-center">
              {isUr ? 'والٹس دیکھنے کے لیے پہلے والٹ شامل کریں۔' : 'No wallets created yet.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.wallets.map((w) => {
                const isVisible = previewVisibleWallets.some((vw) => vw.id === w.id);
                return (
                  <div
                    key={w.id}
                    className={`p-3 rounded-xl flex items-center justify-between gap-2 border ${
                      isVisible
                        ? 'bg-surface-low border-transparent'
                        : 'bg-surface-container/60 border-dashed border-outline-variant opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isVisible ? (
                        <WalletIcon className="w-4 h-4 text-primary shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-on-surface truncate">
                        {w.name}
                      </span>
                    </div>
                    <span className="text-xs font-headline font-bold tabular-nums shrink-0" dir="ltr">
                      {isVisible ? formatPkr(w.balancePkr) : isUr ? 'پوشیدہ' : 'Hidden'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Member Permissions Cards */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline font-bold text-lg text-on-surface">
          {isUr ? 'اراکین کے اختیارات اور ذاتی والٹس' : 'Member Permissions & Private Wallets'}
        </h2>

        {memberships.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-low text-center text-sm text-on-surface-variant">
            {isUr
              ? 'ابھی کوئی رکن شامل نہیں۔ اوپر "خاندان کے افراد سے ہم آہنگ کریں" پر کلک کریں۔'
              : 'No household memberships configured yet. Click "Sync From Family Profiles" or add a member above.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {memberships.map((m) => {
              const perm = getPermissionFor(m.id, m.role);
              return (
                <article
                  key={m.id}
                  className="p-4 rounded-xl bg-surface-low flex flex-col gap-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">{m.displayName}</div>
                      <div className="text-[11px] text-on-surface-variant">
                        {m.privateWalletIds.length}{' '}
                        {isUr ? 'ذاتی والٹس' : 'private wallet(s)'}
                      </div>
                    </div>
                    <select
                      value={m.role}
                      onChange={(e) => handleRoleChange(m.id, e.target.value as HouseholdRole)}
                      aria-label={`Role for ${m.displayName}`}
                      className="rounded-full bg-surface-lowest border border-outline-variant px-3 py-1 text-xs font-semibold text-on-surface"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {roleLabel(r)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Permission Switches */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PERMISSION_KEYS.map((pk) => (
                      <label
                        key={pk.key}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-surface-lowest text-xs cursor-pointer"
                      >
                        <span className="text-on-surface">{isUr ? pk.ur : pk.en}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(perm[pk.key])}
                          onChange={() => handleTogglePermission(m, pk.key)}
                          className="accent-primary w-4 h-4 shrink-0"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Private Wallets Assigned to this Member */}
                  {state.wallets.length > 0 && (
                    <div className="pt-2 border-t border-outline-variant">
                      <p className="text-[11px] font-semibold text-on-surface-variant mb-1.5 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        {isUr
                          ? 'ذاتی والٹس (دوسرے اراکین سے پوشیدہ)'
                          : 'Private Wallets (hidden from other non-owner roles)'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {state.wallets.map((w) => {
                          const checked = m.privateWalletIds.includes(w.id);
                          return (
                            <label
                              key={w.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                                checked
                                  ? 'bg-secondary-container border-primary text-on-secondary-container'
                                  : 'bg-surface-lowest border-outline-variant text-on-surface-variant'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleTogglePrivateWallet(m.id, w.id)}
                                className="accent-primary w-3 h-3"
                              />
                              {w.name}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Audit Log */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <h2 className="font-headline font-bold text-lg text-on-surface">
            {isUr ? 'حالیہ آڈٹ لاگ' : 'Recent Audit Log'}
          </h2>
        </div>

        {auditLog.length === 0 ? (
          <p className="text-sm text-on-surface-variant py-4 text-center">
            {isUr ? 'ابھی کوئی آڈٹ اندراج نہیں۔' : 'No audit entries recorded yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant">
                  <th className="py-2 pe-3 font-semibold text-start">{isUr ? 'وقت' : 'Timestamp'}</th>
                  <th className="py-2 pe-3 font-semibold text-start">{isUr ? 'عمل' : 'Action'}</th>
                  <th className="py-2 pe-3 font-semibold text-start">{isUr ? 'جدول' : 'Entity'}</th>
                  <th className="py-2 font-semibold text-start">{isUr ? 'تفصیل' : 'Summary'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {auditLog.slice(0, 20).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pe-3 text-on-surface-variant whitespace-nowrap tabular-nums" dir="ltr">
                      {entry.timestamp.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="py-2.5 pe-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-surface-low text-on-surface font-semibold capitalize">
                        {entry.action}
                      </span>
                    </td>
                    <td className="py-2.5 pe-3 text-on-surface-variant font-mono whitespace-nowrap" dir="ltr">
                      {entry.entityTable}
                    </td>
                    <td className="py-2.5 text-on-surface">{entry.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
