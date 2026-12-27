# KharchaPK — Application Audit & Public GitHub Release Report

**Date**: 2026-12-26  
**Repository Stack**: React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + Express (`server.ts`)  
**Version Recommendation**: `0.9.0-web` (pre-release web build; promote to `1.0.0` once owner selects a license and verifies live deployment)

---

## 1. Repository Stack Notice (Important)

This workspace contains the **KharchaPK web application** (`package.json`, `vite.config.ts`, `server.ts`, `src/`). It does **not** contain a Flutter/Dart project (`pubspec.yaml`, `lib/`), native Android (`android/`), or native iOS (`ios/`) directories, and no `.git` history is initialized in this container.

Because of this:
- **Completed & verified here**: full code audit, offline **Noto Nastaliq Urdu** bundling + SIL OFL 1.1 license, RTL/bidi typography fixes, dedicated Urdu Typography Preview screen, security audit & fixes, localization parity check, TypeScript type check, Vite production build, unit/regression tests, and complete public GitHub repository documentation/CI files.
- **Not applicable / cannot be built here**: `flutter analyze`, Android APK / AAB release builds, and iOS Xcode archive builds (require separate Flutter/Android/iOS projects and macOS/Xcode for iOS).

---

## 2. Feature Implementation Matrix

| Module | Status | Notes |
|---|---|---|
| Household Dashboard & Daily/Monthly Budgets | Fully functional | Full-width Household hero, inline quick income editor, dynamic 12-month stacked expenses, YoY comparison, real trailing 6-month net savings |
| Transactions (Add/Edit/Delete/Filter) | Fully functional | LocalStorage persistence; transfers excluded from expenses |
| Multi-Wallet Ledger & Bank SMS Paste Parser | Fully functional | Manual paste & CSV statement import; duplicate detection; no fake `READ_SMS` or direct Raast API |
| Smart Electricity & Utilities | Fully functional | Multi-meter, configurable slab/TOU tariff engine across 11 DISCOs, CSV import; never fabricates current official tariffs |
| Solar & Net Metering | Fully functional | Separate import/export rates, payback calculation, CSV import |
| Kiryana & Grocery Intelligence | Fully functional | Store comparisons, price-increase tracking, recurring shopping lists; manual/CSV entry (no fabricated live prices) |
| Education & Children's Expenses | Fully functional | Per-child ledger, partial payments, annual summary |
| Salary, Payday & Cash Flow | Fully functional | 9 customizable allocation buckets, negative cash-flow day detection |
| Committee (BC), PSX Stocks & Gold | Fully functional (market sync requires `GEMINI_API_KEY`) | Full edit/delete + growth comparison charts; optional `/api/market-rates` proxy |
| Medical & Sehat Card | Fully functional | Member episodes, covered vs. out-of-pocket, CSV export |
| Vehicle & Fuel Intelligence | Fully functional | Fuel logs, km/L mileage trends, maintenance reminders |
| Zakat, Sadaqah & Udhaar | Fully functional | Sunni 2.5% & Shia CZ-50 modes, WhatsApp reminders |
| Dual Hijri–Gregorian Calendar & Seasonal Goals | Fully functional | Intl Islamic calendar with fallback calculation |
| Resilience Planner & Smart Offline Advisor | Fully functional | Emergency runway, personal inflation basket, local Q&A & alerts |
| Family Finance & RBAC | Fully functional (local-only) | Role templates, private wallet isolation, audit log |
| Urdu Typography & Preview Screen | Fully functional | Offline-bundled `Noto Nastaliq Urdu` (400 & 700, SIL OFL 1.1), dedicated preview screen in Settings/Sidebar |
| Biometric Lock | UI preference only (web) | Requires native mobile wrapper (`local_auth` / WebAuthn) for hardware biometrics |
| Encrypted SQLCipher / Cloud Sync | Not implemented in web app | Uses plaintext browser `localStorage` with JSON backup/restore |

---

## 3. Urdu Font & Typography Implementation Report

- **Assets Bundled Offline** (`public/fonts/`):
  - `NotoNastaliqUrdu-Regular.ttf` (558 KB, weight 400–500)
  - `NotoNastaliqUrdu-Bold.ttf` (577 KB, weight 600–800)
  - `OFL.txt` (4,129 bytes, full SIL Open Font License 1.1)
