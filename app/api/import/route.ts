import { guardApiRequest, readJsonBody } from "@/lib/api-security";
import { appendTrades, replaceJournal } from "@/lib/db";
import { parseBackup, parseTradesCsv } from "@/lib/csv";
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

  const body = await readJsonBody(request, MAX_IMPORT_REQUEST_BYTES);
  if (!body.ok) return body.response;

  if (!body.value || typeof body.value !== "object") {
    return Response.json({ error: "Import payload is empty." }, { status: 400 });
  }

  const payload = body.value as {
    kind?: unknown;
    content?: unknown;
    mode?: unknown;
  };

  if (payload.kind !== "csv" && payload.kind !== "json") {
    return Response.json(
      { error: "Choose a CSV or JSON import." },
      { status: 400 },
    );
  }

  if (
    typeof payload.content !== "string" ||
    payload.content.trim() === ""
  ) {
    return Response.json({ error: "The selected file is empty." }, { status: 400 });
  }

  // The 8 MB contract is defined in bytes and checked on the decoded content,
  // independently of how the JSON envelope encoded it.
  if (!isWithinByteLimit(payload.content, MAX_IMPORT_BYTES)) {
    return Response.json(
      { error: "The selected file is too large (maximum 8 MB)." },
      { status: 400 },
    );
  }

  try {
    if (payload.kind === "csv") {
      const result = parseTradesCsv(payload.content);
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
      if (mode === "replace") {
        replaceJournal({ trades: result.trades });
      } else {
        appendTrades(result.trades);
      }

      return Response.json({
        data: loadJournal(),
        imported: result.trades.length,
        mode,
      });
    }

    // The whole backup is validated before the destructive replace below.
    const result = parseBackup(payload.content);
    if (result.errors.length > 0 || !result.settings) {
      return Response.json(
        {
          error: "Backup could not be restored. No data was changed.",
          details: result.errors.slice(0, 30),
        },
        { status: 400 },
      );
    }

    replaceJournal({ settings: result.settings, trades: result.trades });
    return Response.json({
      data: loadJournal(),
      imported: result.trades.length,
      mode: "replace",
    });
  } catch (error) {
    console.error("Import failed", error);
    return Response.json(
      { error: "Import failed. Check the file and local database." },
      { status: 500 },
    );
  }
}
