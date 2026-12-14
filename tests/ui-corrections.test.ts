import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { MESSAGES_FA } from "../lib/i18n";
import { EMPTY_VALUE, showWhen } from "../lib/presentation";

/*
 * UI/UX & Mobile Correction 004 regression guard.
 *
 * These assertions pin the presentation-layer corrections that the audit
 * requested — empty-state semantics, the shared dialog behaviour, mobile access
 * to Data & backups, and the accurate local-storage wording — without touching
 * any financial calculation or API contract.
 */

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

test("empty-state helper keeps measured zeros and blanks only missing data", () => {
  assert.equal(showWhen(false, "$0.00"), EMPTY_VALUE);
  assert.equal(showWhen(true, "$0.00"), "$0.00");
  assert.equal(showWhen(true, "0.0%"), "0.0%");
});

test("Best day and Worst day fall back to an em dash only without a closed day", () => {
  const chart = read("components/equity-chart.tsx");
  assert.ok(chart.includes("hasDailyData"), "equity chart must gate best/worst day");
  assert.equal((chart.match(/hasDailyData\s*\?/g) ?? []).length, 2);
});

test("Win rate and Max drawdown are blank for a journal with no closed trades", () => {
  const dashboard = read("components/dashboard.tsx");
  assert.ok(dashboard.includes("hasClosedTrades ? format.formatPercent(summary.winRate)"));
  assert.ok(dashboard.includes('t("Win rate")'));
  assert.ok(MESSAGES_FA["Win rate"]);
});

test("Win rate in the execution panel is not fabricated when empty", () => {
  const panel = read("components/execution-panel.tsx");
  assert.ok(
    panel.includes("EMPTY_VALUE"),
    "empty win-rate ring must use the shared em dash",
  );
  assert.ok(!panel.includes("format.formatNumber(0)"));
});

test("modal and mobile drawer delegate to the shared dialog behaviour", () => {
  const modal = read("components/modal.tsx");
  const sidebar = read("components/sidebar.tsx");
  assert.ok(modal.includes("useDialogA11y"), "modal must use the shared hook");
  assert.ok(sidebar.includes("useDialogA11y"), "drawer must use the shared hook");
  // Escape must only close the top-most dialog, so the old ad-hoc listener is gone.
  assert.ok(!modal.includes('event.key === "Escape"'));
  const hook = read("lib/dialog-a11y.ts");
  assert.ok(hook.includes('event.key === "Escape"'));
  assert.ok(hook.includes('event.shiftKey'));
  assert.ok(hook.includes('openDialogs[openDialogs.length - 1]'));
});

test("Data & backups is reachable from the mobile navigation", () => {
  const sidebar = read("components/sidebar.tsx");
  assert.ok(sidebar.includes('t("Journal data & backups")'));
  const dashboard = read("components/dashboard.tsx");
  assert.ok(dashboard.includes("onOpenData={() => setDataOpen(true)}"));
});

test("storage wording is accurate and never hard-codes a database path", () => {
  const settings = read("components/settings-modal.tsx");
  assert.ok(
    settings.includes("local SQLite database on this device"),
    "settings must not hard-code the override-able path",
  );
  assert.ok(!settings.includes("data/northstar.db"));
  for (const source of [read("components/data-modal.tsx"), settings]) {
    assert.ok(!source.includes("northstar.db"));
  }
});

test("CSV import states the Replace all and duplicate-append consequences", () => {
  const modal = read("components/data-modal.tsx");
  const keys = [
    "This replaces every trade in your journal with the trades in this CSV. This can't be undone.",
    "This adds trades from the CSV to your journal. Importing the same trades again creates duplicates.",
    "Use a CSV exported from Navtally, or include these required columns: symbol, side, entry_date, entry_price, margin, leverage, strategy. Navtally checks every row before saving.",
  ];
  for (const key of keys) {
    assert.ok(modal.includes(key), `data modal missing: ${key}`);
    assert.ok(MESSAGES_FA[key], `missing Persian copy for: ${key}`);
  }
});

test("selected chips use the semantic selection token, not translucent slate", () => {
  for (const file of [
    "components/data-modal.tsx",
    "components/settings-modal.tsx",
    "components/trade-modal.tsx",
    "components/equity-chart.tsx",
    "components/trades-table.tsx",
  ]) {
    assert.ok(!read(file).includes("bg-selected/[0.09]"), `${file} still uses grey chips`);
  }
  const css = read("app/globals.css");
  assert.ok(css.includes("--selection:"));
});
