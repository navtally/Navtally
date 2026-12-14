import { guardApiRequest, readJsonBody } from "@/lib/api-security";
import { createTrade } from "@/lib/db";
import { loadJournal } from "@/lib/journal";
import { validateTradeInput } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const blocked = guardApiRequest(request, { mutation: false });
  if (blocked) return blocked;
  return Response.json({ data: loadJournal() });
}

export async function POST(request: Request) {
  const blocked = guardApiRequest(request, { mutation: true, json: true });
  if (blocked) return blocked;

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const result = validateTradeInput(body.value);
  if (!result.value) {
    return Response.json(
      {
        error: "Please fix the highlighted trade fields.",
        fieldErrors: result.errors,
      },
      { status: 400 },
    );
  }

  try {
    const trade = createTrade(result.value);
    return Response.json(
      { data: loadJournal(), tradeId: trade.id },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create trade", error);
    return Response.json(
      { error: "Could not save the trade. Check the local database." },
      { status: 500 },
    );
  }
}
