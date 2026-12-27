# KharchaPK — Pakistani Personal & Family Finance

KharchaPK is a Pakistan-focused personal and family finance management web application built with **React 19, Vite, TypeScript, Tailwind CSS v4, and Express**. It supports offline-first local storage, **English (LTR)** and **Urdu (RTL)** powered by offline-bundled **Noto Nastaliq Urdu** calligraphy, Material Design 3 Emerald / Soft Gold / Slate styling, and domain modules tailored to Pakistani households.

> **Repository Stack Notice**: This repository contains the KharchaPK **web application (React + Vite + TypeScript + Express)**. Native Flutter/Dart (`pubspec.yaml`), Android (`android/`), and iOS (`ios/`) projects are not part of this repository.

## Features

- **Household Dashboard**: Remaining daily budget, monthly income/spend/net cash flow strip, inline quick income editor, dynamic 12-month stacked expense breakdown, year-over-year bill comparison, money flow charts (Donut, Budget vs Actual, Net Savings, Vehicle Mileage, Family Health), upcoming bills, and searchable activity ledger.
- **Smart Electricity & Utilities**: Multi-meter tracking across Pakistani DISCOs (LESCO, MEPCO, FESCO, GEPCO, IESCO, K-Electric, HESCO, SEPCO, PESCO, QESCO, TESCO), configurable slab/TOU tariff engine, protected/non-protected/lifeline categories, CSV bill import.
- **Solar & Net Metering**: System sizing, generation vs. grid import/export readings, separate import/export rate calculations, payback estimation, CSV import.
- **Kiryana & Grocery Intelligence**: Pakistani food and household staples, store-by-store price comparisons (Imtiaz, Carrefour, Metro, Al-Fatah, Chase, Local Kiryana), price-increase alerts, recurring shopping lists.
- **Education & Children's Expenses**: Per-child tuition, admission/exam fees, books, uniforms, transport, partial payments, and annual cost reports.
- **Salary, Payday & Cash Flow**: 9-bucket household salary allocation (customizable), payday forecasting, negative cash-flow day detection, income history.
- **Multi-Wallet Ledger & Bank SMS Parser**: Cash, Pakistani banks, JazzCash, EasyPaisa, SadaPay, NayaPay, Raast references, paste-based SMS parsing, duplicate detection, CSV statement import, wallet reconciliation.
- **Committee (BC), PSX Stocks, Gold & Savings**: Editable BC pools with WhatsApp reminders, PSX portfolio tracker, Gold/Mutual Funds/National Savings/Prize Bonds, growth comparison charts, optional server-proxied live market sync via Gemini Search.
- **Medical & Sehat Card**: Family member profiles, medical episodes, out-of-pocket vs. covered expenses, CSV export.
- **Vehicle & Fuel Intelligence**: Multi-vehicle tracking, fuel logs, km/L mileage trends, maintenance reminders.
- **Zakat, Sadaqah & Udhaar**: Sunni (2.5%) and Shia (CZ-50 / Khums) modes, nisab awareness, lent/borrowed Udhaar ledger with WhatsApp reminders.
- **Dual Hijri–Gregorian Calendar**: Islamic events, recurring bill due dates, seasonal event savings goals (Eid, Ramadan, Qurbani).
- **Resilience Planner**: Emergency fund runway, personal basket inflation tracker, seasonal savings goals.
- **Smart Offline Advisor**: Local ledger-backed Q&A, affordability checks, budget/anomaly alerts (no external LLM calls required).
- **Family Finance & RBAC**: Household member roles, private wallet isolation, audit log.
- **Bilingual English & Urdu (RTL)**: Complete **378 / 378** key parity, offline-bundled **Noto Nastaliq Urdu** (`Regular` & `Bold`, SIL OFL 1.1), dedicated **Urdu Typography Preview** screen, Unicode bidirectional isolation for PKR values, dates, bank names, and transaction IDs.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend Proxy**: Node.js, Express 4 (`server.ts`, used for `/api/market-rates`)
- **AI / Search Proxy**: `@google/genai` (server-side only, optional — requires `GEMINI_API_KEY`)
- **Persistence**: Browser `localStorage` with schema migration (v2 → v3), JSON backup/restore, CSV export (formula-injection hardened)
- **Typography**: `Noto Nastaliq Urdu` (offline TTF in `public/fonts/` with `OFL.txt`), `Plus Jakarta Sans`, `Inter`, `Reddit Mono`

