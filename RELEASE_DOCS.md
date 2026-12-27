# KharchaPK — Release & Architecture Documentation

**Release Version:** Schema v3 (`domainV2`) — Enhanced Pakistan-First Family Financial Platform  
**Stack:** React 19, Vite 8, TypeScript, Tailwind CSS v4, Express (`server.ts`)  
**Visual System:** Material Design 3 inspired Emerald Green (`#004F28`), White/Slate surfaces, Soft Gold (`#C59B27`), complete English & Urdu RTL support.

---

## 1. Feature Implementation Matrix

| Module | Route / Screen | Status | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Core Ledger & Dashboard** | `dashboard` | Implemented | Remaining daily budget, dynamic stacked monthly expenses chart, YoY bills comparison, recent activity edit/delete, 8-card quick module grid |
| **Module A — Smart Electricity & Bijli** | `electricity` | Implemented | All 11 DISCOs (`LESCO`–`TESCO`), multi-meter profiles, normal/TOU readings, configurable slab/FCA/GST/duty tariff engine (`needs_tariff_config` fallback), CSV import, duplicate bill blocking |
| **Module B — Solar & Net Metering** | `solar` | Implemented | System capacity/cost, battery logs, unequal import/export rates, CSV reading import, net-metering savings & payback calculation |
| **Module C — Kiryana & Grocery** | `grocery` | Implemented | Starter Pakistan grocery catalog (no invented prices), store price comparison (Imtiaz, Carrefour, Metro, Al-Fatah, Chase, Local Kiryana), price-increase alerts, wallet-linked purchases, recurring shopping lists |
| **Module D — Education & Children** | `education` | Implemented | Linked to `familyMembers`, recurring monthly tuition/transport/academy fees, partial/full payments, annual per-child report as % of household income |
| **Module E — Salary & Cash Flow** | `salary` | Implemented | Multi-source income, payday & delay tracking, 9-bucket customizable allocator (sum check), daily balance forecast with negative-day risk warnings |
| **Module F — Payments & Reconciliation** | `wallets` | Implemented | Multi-wallet ledger, live Pakistani bank SMS paste parser (HBL, Meezan, Alfalah, UBL, JazzCash, EasyPaisa), Raast P2P/P2M & IBFT reference logger, duplicate-aware CSV statement import, exact-paisa balance reconciliation |
| **Module G — Vehicle & Fuel** | `vehicle` | Implemented | Vehicles, petrol/diesel fill-up logs, mileage tracking, maintenance history & reminders |
| **Module H — Emergency & Inflation** | `resilience` | Implemented | 3/6-month emergency fund coverage & ETA, personal household inflation basket kept strictly separate from national PBS CPI |
| **Module I — Utilities & Subscriptions** | `electricity` | Implemented | Unified recurring utility accounts (electricity, gas, water, ISP, telecom) migrated non-destructively from legacy recurring bills |
| **Module J — Seasonal & Family Planner** | `resilience`, `calendar` | Implemented | Ramadan, Eid-ul-Fitr, Eid-ul-Adha, Qurbani, school admissions, weddings, winter/summer planning with moon-sighting confirmation flag |
| **Smart Financial Advisor** | `advisor` | Implemented | 100% offline deterministic Q&A over real local records, basis tags (`actual_records`, `calculated_estimate`, `ai_suggestion`), budget/spike/duplicate/price/cash-flow alerts |
| **Family Governance & RBAC** | `family` | Implemented | `owner`, `admin`, `member`, `viewer` role templates, live wallet isolation preview, per-member permission toggles, private wallet checkboxes, local audit log |
| **Savings, BC (Committee), Gold & PSX** | `savings` | Implemented | Editable committees, PSX holdings, gold & savings plans, growth comparison charts, server-proxied live market sync (`/api/market-rates`) with offline fallback |
| **Medical & Sehat Card** | `medical` | Implemented | Family-linked episodes, bills, Sehat Card / insurance coverage vs out-of-pocket tracking |
| **Zakat, Sadaqah & Udhaar** | `zakat` | Implemented | Sunni/Shia modes, Nisab basis calculations, Sadaqah log, lent/borrowed Udhaar ledger with WhatsApp reminder links |

