import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  MESSAGES_FA,
  translate,
  translateFieldName,
} from "../lib/i18n";
import {
  formatDuration,
  formatFactor,
  formatLeverage,
  formatMoney,
  formatPercent,
  formatTime,
  makeFormatters,
} from "../lib/format";

/*
 * NS-A03 / NS-A04 / NS-A15 / NS-A16 guardrail.
 *
 * NS-A03: Persian terminology drifted between synonyms (e.g. "موجودی تحققیافته"
 * vs the approved "موجودی تحقق‌یافته", "میزکار" for the dashboard).
 * NS-A04: mixed-direction monetary values rendered as `39.19$-` in RTL.
 * NS-A15: Persian typography lost its joins under Latin letter-spacing, and
 * Persian digits fell back out of the mono font.
 * NS-A16: chart ranges, leverage, clock times and aria-labels stayed English.
 */

const PERSIAN_LETTER = /[\u0600-\u06FF]/;
const LATIN_LETTER = /[A-Za-z]/;

const root = process.cwd();
const componentsDir = path.join(root, "components");

function componentSources(): Array<{ file: string; source: string }> {
  return readdirSync(componentsDir)
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => ({
      file,
      source: readFileSync(path.join(componentsDir, file), "utf8"),
    }));
}

// ── Terminology ─────────────────────────────────────────────────────────────

test("approved glossary is applied to every Persian value", () => {
  // A retired term must not appear anywhere, except where it is a prefix of the
  // approved longer phrase (e.g. "توزیع برد" inside "توزیع برد و باخت").
  const retired: Array<{
    term: string;
    replacement: string;
    allowedPrefixOf?: string;
  }> = [
    { term: "موجودی تحققیافته", replacement: "موجودی تحقق‌یافته" },
    { term: "نشانه‌گذاری به بازار", replacement: "بر اساس قیمت مبنا" },
    { term: "محافظ افت سرمایه", replacement: "حد هشدار افت سرمایه" },
    { term: "میزکار", replacement: "داشبورد" },
    { term: "کیفیت اجرا", replacement: "عملکرد معاملاتی" },
    { term: "دفتر معاملات", replacement: "تاریخچه معاملات" },
    {
      term: "توزیع برد",
      replacement: "توزیع برد و باخت",
      allowedPrefixOf: "توزیع برد و باخت",
    },
    { term: "ضریب سود", replacement: "فاکتور سود" },
    { term: "از قله تا دره", replacement: "از سقف تا کف" },
    { term: "در انتظار نخستین بستن", replacement: "در انتظار اولین معامله بسته‌شده" },
    { term: "میانگین نگهداری", replacement: "میانگین مدت معامله" },
    { term: "روند کنونی", replacement: "توالی برد و باخت" },
    { term: "وثیقهٔ قفل‌شده", replacement: "مارجین درگیر" },
    { term: "سنجه", replacement: "شاخص" },
    { term: "ژورنال SQLite محلی", replacement: "ژورنال معاملاتی محلی" },
    { term: "نگارش", replacement: "نسخه" },
    { term: "معامله‌گر محلی", replacement: "معامله‌گر" },
    { term: "فقط محلی", replacement: "ذخیره روی دستگاه" },
    { term: "منحنی سرمایه", replacement: "نمودار موجودی تحقق‌یافته" },
    { term: "سود/زیان تحقق‌نیافته", replacement: "سود و زیان تحقق‌نیافته" },
    { term: "سرمایهٔ حساب", replacement: "ارزش کل حساب" },
  ];

  const offenders: string[] = [];
  for (const { term, replacement, allowedPrefixOf } of retired) {
    for (const [english, persian] of Object.entries(MESSAGES_FA)) {
      // Strip every occurrence of the approved longer phrase, then look for the
      // retired term in what remains.
      const remainder = allowedPrefixOf
        ? persian.split(allowedPrefixOf).join("")
        : persian;
      if (remainder.includes(term)) {
        offenders.push(`"${english}" -> "${persian}" (use ${replacement})`);
      }
    }
  }
  assert.deepEqual(offenders, [], `retired Persian terminology:\n${offenders.join("\n")}`);
});