## Getting Started

### Prerequisites

- **Node.js** 20+
- **npm** or **Bun** (project includes `bun.lock`)

### Installation

```bash
git clone https://github.com/<your-username>/kharchapk.git
cd kharchapk
npm install
cp .env.example .env
```

### Environment Variables

See `.env.example`:

- `GEMINI_API_KEY` *(optional)*: Enables live PSX/gold rate sync via `/api/market-rates`. All other features work completely offline without this key.
- `APP_URL` *(optional)*: Public URL when hosted.

Never commit `.env` or real API keys.

### Scripts

```bash
npm run dev      # Start Express + Vite dev server on http://localhost:3000
npm run lint     # Run TypeScript type check (tsc --noEmit)
npm run build    # Build production bundle into dist/
npm run preview  # Preview built app
```

### Running Tests

```bash
npx tsx --test src/services/__tests__/phase1.test.ts \
  src/services/__tests__/phase2.test.ts \
  src/services/__tests__/phase3.test.ts \
  src/services/__tests__/phase4.test.ts \
  src/services/__tests__/phase5-regression.test.ts
```

## Project Structure

```text
public/
  fonts/
    NotoNastaliqUrdu-Regular.ttf
    NotoNastaliqUrdu-Bold.ttf
    OFL.txt
src/
  components/       # Charts, TransactionModal, OnboardingWizard
  context/          # StoreContext (localStorage persistence, i18n, actions)
  data/             # Provincial utility matrix & initial seed data
  services/         # Pure financial calculation engines & unit tests
  types/            # TypeScript domain models (kharcha.ts, domainV2.ts)
  utils/            # Hijri calendar, PKR/paisa money math, i18n, typography
  views/            # All feature views including UrduTypographyView
server.ts           # Express server + optional /api/market-rates proxy
```

## Privacy & Security

- All household transactions, wallets, bills, SMS pastes, and family records stay **locally in your browser** (`localStorage`).
- No telemetry, ad SDKs, or automatic SMS reading permissions exist.
- Optional live market rate sync requests only public stock tickers (no personal ledger data is ever sent to `/api/market-rates`).
- CSV exports neutralize spreadsheet formula prefixes, JSON backups reject oversized or prototype-polluting payloads, and external links strictly validate `http:`/`https:` schemes.
- Report vulnerabilities privately — see [SECURITY.md](SECURITY.md).

## Known Limitations

- Data is stored in browser `localStorage` (not encrypted SQLCipher SQLite and not synced across devices automatically). Use **Settings → JSON Backup** regularly.
- Live market rates (`/api/market-rates`) require a server-side `GEMINI_API_KEY`; without it, users can update gold/PSX rates manually.
- Official utility tariffs, net-metering agreements, and supermarket prices are user-configured rather than scraped from unverified sources.
- No direct Raast, banking, or Android `READ_SMS` integration exists — bank SMS entries are manual paste/CSV import only.
- Mobile biometric lock toggle is a UI preference on web (native biometric auth requires an Android/iOS wrapper).

## Roadmap

- Optional Progressive Web App (PWA) manifest + service worker for full home-screen offline install
- Optional client-side encrypted backup export (AES-GCM passphrase)
- IndexedDB storage adapter for larger multi-year ledgers
- Separate native Flutter/Android/iOS companion repository if needed

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

License pending confirmation by the repository owner. Bundled Urdu font files (`public/fonts/NotoNastaliqUrdu-*.ttf`) are licensed separately under the **SIL Open Font License 1.1** (`public/fonts/OFL.txt`).
