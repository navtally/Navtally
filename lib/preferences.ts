import type {
  AppLanguage,
  ResolvedTheme,
  ThemePreference,
} from "@/lib/types";

export const APP_LANGUAGES: readonly AppLanguage[] = ["en", "fa"];
export const THEME_PREFERENCES: readonly ThemePreference[] = [
  "light",
  "dark",
  "system",
];

export const DEFAULT_LANGUAGE: AppLanguage = "en";
export const DEFAULT_THEME: ThemePreference = "dark";

export function isAppLanguage(value: unknown): value is AppLanguage {
  return APP_LANGUAGES.includes(value as AppLanguage);
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference);
}

export function coerceLanguage(value: unknown): AppLanguage {
  return isAppLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function coerceTheme(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : DEFAULT_THEME;
}

/** Text direction implied by a language. */
export function directionFor(language: AppLanguage): "ltr" | "rtl" {
  return language === "fa" ? "rtl" : "ltr";
}

/** Resolve a stored preference against the OS theme. */
export function resolveTheme(
  preference: ThemePreference,
  systemTheme: ResolvedTheme,
): ResolvedTheme {
  return preference === "system" ? systemTheme : preference;
}
