import { constants } from "node:buffer";
import { guardApiRequest, readJsonBody } from "@/lib/api-security";
import { appendTrades, listTrades, replaceJournal } from "@/lib/db";
import { duplicateIndexes, parseBackup, parseTradesCsv, validateBackup } from "@/lib/csv";
import {
  isWithinByteLimit,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_REQUEST_BYTES,
} from "@/lib/import-limits";
import { loadJournal } from "@/lib/journal";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = guardApiRequest(request, { mutation: true, json: true });
  if (blocked) return blocked;

  // Raw JSON avoids a second escaped string. Export uses JSON.stringify,
  // so its runtime string ceiling also bounds decoded backup text (up to
  // three UTF-8 bytes per UTF-16 code unit).
  const raw = request.headers.get("x-navtally-backup") === "1";
  const body = await readJsonBody(
    request,
    raw ? constants.MAX_STRING_LENGTH * 3 : MAX_IMPORT_REQUEST_BYTES,
  );
  if (!body.ok) return body.response;

  if (!body.value || typeof body.value !== "object") {
    return Response.json({ error: "Import payload is empty." }, { status: 400 });
  }

  const payload = (raw ? { kind: "json" } : body.value) as {
    kind?: unknown;
    content?: unknown;
    mode?: unknown;
    duplicates?: unknown;
    preview?: unknown;
    reviewRequired?: unknown;
  };

  if (payload.kind !== "csv" && payload.kind !== "json") {
    return Response.json(
      { error: "Choose a CSV or JSON import." },
      { status: 400 },
    );
  }

  const content = typeof payload.content === "string" ? payload.content : "";
  if (!raw && !content.trim()) {
    return Response.json({ error: "The selected file is empty." }, { status: 400 });
  }

  try {
    if (payload.kind === "csv") {
      if (!isWithinByteLimit(content, MAX_IMPORT_BYTES)) {
        return Response.json(
          { error: "The selected file is too large (maximum 8 MB)." },
          { status: 400 },
        );
      }
      const result = parseTradesCsv(content);
      if (result.errors.length > 0) {
        return Response.json(
          {
            error: "CSV import stopped. No trades were changed.",
            details: result.errors.slice(0, 30),
          },
          { status: 400 },
        );
      }

      const mode = payload.mode === "replace" ? "replace" : "append";
      const indexes = duplicateIndexes(result.trades, mode === "append" ? listTrades() : []);
      const hadMatches = Array.isArray(payload.preview) && payload.preview.length > 0;
      const needsReview = indexes.length > 0 || hadMatches || payload.reviewRequired === true;
      const consent = payload.duplicates === "skip" || payload.duplicates === "retain";
      if (needsReview && (!consent || JSON.stringify(payload.preview) !== JSON.stringify(indexes))) {
        return Response.json(
          { error: "Review duplicate trades before importing.", preview: indexes },
          { status: 409 },
        );
      }
      const skipped = new Set(payload.duplicates === "skip" ? indexes : []);
      const trades = result.trades.filter((_, index) => !skipped.has(index));
      if (mode === "replace") {
        replaceJournal({ trades });
      } else {
        appendTrades(trades);
      }

      return Response.json({
        data: loadJournal(),
        imported: trades.length,
        mode,
      });
    }

    // The whole backup is validated before the destructive replace below.
    const result = raw ? validateBackup(body.value) : parseBackup(content);
    if (result.errors.length > 0 || !result.settings) {
      return Response.json(
        {
          error: "Backup could not be restored. No data was changed.",
          details: result.errors.slice(0, 30),
        },
        { status: 400 },
      );
    }

    return replaceJournal(
      { settings: result.settings, trades: result.trades },
      () => Response.json({
        data: loadJournal(),
        imported: result.trades.length,
        mode: "replace",
      }),
    );
  } catch (error) {
    console.error("Import failed", error);
    return Response.json(
      { error: "Import failed. Check the file and local database." },
      { status: 500 },
    );
  }
}