test("glossary translations resolve for the headline labels", () => {
  const expected: Record<string, string> = {
    "Trade performance": "عملکرد معاملاتی",
    "Closed trade outcomes": "نتایج معاملات بسته‌شده",
    "Trade log": "تاریخچهٔ معاملات",
    Workspace: "داشبورد",
    "Drawdown warning": "هشدار افت سرمایه",
    "Local trader": "معامله‌گر",
    "Local-only": "ذخیره روی دستگاه",
    "Realized balance": "موجودی تحقق‌یافته",
    "Unrealized P&L": "سود و زیان تحقق‌نیافته",
    "Account equity": "ارزش کل حساب",
    "Realized balance chart": "نمودار موجودی تحقق‌یافته",
    "Profit factor": "فاکتور سود",
    "Mark price": "قیمت مبنای ارزش‌گذاری",
    "Mark to market": "بر اساس قیمت مبنا",
    "Break-even": "قیمت سربه‌سر",
    "Avg. holding time": "میانگین مدت نگهداری پوزیشن",
    "Current streak": "برد یا باخت پیاپی",
    "closed only": "فقط معاملات بسته‌شده",
    "Awaiting first close": "در انتظار اولین معامله بسته‌شده",
    "Locked collateral · {{fees}} total fees":
      "مارجین پوزیشن‌های باز · {{fees}} خالص کارمزد و فاندینگ همهٔ معاملات",
    "Local SQLite journal · v1.1": "ژورنال معاملاتی محلی · نسخهٔ ۱.۱",
  };
  for (const [english, persian] of Object.entries(expected)) {
    assert.equal(translate("fa", english), persian, `wrong Persian for "${english}"`);
  }
});

test("every component translation key exists in the Persian table", () => {
  const missing: string[] = [];
  for (const { file, source } of componentSources()) {
    for (const match of source.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)*)"/g)) {
      if (!(match[1] in MESSAGES_FA)) missing.push(`${file}: ${match[1]}`);
    }
  }
  assert.deepEqual(missing, [], `untranslated keys:\n${missing.join("\n")}`);
});

test("t() calls with a conditional English key still resolve", () => {
  // `t(cond ? "A" : "B")` is scanned by hand because the regex above only sees
  // the first literal. Both branches are covered by the check below.
  const conditionalKeys: Record<string, string[]> = {
    "trade-modal.tsx": ["Exit price", "Mark price"],
    "settings-modal.tsx": [
      "You have {{count}} recorded trade",
      "You have {{count}} recorded trades",
    ],
    "data-modal.tsx": [
      "Backup restored. {{count}} trade recovered.",
      "Backup restored. {{count}} trades recovered.",
      "Imported {{count}} trade.",
      "Imported {{count}} trades.",
      "{{count}} trade · open in a spreadsheet or re-import into Navtally",
      "{{count}} trades · open in a spreadsheet or re-import into Navtally",
      "This replaces every trade in your journal with the trades in this CSV. This can't be undone.",
      "This adds trades from the CSV to your journal. Importing the same trades again creates duplicates.",
    ],
    "execution-panel.tsx": [
      "{{count}} trade",
      "{{count}} trades",
      "{{count}} trade · {{amount}} net",
      "{{count}} trades · {{amount}} net",
    ],
    "trades-table.tsx": ["Mark", "Exit", "Unrealized", "Realized"],
    "dashboard.tsx": [
      "{{wins}} wins · {{losses}} losses",
      "{{wins}} wins · {{losses}} losses · {{be}} BE",
      "{{count}} day from peak to trough",
      "{{count}} days from peak to trough",
    ],
    "equity-chart.tsx": ["{{count}} win", "{{count}} wins", "{{count}} loss", "{{count}} losses"],
  };
  const sources = new Map(componentSources().map((c) => [c.file, c.source]));
  const missing: string[] = [];
  for (const [file, keys] of Object.entries(conditionalKeys)) {
    assert.ok(sources.has(file), `missing component ${file}`);
    for (const key of keys) {
      if (!(key in MESSAGES_FA)) missing.push(`${file}: ${key}`);
    }
  }
  assert.deepEqual(missing, [], `untranslated conditional keys:\n${missing.join("\n")}`);
});

test("chart range labels and leverage hints are localized", () => {
  assert.equal(translate("fa", "1M"), "۱ ماه");
  assert.equal(translate("fa", "3M"), "۳ ماه");
  assert.equal(translate("fa", "6M"), "۶ ماه");
  assert.equal(translate("fa", "1Y"), "۱ سال");
  assert.equal(translate("fa", "1× – 125×"), "۱ تا ۱۲۵ برابر");
  assert.ok(PERSIAN_LETTER.test(translate("fa", "Open navigation menu")));
  assert.ok(PERSIAN_LETTER.test(translate("fa", "Close notifications")));
});

