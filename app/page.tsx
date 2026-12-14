import { connection } from "next/server";

import { Dashboard } from "@/components/dashboard";
import { AppProvider } from "@/lib/app-context";
import { loadJournal } from "@/lib/journal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await connection();
  const data = loadJournal();

  return (
    <AppProvider initialSettings={data.settings}>
      <Dashboard initialData={data} />
    </AppProvider>
  );
}
