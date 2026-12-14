import assert from "node:assert/strict";
import test from "node:test";

import {
  createTranslator,
  translate,
  translateDetail,
  translateFieldErrors,
  translateServerMessage,
} from "../lib/i18n";
import {
  formatCompactMoney,
  formatMoney,
  formatPercent,
  formatShortDate,
  makeFormatters,
} from "../lib/format";

const PERSIAN_DIGITS = /[\u06F0-\u06F9]/;

test("English renders the source string verbatim", () => {
  assert.equal(translate("en", "Add trade"), "Add trade");
  assert.equal(translate("en", "Unknown key"), "Unknown key");
});

test("Persian translates known UI keys", () => {
  assert.equal(translate("fa", "Add trade"), "افزودن معامله");
  assert.equal(translate("fa", "Win rate"), "نرخ برد");
});

test("translation interpolates parameters in both languages", () => {
  assert.equal(
    translate("en", "Showing {{first}}–{{last}} of {{total}} · Page {{page}} of {{pages}}", {
      first: 1,
      last: 8,
      total: 20,
      page: 1,
      pages: 3,
    }),
    "Showing 1–8 of 20 · Page 1 of 3",
  );
  const fa = translate("fa", "Delete {{symbol}} trade", { symbol: "BTCUSDT" });
  assert.ok(fa.includes("BTCUSDT"));
  assert.ok(fa.includes("حذف"));
});

test("unknown keys fall back to English so text never disappears", () => {
  assert.equal(translate("fa", "Some brand new string"), "Some brand new string");
});

test("createTranslator binds a language", () => {
  const t = createTranslator("fa");
  assert.equal(t("Cancel"), "لغو");
});

test("server messages translate exactly and convert digits", () => {
  assert.equal(
    translateServerMessage("Symbol is required.", "fa"),
    "نماد الزامی است.",
  );
  const detail = translateDetail("Row 3: symbol: missing", "fa");
  assert.ok(detail.includes("سطر"));
  assert.ok(PERSIAN_DIGITS.test(detail));
  assert.ok(detail.includes("نماد"));
});

test("field errors are translated per message", () => {
  const translated = translateFieldErrors(
    { symbol: "Symbol is required.", margin: "Margin is required." },
    "fa",
  );
  assert.equal(translated.symbol, "نماد الزامی است.");
  assert.equal(translated.margin, "مارجین الزامی است.");
});

test("English money and percent formatting is unchanged", () => {
  assert.equal(formatMoney(1234.5, "USD", { decimals: 2 }), "$1,234.50");
  assert.equal(formatMoney(-50, "USDT", { decimals: 2 }), "-₮50.00");
  assert.equal(formatPercent(12.34, { decimals: 1 }), "12.3%");
  assert.equal(formatCompactMoney(1500, "USD"), "$1.5K");
});

test("Persian money and percent use Persian digits", () => {
  const money = formatMoney(1234.5, "USD", { decimals: 2 }, "fa");
  assert.ok(PERSIAN_DIGITS.test(money));
  assert.ok(money.includes("$"));
  const percent = formatPercent(12.5, { decimals: 1 }, "fa");
  assert.ok(PERSIAN_DIGITS.test(percent));
  assert.ok(percent.includes("٪"));
});

test("Persian dates render on the Jalali calendar", () => {
  const gregorian = formatShortDate("2026-01-01", "en");
  const jalali = formatShortDate("2026-01-01", "fa");
  assert.notEqual(gregorian, jalali);
  assert.ok(PERSIAN_DIGITS.test(jalali));
  assert.ok(!jalali.includes("Jan"));
});

test("makeFormatters binds every formatter to a language", () => {
  const fa = makeFormatters("fa");
  assert.ok(PERSIAN_DIGITS.test(fa.formatNumber(1234)));
  assert.ok(PERSIAN_DIGITS.test(fa.formatMoney(10, "USD")));
  const en = makeFormatters("en");
  assert.equal(en.formatNumber(1234), "1,234");
});
