# Changelog

All notable changes to KharchaPK will be documented in this file.

## [0.9.0-web] — 2026-12-26 (Pre-Release Audit & GitHub Prep)

### Added
- Offline-bundled **Noto Nastaliq Urdu** (`Regular` 400 and `Bold` 700) in `public/fonts/` with full **SIL Open Font License 1.1** (`public/fonts/OFL.txt`).
- Dedicated **Urdu Typography Preview** screen (`src/views/UrduTypographyView.tsx`) verifying core Pakistani financial phrases, scale/weight, mixed Urdu/English/PKR bidi isolation, forms, dropdowns, tables, dialogs, and Nastaliq vs. system-fallback comparison.
- Centralized typography config and Unicode bidi isolation helper (`src/utils/typography.ts`).
- Public GitHub release files: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, issue/PR templates, and GitHub Actions CI workflow.
- Full technical, localization, and security audit report (`AUDIT_AND_RELEASE_REPORT.md`).

### Changed
- Dashboard Home cleaned up (removed Family BC card, simplified Household header, removed Over Limit badge/Offline Local Ledger text/Punjab Utilities card), upgraded to **Plus Jakarta Sans** + **Inter** typography, full-width hairline Hero card, 2-column mobile Quick Access grid, and mobile iPhone/Android safe-area support.
- Charts refined with taller rounded bars, subtle dashed gridlines, smoother transitions, and touch-friendly tap selection.
- Urdu (`[dir="rtl"]`) styles updated with Nastaliq-safe vertical line heights and automatic LTR isolation for PKR values, dates, Latin bank names, and IDs.
- Expanded `.gitignore` for secrets, local databases, backups, signing keys, and mobile tooling artifacts.

### Security
- Added `safeHttpUrl` validation on `/api/market-rates` citations in both `server.ts` and `src/views/SavingsHubView.tsx` with `rel="noopener noreferrer"`.
- Added iframe-safe HTTP response security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and sanitized error responses in `server.ts`.
- Hardened `toCsv` in `src/utils/hijri.ts` against spreadsheet formula injection.
- Hardened `importStateJson` in `src/context/StoreContext.tsx` with 5 MB limit, shape checks, prototype-key stripping, and localized Urdu/English feedback.
