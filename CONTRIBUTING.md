# Contributing to KharchaPK

Thank you for helping improve KharchaPK for Pakistani households!

## Workflow

1. Fork the repository and create a branch from `main` (`git checkout -b fix/short-description`).
2. Keep changes focused and preserve existing Material Design 3 tokens (Emerald `#004f28`, Soft Gold `#c59b27`, Slate).
3. Maintain **100% English ↔ Urdu (`src/utils/i18n.ts`) key parity**.
4. Isolate PKR amounts, dates, Latin bank names, and account IDs with `dir="ltr"` / `.bidi-ltr` when adding Urdu UI.
5. Run checks before opening a pull request:
   ```bash
   npm run lint
   npm run build
   npx tsx --test src/services/__tests__/phase*.test.ts
   ```
6. Never commit `.env`, API keys, personal financial exports, or backup files.

## Financial Calculation Rules

- Use exact integer-paisa helpers in `src/utils/money.ts` for new financial logic.
- Transfers between wallets must never be counted as household expenses.
- Never hardcode unverified utility tariffs, fuel prices, or supermarket prices — make them user-configurable.
- Add or update unit tests in `src/services/__tests__/` for any calculation change.
