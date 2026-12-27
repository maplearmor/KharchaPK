# KharchaPK — Product Requirements Document & Flutter Cross-Platform Architecture

**Version:** 2.1  
**Target Platform:** Cross-Platform iOS & Android (Flutter + Dart, Material Design 3 with adaptive Cupertino polish)  
**Target Audience:** Middle to upper-middle-class Pakistani families managing joint or individual household finances  
**Primary Currency:** PKR (Pakistani Rupee, stored in paisa)  
**Languages:** English (LTR) & Urdu (RTL)

---

## 1. Product Vision & Core Capabilities

**KharchaPK** is an offline-first, cross-platform personal and household finance companion built specifically for Pakistani families. It opens with a **7-Step Smart Setup Wizard (FTUE)** that seeds the local database from smart defaults, dynamically adapts utility, gas, water, and transport options to the user's **Province/Territory**, tracks **Family Medical & Sickness Episodes** (configurable Self/Wife/Kids with editable names, editable episode & bill dates, Salary vs. Medical trend chart, Sehat Sahulat Card / private insurance split, and CSV/PDF export), monitors **Vehicle Fuel Mileage & Maintenance**, manages **Multi-Wallet Transfers** (Cash, Bank, JazzCash, EasyPaisa, SadaPay/NayaPay), **Udhaar (Credit/Debt)** ledgers, a unified **Committee (BC), PSX Stocks & Gold/Savings Hub**, **Zakat & Sadaqah** (with **Sunni 2.5% vs. Shia No-Zakat / CZ-50** Fiqh mode), and **Dual Gregorian + Hijri Calendars** with dual-dated Islamic & National events.

---

## 2. Deliverable 1: Cross-Platform Flutter Architecture (iOS & Android)

### Project Structure (Feature-First Clean Architecture)
```text
lib/
├── core/
│   ├── theme/          # Material 3 Emerald/Gold ColorScheme, Typography, RTL Directionality
│   ├── database/       # Drift (SQLite) + SQLCipher encrypted local store & migrations
│   ├── localization/   # Provincial dynamic matrix + EN/UR ARB delegates
│   └── security/       # local_auth (FaceID / Fingerprint) & encrypted key storage
├── features/
│   ├── onboarding/     # 7-step Smart Setup Wizard (Language, Province, Family, Vehicle, Wallets, Budget, Bills/BC)
│   ├── dashboard/      # Remaining Daily Budget, Assets vs. Liabilities, Money Flow Charts, Province Utilities Card
│   ├── transactions/   # Manual entry, long-press/swipe Edit flow, ML Kit receipt OCR, SMS parser
│   ├── medical/        # Self/Wife/Editable Kids, Salary vs. Medical chart, Episode/Bill dates, Sehat Card, CSV/PDF export
│   ├── vehicle/        # Multi-vehicle garage, OGRA fuel log, km/L mileage, service timeline
│   ├── savings_hub/    # Committee (BC) pool + WhatsApp reminders, PSX Stocks, Gold & Islamic Savings
│   ├── zakat_udhaar/   # Sunni (2.5%) vs. Shia (No Zakat / CZ-50) Fiqh mode, Khums/Sadaqah, Udhaar ledger
│   ├── calendar/       # Dual Hijri/Gregorian grid, dual-dated Islamic & National events, Eid/Trip budgets
│   └── settings/       # Provincial matrix, Fiqh selector, CSV/PDF/JSON backup export, Re-run Setup Wizard
```

- **State Management:** **Riverpod 2.x (`AsyncNotifier` / `NotifierProvider`)** for reactive, compile-safe state with automatic disposal and clean separation between local Drift streams and background cloud sync.
- **Local Database:** **Drift (type-safe SQLite)** backed by `sqlcipher_flutter_libs` for AES-256 encryption at rest, reactive `watch()` streams for instant UI updates, and 100% offline capability.
- **Native iOS & Android Feel:** Uses **Material Design 3** as the unified visual foundation (`ThemeData(useMaterial3: true)`) while adapting platform behaviors—Cupertino date/picker sheets and swipe-back gestures on iOS, predictive back and Android Bank SMS `BroadcastReceiver` via `MethodChannel` on Android.

---

## 3. Deliverable 2: Provincial Localization & Dynamic Mapping Matrix

Selected during onboarding (and changeable in Settings), the `province_code` filters all utility, water, transport, and telecom pickers so users only see relevant local providers.

