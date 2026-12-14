import { buildDashboardData } from "@/lib/analytics";
import { getSettings, listTrades } from "@/lib/db";
import { localTimeZone, todayIso } from "@/lib/format";
import type { DashboardData } from "@/lib/types";

export function loadJournal(
  today = todayIso(),
  timeZone = localTimeZone(),
): DashboardData {
  return buildDashboardData(getSettings(), listTrades(), today, timeZone);
}
