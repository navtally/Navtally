<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-light.svg">
    <img alt="Navtally" src="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-light.svg" width="360">
  </picture>
</p>

<p align="center"><strong>Navigate your trading. Measure your edge.</strong></p>

<p align="center">
  <a href="./README.md"><img alt="English version — current language" src="https://img.shields.io/badge/ENGLISH-EN-007E77?style=for-the-badge&labelColor=08131F"></a>
  <a href="./README.fa.md"><img alt="Persian version" src="https://img.shields.io/badge/PERSIAN-FA-334155?style=for-the-badge&labelColor=08131F"></a>
</p>

<p align="center">
  A local-first personal trading journal for documenting, measuring, and improving your trading.
  Every figure is computed from trades stored on your own device — no account, no cloud, no exchange connection.
</p>

<p align="center">
  <a href="https://github.com/navtally/Navtally/actions/workflows/ci.yml"><img alt="CI workflow status" src="https://img.shields.io/github/actions/workflow/status/navtally/Navtally/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/navtally/Navtally?style=for-the-badge&logo=github&logoColor=F4F7FA&color=007E77&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally/forks"><img alt="GitHub forks" src="https://img.shields.io/github/forks/navtally/Navtally?style=for-the-badge&logo=github&logoColor=F4F7FA&color=007E77&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally"><img alt="Version 1.0.1" src="https://img.shields.io/badge/version-1.0.1-007E77?style=for-the-badge&labelColor=08131F"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-007E77?style=for-the-badge&labelColor=08131F"></a>
  <a href="https://nodejs.org"><img alt="Node.js 22.13.0 or newer" src="https://img.shields.io/badge/Node.js-%E2%89%A522.13.0-007E77?style=for-the-badge&logo=nodedotjs&logoColor=00C9BA&labelColor=08131F"></a>
  <a href="#data-privacy-and-persistence"><img alt="Local-first, no cloud" src="https://img.shields.io/badge/Local--first-No%20Cloud-007E77?style=for-the-badge&labelColor=08131F"></a>
</p>

<p align="center">
  <a href="https://nextjs.org"><img alt="Next.js 16.5.1" src="https://img.shields.io/badge/Next.js-16.5.1-000000?style=flat-square&logo=nextdotjs&logoColor=white"></a>
  <a href="https://react.dev"><img alt="React 19.3.1" src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript 5.9.3" src="https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript&logoColor=white"></a>
  <a href="https://nodejs.org/api/sqlite.html"><img alt="SQLite via node:sqlite" src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=flat-square&logo=sqlite&logoColor=white"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 3.4.19" src="https://img.shields.io/badge/Tailwind_CSS-3.4.19-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#data-privacy-and-persistence">Data &amp; Privacy</a> ·
  <a href="#verification">Verification</a> ·
  <a href="#license">License</a>
</p>

<p align="center">
  <img src="docs/screenshots/desktop-dark.png" alt="Navtally dashboard — trading overview in dark mode" width="920">
</p>

---

## Overview

Navtally is a **local-first, single-user** trading journal. It is built for traders who want to document,
measure, and improve their performance without handing their data to a service.

- **Your data stays on your device.** Trades live in a local SQLite database; Navtally itself does not upload your trading data.
- **No accounts and no integrations.** There is no authentication, no exchange connection, and no
  external API — every figure is computed from the trades you record.
- **Built for linear USDT-margined futures.** Long and short positions, leverage applied once, fees,
  funding, and clear realized versus unrealized accounting.

## Screenshots

Desktop dashboard in light mode:

<p align="center">
  <img src="docs/screenshots/desktop-light.png" alt="Navtally dashboard in light mode" width="920">
</p>

Mobile, dark and light:

<p align="center">
  <img src="docs/screenshots/mobile-dark.png" alt="Navtally on mobile in dark mode" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-light.png" alt="Navtally on mobile in light mode" width="250">
</p>

## Key Features

### Trading & positions
- Add, edit, and delete **Long** or **Short** linear-futures positions.
- Open positions marked to market, with **realized and unrealized P&L kept separate**.
- Automatic **position size, quantity, net P&L, ROI, and break-even** calculations.
- **Trading fees** and **funding fees** (a negative funding amount is a credit to the trader).
- **Stop loss**, **take profit**, **strategy**, and **notes** on every trade.

### Analytics & dashboard
- Metrics recalculated from real trades: **win rate, profit factor, maximum drawdown,
  average win/loss, streaks, and strategy performance**.
- **Realized balance chart** with 1M / 3M / 6M / 1Y ranges.
- Drawdown derived from the individual closed-trade sequence, so same-day peaks and troughs are not hidden.
- **Search** plus status, result, direction, and strategy filters on the trade log.

### Data & portability
- **CSV export and import** for spreadsheets.
- **Full JSON backup and restore** of your trades together with the account starting balance and currency.
- Local SQLite persistence that survives restarts.

### Interface
- Responsive sidebar and mobile drawer, accessible dialogs, empty states, and toasts.
- **English and Persian**, with automatic RTL/LTR, Persian digits, and Jalali dates.
- **Light, dark, and system** themes.

