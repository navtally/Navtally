import assert from "node:assert/strict";
import test from "node:test";

import {
  APP_LANGUAGES,
  THEME_PREFERENCES,
  coerceLanguage,
  coerceTheme,
  directionFor,
  isAppLanguage,
  isThemePreference,
  resolveTheme,
} from "../lib/preferences";
import {
  validatePreferencesInput,
  validateSettingsInput,
} from "../lib/validation";

test("language and theme guards accept only known values", () => {
  assert.deepEqual(APP_LANGUAGES, ["en", "fa"]);
  assert.deepEqual(THEME_PREFERENCES, ["light", "dark", "system"]);
  assert.ok(isAppLanguage("fa"));
  assert.ok(!isAppLanguage("fr"));
  assert.ok(isThemePreference("system"));
  assert.ok(!isThemePreference("blue"));
});

test("coercion falls back to safe defaults", () => {
  assert.equal(coerceLanguage("fa"), "fa");
  assert.equal(coerceLanguage(undefined), "en");
  assert.equal(coerceTheme("light"), "light");
  assert.equal(coerceTheme("nonsense"), "dark");
});

test("direction follows the language", () => {
  assert.equal(directionFor("en"), "ltr");
  assert.equal(directionFor("fa"), "rtl");
});

test("resolveTheme maps system to the OS theme", () => {
  assert.equal(resolveTheme("light", "dark"), "light");
  assert.equal(resolveTheme("dark", "light"), "dark");
  assert.equal(resolveTheme("system", "light"), "light");
  assert.equal(resolveTheme("system", "dark"), "dark");
});

test("validatePreferencesInput accepts valid preferences", () => {
  assert.deepEqual(
    validatePreferencesInput({ language: "fa", theme: "system" }),
    { value: { language: "fa", theme: "system" }, errors: {} },
  );
});

test("validatePreferencesInput rejects unknown preferences", () => {
  const result = validatePreferencesInput({ language: "de", theme: "neon" });
  assert.equal(result.value, null);
  assert.ok(result.errors.language);
  assert.ok(result.errors.theme);
});

test("account settings validation stays limited to balance and currency", () => {
  // The original contract must not change (regression guard).
  assert.deepEqual(
    validateSettingsInput({ initialBalance: "25000", currency: "USDT" }),
    { value: { initialBalance: 25000, currency: "USDT" }, errors: {} },
  );
});