// ── Bidi / numeric presentation ──────────────────────────────────────────────

const LRI = "\u2066";
const PDI = "\u2069";

test("English money formatting is untouched by the bidi isolation", () => {
  assert.equal(formatMoney(1234.5, "USD", { decimals: 2 }), "$1,234.50");
  assert.equal(formatMoney(-50, "USDT", { decimals: 2 }), "-₮50.00");
  assert.equal(formatMoney(50, "USD", { decimals: 2, signed: true }), "+$50.00");
  assert.equal(formatPercent(12.34, { decimals: 1 }), "12.3%");
  assert.ok(!formatMoney(1234.5, "USD", { decimals: 2 }).includes(LRI));
});

test("Persian signed values keep the sign on the leading edge", () => {
  const negative = formatMoney(-39.19, "USD", { decimals: 2 }, "fa");
  // The minus must precede the currency symbol, inside a bidi isolate.
  assert.ok(negative.startsWith(LRI), "expected a leading LRI");
  assert.ok(negative.endsWith(PDI), "expected a trailing PDI");
  const body = negative.slice(LRI.length, -PDI.length);
  assert.ok(body.startsWith("-"), `sign must lead, received "${body}"`);
  assert.ok(body.includes("$"), "currency symbol must stay in the value");
  assert.ok(/[۰-۹]/.test(body), "expected Persian digits");

  const positive = formatMoney(39.19, "USD", { decimals: 2, signed: true }, "fa");
  const positiveBody = positive.slice(LRI.length, -PDI.length);
  assert.ok(positiveBody.startsWith("+"), `sign must lead, received "${positiveBody}"`);
});

test("Persian percent keeps the sign and the Persian percent sign", () => {
  const value = formatPercent(-12.5, { signed: true, decimals: 1 }, "fa");
  assert.ok(value.startsWith(LRI) && value.endsWith(PDI));
  const body = value.slice(LRI.length, -PDI.length);
  assert.ok(/[۰-۹]/.test(body));
  assert.ok(body.endsWith("٪"), `expected a Persian percent sign, received "${body}"`);
});

test("Persian leverage is a multiplier in Persian digits", () => {
  assert.equal(formatLeverage(10, "en"), "10×");
  const fa = formatLeverage(10, "fa");
  assert.ok(/[۰-۹]/.test(fa));
  // Isolated so the neutral × cannot jump in front of the digits in RTL.
  assert.ok(fa.startsWith(LRI) && fa.endsWith(PDI));
  assert.ok(fa.slice(LRI.length, -PDI.length).endsWith("×"));
});

test("profit factor reads as a ratio, isolated like leverage", () => {
  assert.equal(formatFactor(0.83, 2, "en"), "0.83×");
  const fa = formatFactor(0.83, 2, "fa");
  assert.ok(/[۰-۹]/.test(fa));
  assert.ok(fa.startsWith(LRI) && fa.endsWith(PDI));
  assert.ok(fa.slice(LRI.length, -PDI.length).endsWith("×"));
});

test("Persian clock times use Persian digits, English is unchanged", () => {
  assert.equal(formatTime("09:35", "en"), "09:35");
  const fa = formatTime("09:35", "fa");
  assert.ok(/[۰-۹]/.test(fa));
  assert.ok(!/[0-9]/.test(fa));
  assert.equal(fa.length, 5);
});

test("Persian durations read naturally and stay numeric", () => {
  assert.equal(formatDuration(45, "en"), "45m");
  const minutes = formatDuration(45, "fa");
  assert.ok(minutes.includes("دقیقه"), `received "${minutes}"`);
  assert.ok(/[۰-۹]/.test(minutes));
  const mixed = formatDuration(150, "fa");
  assert.ok(mixed.includes("ساعت") && mixed.includes("دقیقه"));
  assert.ok(!/[0-9]/.test(mixed));
});

test("formatters are bound per language without leaking across", () => {
  const fa = makeFormatters("fa");
  const en = makeFormatters("en");
  assert.ok(/[۰-۹]/.test(fa.formatMoney(10, "USD")));
  assert.equal(en.formatMoney(10, "USD"), "$10.00");
  assert.ok(fa.formatLeverage(5).includes("×"));
  assert.equal(en.formatLeverage(5), "5×");
});