### Account & settings
- Starting balance and display currency (**USD** or **USDT**), configurable at any time.

## Quick Start

**Development**

```bash
git clone https://github.com/navtally/Navtally.git
cd Navtally
npm install
npm run dev
```

Open [http://localhost:3100](http://localhost:3100). Port `3100` avoids colliding with other local apps
that may already own port `3000`.

**Production**

```bash
npm run build
npm start
```

Production mode uses the same port (`3100`).

## Requirements

- **Node.js 22.13.0 or newer.** Persistence uses Node's built-in
  [`node:sqlite`](https://nodejs.org/api/sqlite.html) module, which is only available *without* the
  `--experimental-sqlite` flag from Node.js 22.13.0 (earlier releases require the flag).
  The current Node.js LTS (**26.x**) is recommended; **24.x** LTS also works.
- **npm**, bundled with Node.js, to install dependencies and run the scripts.

There is no external database, account, API key, or cloud service to configure.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js `>= 22.13.0` |
| Framework | Next.js 16.5.1 (App Router) |
| UI | React 19.3.1 |
| Language | TypeScript 5.9.3 |
| Styling | Tailwind CSS 3.4.19 |
| Charts | Recharts 3.11.3 |
| Persistence | SQLite via the built-in `node:sqlite` module |

## Data, Privacy and Persistence

Navtally is local-first and single-user. It has **no authentication, no exchange connection, and no
external API**; every value in the app comes from trades stored on this device.

The database is created automatically at `data/navtally.db`. Override the path with
`NAVTALLY_DB_PATH` when running tests or an isolated instance:

```bash
NAVTALLY_DB_PATH="$PWD/.test-data/demo.db" npm run dev
```

`NORTHSTAR_DB_PATH` is still honoured as a fallback for existing setups. When neither variable is set
and `data/navtally.db` does not exist yet, an existing `data/northstar.db` written by an earlier release
is reused automatically, so an upgrade never abandons an existing journal.

On first launch the journal is empty. The default starting balance is `25,000` USD and can be changed
from account settings. Existing trades are never seeded.

Backups are explicit:

- **Data → Full JSON backup** exports your trades together with the account starting balance and
  currency. Interface preferences such as language and theme are stored locally and are **not** part of
  the backup.
- **Trades CSV** exports the trade log for spreadsheets.
- Restoring a JSON backup replaces the current journal in one transaction; CSV imports can append or
  replace trades. The 8 MB file limit applies to CSV. JSON backups retain trade IDs and timestamps.
- CSV append checks the journal and earlier rows in the file. Replace checks only earlier file rows.
  Review exact matches and choose **Skip duplicates** or **Keep all rows**.
- Enter decimals with a dot and no thousands separators. Net P&L includes fees and signed funding
  before rounding to cents per trade. Exact half cents round away from zero.
- Malformed files are validated first and leave the database unchanged.

The `data/` directory is git-ignored; Navtally itself does not upload this data.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run verify` runs all four in sequence. The test suite covers long and short P&L, leverage applied
exactly once, trading and funding fees, break-even prices, drawdown and equity-curve math, validation,
CSV/JSON round-trips, trade CRUD, and SQLite persistence across connections.

## P&L Calculation Model

For a linear USDT-margined contract:

```text
notional   = margin × leverage
quantity   = notional ÷ entry price
gross P&L  = (valuation price − entry price) × quantity × direction
net P&L    = gross P&L − trading fees − funding fees
ROI        = net P&L ÷ margin
```

Leverage is applied once through the position size and never multiplied into P&L again. Closed trades
use the exit price; open trades use the mark price. Realized balance is starting capital plus closed net
P&L. Open P&L is reported separately as unrealized and is only added to account equity.

## Localization, RTL and Themes

- Interface languages: **English** and **Persian (Farsi)**, chosen in account settings.
- Direction switches automatically with the language — **LTR** for English and **RTL** for Persian — and
  Persian renders with **Persian digits** and **Jalali calendar dates** via `Intl`.
- Themes: **light**, **dark**, and **system**. Persian uses the bundled **Vazirmatn** typeface.

## License

Project-owned source code is released under the [MIT License](./LICENSE),
Copyright (c) 2026 Amir Mehrdadi.

The bundled **Vazirmatn** typeface in `public/fonts/Vazirmatn/` is licensed separately under the
**SIL Open Font License 1.1**; the full text is in
[`public/fonts/Vazirmatn/OFL.txt`](public/fonts/Vazirmatn/OFL.txt). The MIT license does not replace or
override that third-party font license.

## Project Structure

```text
app/            Next.js App Router pages and API routes
components/     Dashboard, charts, tables, and dialogs
lib/            SQLite repository, finance, analytics, validation, CSV/JSON
public/brand/   Logos, application icons, and the web manifest
public/fonts/   Self-hosted Vazirmatn (Persian) and its OFL license
tests/          Node test runner suites
data/           Local SQLite database (git-ignored)
```