---

## 2. Schema & Drift / SQLCipher Portability

All new household modules live inside `KharchaState.domainV2` (`schemaVersion: 3`) with:
- **Integer paisa precision** (`*Paisa` fields via `/src/utils/money.ts`) to prevent floating-point drift.
- **Non-destructive history** (`createdAt`, `updatedAt`, `archivedAt`, `syncStatus`).
- **Idempotent migration** (`migrateKharchaState` in `/src/services/migrations.ts`), automatically mirroring legacy utility/telecom recurring bills without duplication.
- **Bounded audit trail** (`auditLog`, capped at the most recent 200 entries).

This structure maps directly to relational Drift/SQLite/SQLCipher tables if later ported to Flutter.

---

## 3. Data Sources, Privacy & Compliance Notes

| Source / Feature | Status | Notes |
| :--- | :--- | :--- |
| **NEPRA Tariffs** | Manual / Configurable | No hardcoded rates invented. Missing tariffs return `needs_tariff_config` and prompt user input. |
| **OGRA Fuel Prices** | Manual Fallback | Fortnightly notifications are not fabricated; rates remain editable/updatable. |
| **PBS CPI vs Personal Inflation** | Separated | Household basket inflation is calculated solely from user-entered prices and never conflated with official national CPI. |
| **SBP / Raast Initiation** | Partner API Required | App never initiates payments directly without an authorized banking/EMI license. |
| **Android `READ_SMS`** | Restricted | Uses safe manual SMS paste, reference logging, and CSV bank statement import workflows. |
| **Inverter APIs** | Manual / CSV | No simulated inverter connections; CSV import and manual readings work offline. |
| **Multi-Device Family Cloud Sync** | Offline-Local Only | Authenticated invitations and cross-device RBAC enforcement require a hosted cloud backend. |
| **Smart Advisor Privacy** | 100% On-Device | Zero SMS, receipts, or personal ledger records are uploaded externally. |

---

## 4. Verification Summary

- **Automated Unit & Regression Suite:** `npx tsx --test src/services/__tests__/phase*.test.ts` (Phases 1–5)
  - Covers paisa math, progressive/TOU electricity tariffs, duplicate detection & reconciliation, data-source freshness, idempotent `v2 → v3` migration, grocery store comparisons, 9-bucket salary allocations, negative cash-flow forecasting, solar unequal import/export payback, education partial payments, emergency coverage, personal inflation, seasonal saving goals, Smart Advisor Q&A & anomalies, RBAC private wallet isolation, EN↔UR key parity, and all 6 Pakistani bank SMS parsers.
- **Build & Type Safety:** `vite build` + `tsc --noEmit` with zero errors.
- **Safety Audit:** Zero `window.alert`, `window.open`, `window.confirm`, or stray `console.log` calls in `src/`.

---

## 5. Manual QA Checklist Before Production Rollout

1. Toggle English ↔ Urdu (`EN / اردو`) and verify RTL layout, LTR numeric formatting (`tabular-nums`), and navigation labels on desktop and mobile.
2. Create a new profile via the Setup Wizard and confirm starting balances/expenses initialize cleanly to zero.
3. Add two electricity bills for the same meter and month and verify duplicate blocking triggers.
4. Import a sample CSV bank statement (`date,merchant,amount,type,ref`) in **Wallets & SMS**, re-import the same file, and confirm duplicates are skipped.
5. Configure a `viewer` member in **Family Permissions**, mark a wallet private to `owner`, and confirm the **Preview As Member / Role** hides that balance.
6. Disconnect network / simulate offline mode and verify all ledger, advisor, solar, grocery, education, and resilience tools remain fully functional.