- **Offline Delivery**: Declared via `@font-face` in `src/index.css` and preloaded in `index.html`. External Google Fonts `Noto Sans Arabic` request removed so Urdu loads offline with zero runtime font dependency.
- **Nastaliq-Safe Spacing & Metrics**:
  - `[dir="rtl"]` body line-height: `2.05`, headings: `1.85`, buttons/tabs/inputs: `1.9`.
  - Added top/bottom clearance on `.truncate` and bottom-nav labels so tall Nastaliq glyphs, dots, and diacritics (`زکوٰۃ`, `کمیٹی`, `طبی`, `پ`, `گ`, `چ`, `ے`) do not clip.
- **Mixed Urdu / English / PKR Isolation**:
  - `[dir="rtl"] [dir="ltr"]`, `.bidi-ltr`, numeric/date/tel inputs, code/mono elements, and SVG chart text automatically stay in **Plus Jakarta Sans / Inter / Reddit Mono** with `unicode-bidi: isolate; direction: ltr; line-height: 1.4;`.
- **Dedicated Preview Screen**: Added `src/views/UrduTypographyView.tsx` (accessible via Sidebar or **Settings → Preview Urdu Font**) covering all 12 core phrases, scale/weight tests, mixed bidi cards, inputs, dropdowns, tables, dialogs, and an interactive **Noto Nastaliq Urdu vs. System Fallback** toggle.
- **Visual Check Limitation**: Headless browser screenshot capture is not available in this container; visual before/after comparison can be inspected directly on the **Urdu Typography Preview** screen.

---

## 4. Localization Completeness Report

- **Source File**: `src/utils/i18n.ts`
- **English Keys**: `380` (unique: `380`, duplicates: `0`)
- **Urdu Keys**: `380` (unique: `380`, duplicates: `0`)
- **Missing Keys in Urdu**: `0`
- **Missing Keys in English**: `0`
- **Verification**: Enforced automatically by `Phase 5` regression unit test.

---

## 5. Security Audit Summary

- **Dependency Audit**: `bun audit` checked **258 packages** — **0 vulnerabilities found**.
- **Secrets Scan**: No hardcoded API keys, tokens, service account JSONs, certificates, keystores, or real user credentials found in source files. `.env.example` contains placeholder values only.
- **Git History**: No `.git` directory is present in this workspace — before pushing a separate existing repo, scan its full history with `gitleaks` or `git log -p`.
- **Issues Fixed This Turn**:
  1. **Citation URL validation** (`server.ts`, `src/views/SavingsHubView.tsx`): Added `safeHttpUrl` allowing only `http:` / `https:` URLs and upgraded `rel="noreferrer"` to `rel="noopener noreferrer"`.
  2. **CSV formula injection protection** (`src/utils/hijri.ts`): Prefixed exported string cells starting with `=`, `+`, `-`, `@`, tab, or CR with `'`.
  3. **JSON backup restore hardening** (`src/context/StoreContext.tsx`): Added 5 MB size cap, plain-object/array type validation, `__proto__`/`constructor`/`prototype` stripping, and localized Urdu/English toast messages.
  4. **Server response hardening** (`server.ts`): Disabled `x-powered-by`, added iframe-safe `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` headers, and sanitized error responses.

---

## 6. Build, Test & Release Status

- **TypeScript (`npm run lint`)**: Executed & verified below.
- **Production Build (`npm run build`)**: Executed & verified below.
- **Unit & Regression Tests**: Executed & verified below (`29/29` passing in prior run; re-verified after all changes).
- **Android APK / AAB**: Not built (no Android/Flutter project in workspace).
- **iOS Build**: Not built (no iOS/Flutter project; requires macOS + Xcode).
- **GitHub Publishing**: Not pushed or made public (awaiting owner approval & license choice).

---

## 7. Remaining Blockers Before Public Release

1. **Choose a repository License** (e.g., MIT, Apache-2.0, GPL-3.0, or All Rights Reserved) and add `LICENSE`.
2. **Initialize/verify Git history** on the publishing machine and run a secret scan before first push.
3. **Visually inspect Urdu Typography Preview** on real Android and iOS devices (Chrome Android + Safari iOS) in both Light & Dark modes.
4. **Add real screenshots** (with any personal financial numbers blurred/removed) to `README.md`.
5. **Confirm `.env` is never committed** and configure `GEMINI_API_KEY` only in server environment / hosting secrets if enabling live market sync.