```json
{
  "provinces": {
    "PB": {
      "name": "Punjab",
      "electricity_discos": ["LESCO", "MEPCO", "FESCO", "GEPCO", "IESCO"],
      "gas": ["SNGPL"],
      "water": ["WASA Lahore", "WASA Rawalpindi", "WASA Faisalabad", "WASA Multan"],
      "transport": ["Metro Bus", "Orange Line", "Speedo", "Bykea", "InDrive", "Yango"],
      "telecom": ["Jazz", "Telenor", "Zong", "Ufone", "PTCL"]
    },
    "SD": {
      "name": "Sindh",
      "electricity_discos": ["K-Electric", "HESCO", "SEPCO"],
      "gas": ["SSGC"],
      "water": ["KWSB"],
      "transport": ["Green Line BRT", "Peoples Bus Service", "Bykea", "InDrive", "Careem", "Yango"],
      "telecom": ["Jazz", "Telenor", "Zong", "Ufone", "PTCL"]
    },
    "KP": {
      "name": "Khyber Pakhtunkhwa",
      "electricity_discos": ["PESCO", "TESCO"],
      "gas": ["SNGPL"],
      "water": ["WSSP"],
      "transport": ["TransPeshawar BRT (Zu)", "Bykea", "InDrive"],
      "telecom": ["Jazz", "Telenor", "Zong", "Ufone", "PTCL"]
    },
    "BL": {
      "name": "Balochistan",
      "electricity_discos": ["QESCO"],
      "gas": ["SSGC", "LPG Cylinder"],
      "water": ["WASA Quetta"],
      "transport": ["Green Bus Quetta", "Local Rickshaw/Taxi"],
      "telecom": ["Jazz", "Telenor", "Zong", "Ufone", "PTCL"]
    },
    "IS": {
      "name": "Federal (Islamabad / Rawalpindi)",
      "electricity_discos": ["IESCO"],
      "gas": ["SNGPL"],
      "water": ["CDA Water", "WASA Rawalpindi"],
      "transport": ["Metro Bus ISB-RWP", "InDrive", "Yango", "Careem"],
      "telecom": ["Jazz", "Telenor", "Zong", "Ufone", "PTCL"]
    },
    "GA": {
      "name": "Gilgit-Baltistan / AJK",
      "electricity_discos": ["AJK Hydro", "GB Water & Power", "QESCO"],
      "gas": ["LPG Cylinder", "Firewood / Heating"],
      "water": ["Local Municipal"],
      "transport": ["NATCO", "Local Jeep / Hiace"],
      "telecom": ["SCO (SCOM)", "Jazz", "Telenor", "Zong"]
    }
  }
}
```

---

## 4. Deliverable 3: User Flow & Screen Architecture

### Primary Navigation Shell (5 Bottom Destinations)
1. **Home (Dashboard)** · 2. **Calendar (Dual Hijri/Gregorian)** · 3. **BC Pool (Committee, PSX & Gold)** · 4. **Medical (Family & Sehat Card)** · 5. **Settings (Localization & Export)**

### Dedicated Task Flow & Onboarding Screens
- **Smart Setup Wizard (FTUE):** 7-step progress-tracked onboarding with "Skip for now" on every step and smart Pakistani defaults: (1) Language + Biometric + SMS permission -> (2) Province/Territory (auto-loads DISCO, Gas, Transit) -> (3) Household Members + Sehat Card -> (4) Vehicles -> (5) Financial Wallets -> (6) Monthly Income & Savings Target (calculates daily/monthly limits) -> (7) Fixed Bills & Active Committee (BC). Re-launchable anytime from Settings.
- **Add Expense & Quick-Log:** Multi-category PKR entry, wallet picker, receipt attachment, and SMS auto-parse review.
- **Vehicle Fuel & Mileage:** OGRA petrol rate pre-fill, odometer `km/L` calculation, and maintenance/repair logs.
- **Zakat & Sadaqah:** Jurisprudence selector (**Sunni — 2.5% Zakat** vs. **Shia — No Zakat / CZ-50 Exempt**) plus Khums and Sadaqah tracker.

### Critical Destination Flows
- **Dashboard (Home):**
  - Top Bar: KharchaPK mark, Province & Hijri date (`Sindh · 13 Rajab 1448`), Household/Personal toggle, `EN / اردو` RTL toggle.
  - Hero Card: **Remaining Daily Budget** (`PKR 4,850` of `PKR 8,000`) + **Total Assets vs. Liabilities** summary strip.
  - Money Flow Charts: Segmented tabs for `Weekly` Donut, `Monthly` Budget vs. Actual Stacked Bar, `Vehicle` Mileage vs. Fuel Price Line, and `Health` Family Spend Bar.
  - **Province Utilities Card:** Dynamic DISCO (`K-Electric`) & Gas (`SSGC`) bill preview with `Switch Province` link, plus Upcoming Bills & Active Committee (BC) card.
  - Recent Transactions with **Inline Edit** controls.
