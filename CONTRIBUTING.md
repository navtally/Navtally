# Contributing to Navtally

Thanks for helping improve Navtally. This document explains how to build,
verify, and submit a change.

## Principles to preserve

Navtally is a **local-first, single-user** trading journal. Contributions must
keep it that way:

- No accounts, authentication, cloud synchronization, or telemetry.
- No exchange connections or external APIs.
- No new dependencies unless they are genuinely necessary.
- No breaking changes to stored data, financial calculations, or the public
  interface.

The application binds to loopback only. Do not change that.

## Development environment

- **Node.js 22.13.0 or newer.** Persistence uses the built-in `node:sqlite`
  module, which is available without `--experimental-sqlite` from Node.js
  22.13.0. The 24.x and 26.x LTS lines are recommended.
- **npm**, bundled with Node.js.

```bash
git clone https://github.com/navtally/Navtally.git
cd Navtally
npm ci
npm run dev
```

Open <http://localhost:3100>.

Working on a copy of real data is not supported. Point a throwaway instance at
a synthetic database instead:

```bash
NAVTALLY_DB_PATH="$PWD/.test-data/demo.db" npm run dev
```

## Verification

Every change must pass the full verification suite:

```bash
npm run verify
```

That runs `typecheck`, `lint`, `test`, and a production `build`, in sequence.

### Tests for financial changes

Any change to P&L, fees, funding, leverage, break-even, ROI, drawdown, or the
equity curve **must** come with tests in `tests/`. Cover:

- Long and short positions.
- Leverage applied exactly once.
- Trading and funding fees, including negative funding as a credit.
- The realized-versus-unrealized split.

### Localization and accessibility

- All user-facing text belongs in the translation table in `lib/i18n.ts`, for
  **English and Persian together**. Do not hard-code either language in a
  component.
- Persian must keep RTL layout, Persian digits, and Jalali dates.
- Keep dialogs keyboard-accessible, focus-managed, and labelled.

### Data safety

- Tests write only into `.test-data/` or the operating system's temporary
  directory. Never point tests or the dev server at a real journal.
- Never commit a database file, a CSV/JSON export, or a screenshot containing
  real trades.

## Framework telemetry

The Next.js CLI sends anonymous framework usage telemetry during `next dev`
and `next build`. It is framework usage data and is **separate from your
trading data** — Navtally itself never uploads trades. Disable it if you
prefer:

```bash
NEXT_TELEMETRY_DISABLED=1 npm run build
```

CI already sets this.

## Pull requests

- Keep a pull request focused on one change, and explain **why** it is needed.
- Update or add tests when behavior changes.
- Update the translation entries for both English and Persian.
- Run `npm run verify` before opening a pull request.
- Do not include real trading records, database files, backups, or credentials.

## Reporting security issues

Do not open a public issue for a vulnerability. Follow
[`SECURITY.md`](./SECURITY.md) and report it privately.
