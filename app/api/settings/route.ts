import { guardApiRequest, readJsonBody } from "@/lib/api-security";
import { getSettings, updateSettings } from "@/lib/db";
import { loadJournal } from "@/lib/journal";
import {
  validatePreferencesInput,
  validateSettingsInput,
} from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const blocked = guardApiRequest(request, { mutation: false });
  if (blocked) return blocked;
  return Response.json({ settings: getSettings() });
}

export async function PUT(request: Request) {
  const blocked = guardApiRequest(request, { mutation: true, json: true });
  if (blocked) return blocked;

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const settingsResult = validateSettingsInput(body.value, getSettings().initialBalance);
  const preferencesResult = validatePreferencesInput(body.value);

  // Language/theme are optional for backward compatibility with the v1 contract
  // (balance + currency only). When present they must be valid; when absent the
  // current preferences are preserved.
  const record = (body.value ?? {}) as Record<string, unknown>;
  const includesPreferences = "language" in record || "theme" in record;

  if (
    !settingsResult.value ||
    (includesPreferences && !preferencesResult.value)
  ) {
    return Response.json(
      {
        error: "Please fix the highlighted settings.",
        fieldErrors: {
          ...settingsResult.errors,
          ...(preferencesResult.value ? {} : preferencesResult.errors),
        },
      },
      { status: 400 },
    );
  }

  try {
    const current = getSettings();
    updateSettings({
      initialBalance: settingsResult.value.initialBalance,
      currency: settingsResult.value.currency,
      language: preferencesResult.value?.language ?? current.language,
      theme: preferencesResult.value?.theme ?? current.theme,
    });
    return Response.json({ data: loadJournal() });
  } catch (error) {
    console.error("Failed to update settings", error);
    return Response.json(
      { error: "Could not save settings. Check the local database." },
      { status: 500 },
    );
  }
}