- **Dual Calendar & Events:**
  - `Both / Greg / Hijri` mode toggle over a dual-date grid, plus `Islamic (6) / National / All Events` filter tabs showing **both Hijri and Gregorian dates** on every event row (`Shab-e-Barat`, `1st Ramzan`, `Chand Raat`, `Eid-ul-Fitr`, `Eid-ul-Adha`, `Ashura`, and national holidays) and linked Eid/Trip savings budgets.
- **Medical & Sehat Card Tracker:**
  - Configurable **Self, Wife, and Kids** (stepper + **editable kids' names**), **Salary vs. Medical Expenses** 6-month trend chart with editable monthly salary, **Illness Episodes** with editable event dates, **Medical Bills** with displayed & editable dates, **Sehat Sahulat Card / Insurance** out-of-pocket split, and **CSV / PDF** report export.
- **Savings, Committee (BC) & Investments Hub:**
  - Segmented tabs for **Committee (BC)** (member turns, WhatsApp reminders), **PSX Stocks** (`MEBL`, `LUCK`, `SYS`, `ENGRO`), and **Gold & Save** (`24K Gold`, `Meezan Islamic Income Fund`, `National Savings`, `Prize Bonds`) with an inline quick-log contribution form.
- **Settings & Localization:**
  - Editable Daily/Monthly PKR limits, 6-province dynamic utility matrix, Smart Automation switches (Bank SMS, Hijri Alerts, Zakat Fiqh Mode, Offline SQLite Sync), **Smart Setup Wizard** re-launch, and **CSV / PDF / JSON Backup** export.

---

## 5. Deliverable 4: UI/UX Component Breakdown (Google Stitch / Material 3)

| Component | Flutter & Material 3 Implementation |
| :--- | :--- |
| **Color & RTL System** | Emerald Green (`#004F28`), Crisp White (`#FFFFFF`), Soft Gold (`#C59B27`), Slate Text (`#181D18`). `Directionality` switches between `TextDirection.ltr` and `TextDirection.rtl` cleanly; PKR amounts stay `tabular-nums` LTR. |
| **Money Flow & Specialized Charts (`fl_chart`)** | **General:** Interactive Donut (`PieChart`) for daily/weekly spend; Stacked `BarChart` for Monthly Budget vs. Actual. **Vehicle:** Dual-series `LineChart` plotting `Mileage (km/L)` against `Fuel Price (PKR/L)` over time. **Medical:** `BarChart` comparing 6-month `Salary vs. Medical Expenses` + member breakdown. |
| **Dual Calendar Widget** | `TableCalendar` / custom `GridView` cell displaying Gregorian day (`titleMedium`) and Umm al-Qura Hijri day (`labelSmall`), paired with dual-dated Islamic & National event rows and Vacation/Eid sinking funds. |
| **Province-Dynamic Pickers** | `FilterChip` and `DropdownMenu` sheets bound to the active `provinceProvider`, hiding irrelevant utilities (e.g., showing `K-Electric` & `SSGC` in Sindh, `LESCO` & `SNGPL` in Punjab). |

---

## 6. Deliverable 5: High-Level Database Schema (Drift / SQLite)

All PKR values are stored as `INTEGER` (`int`) in **paisa** (`1 PKR = 100 paisa`).

- **`app_config`**: `id`, `provinceCode (PB|SD|KP|BL|IS|GA)`, `languageCode (en|ur)`, `biometricEnabled (Bool)`, `smsAutoParseEnabled (Bool)`, `fiqhMode (SUNNI|SHIA)`, `monthlySalaryPaisa`, `dailyLimitPaisa`, `onboardingCompleted (Bool)`
- **`wallets`**: `walletId (PK)`, `name` (*Cash*, *HBL*, *Meezan Bank*, *JazzCash*, *EasyPaisa*, *SadaPay*, *NayaPay*), `type (CASH|BANK|MOBILE_WALLET)`, `balancePaisa`, `isAsset (Bool)`
- **`family_members`**: `memberId (PK)`, `householdId`, `name`, `age`, `relationship (SELF|SPOUSE|CHILD|PARENT)`, `sehatCardActive (Bool)`, `privacyMode (SHARED|PRIVATE)`
- **`transactions`**: `txId (PK)`, `walletId (FK)`, `targetWalletId (FK nullable for transfers)`, `memberId (FK)`, `amountPaisa`, `type (EXPENSE|INCOME|TRANSFER|SADAQAH|BC|UDHAAR)`, `categoryId`, `merchantName`, `receiptImagePath (nullable)`, `notes`, `isRecurring (Bool)`, `recurrenceRule`, `gregorianEpochDay`, `hijriYear`, `hijriMonth`, `hijriDay`, `updatedAt`, `syncState`
- **`medical_episodes`**: `episodeId (PK)`, `memberId (FK)`, `title` (*Viral Fever*), `eventDateEpoch`, `status (ACTIVE|RECOVERED)`
- **`medical_expenses`**: `medTxId (PK)`, `txId (FK)`, `episodeId (FK nullable)`, `memberId (FK)`, `subCategory (DOCTOR|PHARMACY|LAB|HOSPITAL|EQUIPMENT)`, `providerName` (*Chughtai Lab*, *D. Watson*), `billDateEpoch`, `totalBillPaisa`, `coverageSource (NONE|SEHAT_CARD|INSURANCE)`, `coveredPaisa`, `outOfPocketPaisa`
- **`vehicles`**: `vehicleId (PK)`, `name` (*Honda Civic 2021*, *Honda CD 70 2023*), `type (CAR|BIKE|RICKSHAW)`, `currentOdometerKm`
- **`vehicle_logs`**: `logId (PK)`, `vehicleId (FK)`, `txId (FK)`, `logType (FUEL|MAINTENANCE)`, `odometerKm`, `liters (Real nullable)`, `pricePerLiterPaisa (nullable)`, `calculatedKmPerLiter (Real nullable)`, `serviceTag` (*AC Gas*, *Chain-Sprocket*)
- **`investments_and_savings`**: `assetId (PK)`, `assetType (PSX_STOCK|GOLD|MUTUAL_FUND|NATIONAL_SAVINGS|PRIZE_BOND)`, `symbolOrTitle` (*MEBL*, *24K Gold*, *Meezan Islamic Income*), `unitsOrTola (Real)`, `investedPaisa`, `currentValuePaisa`, `updatedAt`
- **`udhaar_entries`**: `udhaarId (PK)`, `personName`, `phoneE164`, `direction (LENT|BORROWED)`, `principalPaisa`, `settledPaisa`, `dueDateEpoch`, `status (OPEN|PARTIAL|SETTLED)`
- **`committees` & `zakat_records`**: `committeeId`, `totalPoolPaisa`, `myTurnNumber`, `memberPayments`; `zakatId`, `hijriYear`, `fiqhMode (SUNNI|SHIA)`, `nisabStandard`, `calculatedZakatPaisa`, `khumsPaisa`, `paidPaisa`.

---

## 7. Deliverable 6: Finalized Flutter Tech Stack Recommendation

| Layer | Recommended Package / Tech | Purpose |
| :--- | :--- | :--- |
| **Framework & Language** | **Flutter 3.x & Dart 3.x** | Single codebase compiling to native ARM on iOS & Android with Material 3. |
| **State Management** | **`flutter_riverpod`** | Reactive, testable state for provincial rules, multi-wallet balances, and offline sync. |
| **Local Database** | **`drift` + `sqlcipher_flutter_libs`** | Offline-first encrypted SQLite with reactive streams and complex SQL aggregations. |
| **Charts** | **`fl_chart`** | Interactive Donut, Stacked Bar, Mileage/Fuel Line, and Family Health Pie/Bar charts. |
| **Hijri Calendar** | **`hijri` (Umm al-Qura)** | Offline Gregorian ↔ Hijri conversion for dual-calendar grids and Zakat/Ramzan dates. |
| **Receipt OCR & SMS** | **`google_mlkit_text_recognition` + Android `MethodChannel`** | On-device receipt scanning (iOS/Android) and local bank SMS parsing (Android). |
| **Security & Auth** | **`local_auth` + `firebase_auth`** | FaceID / Fingerprint app lock + optional Google/Phone auth for cloud backup. |
| **Cloud Sync & Backup** | **`cloud_firestore` (or `supabase_flutter`)** | Encrypted delta sync when online; works 100% offline first. |
| **Export & Reminders** | **`pdf`, `excel`, `csv`, `url_launcher`** | Generate monthly PDF/Excel/CSV reports and launch `wa.me` WhatsApp reminders. |
