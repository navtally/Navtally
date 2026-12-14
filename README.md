# Navtally — Personal Trading Journal

A local-first personal trading journal designed to help traders document,
measure, and improve their trading performance. The dashboard is built with
Next.js, TypeScript, Tailwind CSS, Recharts, and a local SQLite database. There
is no authentication, no exchange connection, and no external API: every figure
comes from trades stored on this device.

## Features

- Account settings for starting balance and display currency (`USD` or `USDT`)
- Add, edit, and delete Long or Short linear-futures positions
- Open positions marked to market, with realized and unrealized balances kept separate
- Automatic position size, quantity, net P&L, ROI, and break-even calculations
- Trading fees, funding fees (negative means a credit), stop loss, take profit,
  strategy, and notes on every trade
- Dashboard metrics recalculated from real trades: win rate, profit factor,
  maximum drawdown, average win/loss, streaks, and strategy performance
- Daily realized equity curve with 1M / 3M / 6M / 1Y ranges
- Search, status, result, direction, and strategy filters on the trade log
- CSV export and import, plus full JSON backup and restore
- Responsive sidebar and mobile drawer, accessible dialogs, empty states, and toasts
- Local SQLite persistence that survives restarts

## Stack

| Tool | Version |
| --- | --- |
| Node.js | ≥ 22.13.0 (26.x LTS recommended) |
| Next.js | 16.5.1 |
| React | 19.3.1 |
| TypeScript | 5.9.3 |
| Tailwind CSS | 3.4.19 |
| Recharts | 3.11.3 |
| Node SQLite | built-in `node:sqlite` |

## Requirements

- **Node.js 22.13.0 or newer.** Persistence uses Node's built-in
  [`node:sqlite`](https://nodejs.org/api/sqlite.html) module, which is only
  available *without* the `--experimental-sqlite` flag from Node.js 22.13.0
  (earlier releases require the flag). Node.js 26.x LTS is recommended;
  24.x LTS also works.
- **npm**, bundled with Node.js, to install dependencies and run scripts.

No external database, account, API key, or cloud service is required.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3100](http://localhost:3100).

Port `3100` is used because it avoids colliding with other local apps that may
already own port `3000`. Production mode uses the same port:

```bash
npm run build
npm start
```

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run verify` runs all four in sequence. The test suite covers long and short
P&L, leverage applied exactly once, trading and funding fees, break-even prices,
drawdown and equity-curve math, validation, CSV/JSON round-trips, trade CRUD, and
SQLite persistence across connections.

## Data and persistence

The database is created automatically at `data/navtally.db`. Override the path
with `NAVTALLY_DB_PATH` when running tests or an isolated instance:

```bash
NAVTALLY_DB_PATH="$PWD/.test-data/demo.db" npm run dev
```

`NORTHSTAR_DB_PATH` is still honoured as a fallback for existing setups. When
neither variable is set and `data/navtally.db` does not exist yet, an existing
`data/northstar.db` written by an earlier release is reused automatically, so an
upgrade never abandons an existing journal.

On first launch the journal is empty. The default starting balance is `25,000`
USD and can be changed from account settings. Existing trades are never seeded.

Backups are explicit: use **Data → Full JSON backup** to export both settings and
trades, or **Trades CSV** for spreadsheets. Restoring a JSON backup replaces the
current journal in one transaction; CSV imports can append or replace trades.
Malformed files are validated first and leave the database unchanged.

## P&L model

For a linear USDT-margined contract:

```text
notional   = margin × leverage
quantity   = notional ÷ entry price
gross P&L  = (valuation price − entry price) × quantity × direction
net P&L    = gross P&L − trading fees − funding fees
ROI        = net P&L ÷ margin
```

Leverage is applied once through the position size and never multiplied into
P&L again. Closed trades use the exit price; open trades use the mark price.
Realized balance is starting capital plus closed net P&L. Open P&L is reported
separately as unrealized and is only added to account equity.

## Localization, RTL and themes

- Interface languages: **English** and **Persian (Farsi)**, chosen in account
  settings.
- Direction switches automatically with the language — LTR for English and RTL
  for Persian — and Persian renders with Persian digits and Jalali calendar
  dates via `Intl`.
- Themes: **light**, **dark**, and **system**. Persian uses the bundled
  **Vazirmatn** typeface.

## License

Project-owned source code is released under the [MIT License](./LICENSE),
Copyright (c) 2026 Amir Mehrdadi.

The bundled **Vazirmatn** typeface in `public/fonts/Vazirmatn/` is licensed
separately under the **SIL Open Font License 1.1**; the full text is in
[`public/fonts/Vazirmatn/OFL.txt`](public/fonts/Vazirmatn/OFL.txt). The MIT
license does not replace or override that third-party font license.

## Project layout

```text
app/            Next.js app, pages, and API routes
components/     Dashboard, charts, tables, and dialogs
lib/            SQLite repository, finance, analytics, validation, CSV/JSON
tests/          Node test runner suites
data/           Local SQLite database (git-ignored)
```