test("field labels stay localized in detail messages", () => {
  assert.equal(translateFieldName("markPrice", "fa"), "قیمت مبنای ارزش‌گذاری");
  assert.equal(translateFieldName("markPrice", "en"), "Mark price");
});

// ── Typography / RTL CSS guardrails ─────────────────────────────────────────

test("Persian typography rules neutralise Latin letter-spacing", () => {
  const css = readFileSync(path.join(root, "app", "globals.css"), "utf8");
  assert.ok(
    css.includes('html[lang="fa"] [class*="tracking-"]'),
    "expected a Persian letter-spacing override",
  );
  assert.ok(
    /html\[lang="fa"\] \[class\*="tracking-"\][\s\S]*?letter-spacing:\s*normal/.test(css),
    "Persian tracking override must reset letter-spacing",
  );
  assert.ok(
    /html\[lang="fa"\] \.font-mono[\s\S]*?Vazirmatn/.test(css),
    "Persian digits must render in Vazirmatn, not the mono fallback",
  );
});

test("no Persian copy is left with Latin-only labels", () => {
  // Values that are pure symbols / brand names are exempt.
  const exemptions = new Set([
    "CSV",
    "JSON",
    "SQLite",
    "USDT",
    "USD",
    "API",
    "ROI",
    "P&L",
    "BE",
    "—",
    "…",
    "٫",
  ]);
  const offenders = Object.entries(MESSAGES_FA).filter(([, persian]) => {
    if (exemptions.has(persian)) return false;
    // A Persian value may mention Latin technical terms; it must contain at
    // least one Persian letter.
    return !PERSIAN_LETTER.test(persian);
  });
  assert.deepEqual(
    offenders.map(([english]) => english),
    [],
    "Persian values without any Persian text",
  );
});

test("English source strings never render Persian", () => {
  const offenders = Object.keys(MESSAGES_FA).filter((key) => PERSIAN_LETTER.test(key));
  assert.deepEqual(offenders, [], "Persian leaked into English source keys");
  assert.equal(translate("en", "Realized balance"), "Realized balance");
  assert.ok(!PERSIAN_LETTER.test(translate("en", "Realized balance")));
});

test("Persian labels do not silently fall back to English at runtime", () => {
  // Only genuinely brand-only strings may match their English source.
  const brandOnly = new Set([
    "Navtally",
    "USD / USDT linear futures",
    "USD and USDT are treated as equivalent account units.",
  ]);
  const fallbacks = Object.keys(MESSAGES_FA).filter(
    (key) => MESSAGES_FA[key] === key && !brandOnly.has(key),
  );
  assert.deepEqual(fallbacks, [], "Persian entry identical to its English key");
});

test("no component hardcodes a Persian string outside the table", () => {
  // Two intentional exceptions, both of which are language-neutral by design:
  //  · "٪" is the Persian percent glyph that replaces "%" next to a number.
  //  · "فارسی" is the native name of the language in the language picker, which
  //    must read the same in the English UI.
  const allowed = new Set(["٪", "فارسی"]);
  const offenders: string[] = [];
  for (const { file, source } of componentSources()) {
    for (const match of source.matchAll(/"([^"\n]*[\u0600-\u06FF][^"\n]*)"/g)) {
      if (allowed.has(match[1])) continue;
      offenders.push(`${file}: ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], `Persian literals in components:\n${offenders.join("\n")}`);
});

test("Latin text is still allowed to appear where the design needs it", () => {
  // Guard against an over-eager sweep: the brand wordmark is rendered from the
  // canonical Latin SVG asset, not a localized text label.
  const sidebar = readFileSync(path.join(componentsDir, "sidebar.tsx"), "utf8");
  const brandLogo = readFileSync(
    path.join(componentsDir, "brand-logo.tsx"),
    "utf8",
  );
  assert.ok(
    sidebar.includes('variant="horizontal"'),
    "sidebar must render the canonical horizontal brand asset",
  );
  assert.ok(
    brandLogo.includes("/brand/navtally-"),
    "brand wordmark must come from the Latin SVG asset",
  );
  assert.ok(LATIN_LETTER.test(sidebar));
});
