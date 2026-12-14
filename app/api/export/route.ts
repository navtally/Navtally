import { guardApiRequest } from "@/lib/api-security";
import { buildBackup, tradesToCsv } from "@/lib/csv";
import { getSettings, listTrades } from "@/lib/db";
import { buildTradeView } from "@/lib/analytics";
import { todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const blocked = guardApiRequest(request, { mutation: false });
  if (blocked) return blocked;

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "json" ? "json" : "csv";
  const settings = getSettings();
  const records = listTrades();
  const date = todayIso();

  if (format === "json") {
    const backup = buildBackup(settings, records);
    return new Response(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="navtally-backup-${date}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const views = records.map(buildTradeView);
  return new Response(tradesToCsv(views), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="navtally-trades-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
