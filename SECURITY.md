# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report privately to the maintainer or via GitHub Private Vulnerability Reporting once enabled on the repository. Include:
- Affected file or route
- Steps to reproduce
- Potential impact
- Suggested fix (if available)

## Security Architecture Notes

- **Secrets**: `GEMINI_API_KEY` is read exclusively on the server (`server.ts`) via `process.env` and is never exposed to client bundles.
- **Local-First Data**: Financial data, SMS text pasted by the user, and family records remain in browser `localStorage` and are never uploaded to backend routes.
- **Input & Output Safety**:
  - External citation URLs from `/api/market-rates` are validated to `http:` / `https:` on both server and client.
  - CSV exports escape spreadsheet formula triggers (`=`, `+`, `-`, `@`, tab, CR).
  - JSON backup imports enforce a 5 MB limit, validate top-level schema types, and strip `__proto__`, `constructor`, and `prototype` keys.
  - Server responses set `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Browser Storage Notice**: `localStorage` is plaintext within the browser origin. Do not store highly sensitive banking passwords or CNIC scans in the app.
