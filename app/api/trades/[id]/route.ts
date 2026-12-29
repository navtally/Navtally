import { guardApiRequest, readJsonBody } from "@/lib/api-security";
import { deleteTrade, getTrade, updateTrade } from "@/lib/db";
import { loadJournal } from "@/lib/journal";
import { validateTradeInput } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  const blocked = guardApiRequest(request, { mutation: true, json: true });
  if (blocked) return blocked;

  const { id } = await context.params;

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const result = validateTradeInput(body.value, undefined, getTrade(id));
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
    const trade = updateTrade(id, result.value);
    if (!trade) {
      return Response.json({ error: "Trade not found." }, { status: 404 });
    }
    return Response.json({ data: loadJournal(), tradeId: trade.id });
  } catch (error) {
    console.error("Failed to update trade", error);
    return Response.json(
      { error: "Could not update the trade. Check the local database." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const blocked = guardApiRequest(request, { mutation: true });
  if (blocked) return blocked;

  const { id } = await context.params;

  try {
    const deleted = deleteTrade(id);
    if (!deleted) {
      return Response.json({ error: "Trade not found." }, { status: 404 });
    }
    return Response.json({ data: loadJournal() });
  } catch (error) {
    console.error("Failed to delete trade", error);
    return Response.json(
      { error: "Could not delete the trade. Check the local database." },
      { status: 500 },
    );
  }
}
