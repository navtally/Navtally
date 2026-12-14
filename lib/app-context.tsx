"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { makeFormatters, type AppFormatters } from "@/lib/format";
import {
  createTranslator,
  translate,
  type Translator,
} from "@/lib/i18n";
import { directionFor, resolveTheme } from "@/lib/preferences";
import type {
  AppLanguage,
  Currency,
  DashboardData,
  JournalSettings,
  ResolvedTheme,
  ThemePreference,
} from "@/lib/types";

interface SettingsInput {
  initialBalance: number;
  currency: Currency;
  language: AppLanguage;
  theme: ThemePreference;
}

interface AppContextValue {
  settings: JournalSettings;
  language: AppLanguage;
  dir: "ltr" | "rtl";
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  t: Translator;
  format: AppFormatters;
  updateSettings: (input: SettingsInput) => Promise<DashboardData>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeSystemTheme(callback: () => void): () => void {
  const mediaQuery = window.matchMedia(DARK_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function getServerSystemTheme(): ResolvedTheme {
  return "dark";
}

interface AppProviderProps {
  children: React.ReactNode;
  initialSettings: JournalSettings;
}

export function AppProvider({ children, initialSettings }: AppProviderProps) {
  const [settings, setSettings] = useState<JournalSettings>(initialSettings);

  // Subscribes to the OS colour-scheme without calling setState inside an
  // effect (keeps React 19's purity rules happy and avoids cascading renders).
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemTheme,
    getServerSystemTheme,
  );

  const language = settings.language;
  const theme = settings.theme;
  const dir = directionFor(language);
  const resolvedTheme = resolveTheme(theme, systemTheme);

  // Reflect the resolved theme on <html> so Tailwind's `dark`/`light` class
  // strategy and CSS variables apply everywhere, including portals.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", resolvedTheme === "light");
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.style.colorScheme = resolvedTheme;
    root.dataset.theme = theme;
    root.dataset.resolvedTheme = resolvedTheme;
  }, [resolvedTheme, theme]);

  // Reflect language direction, locale, and typography.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = dir;
    const persian = language === "fa";
    root.classList.toggle("font-persian", persian);
    document.body.classList.toggle("font-persian", persian);
  }, [language, dir]);

  // Keep the browser-tab title in step with the interface language. The English
  // title is the catalog key, so it renders verbatim and stays unchanged.
  useEffect(() => {
    document.title = translate(language, "Navtally — Personal Trading Journal");
  }, [language]);

  const updateSettings = useCallback(
    async (input: SettingsInput): Promise<DashboardData> => {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        let message = "Could not save settings. Check the local database.";
        try {
          const body = (await response.json()) as { error?: string };
          if (body?.error) message = body.error;
        } catch {
          /* keep default message */
        }
        throw new Error(message);
      }

      const { data } = (await response.json()) as { data: DashboardData };
      setSettings(data.settings);
      return data;
    },
    [],
  );

  const value = useMemo<AppContextValue>(() => {
    return {
      settings,
      language,
      dir,
      theme,
      resolvedTheme,
      t: createTranslator(language),
      format: makeFormatters(language),
      updateSettings,
    };
  }, [settings, language, dir, theme, resolvedTheme, updateSettings]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
