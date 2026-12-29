"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Upload,
} from "lucide-react";

import { Modal } from "@/components/modal";
import { useApp } from "@/lib/app-context";
import { apiRequest, ApiError } from "@/lib/client";
import { translateDetail, translateServerMessage } from "@/lib/i18n";
import {
  isWithinByteLimit,
  MAX_IMPORT_BYTES,
} from "@/lib/import-limits";
import { duplicateIndexes, parseTradesCsv } from "@/lib/csv";
import type { DashboardData, TradeView } from "@/lib/types";

interface DataModalProps {
  open: boolean;
  totalTrades: number;
  trades: TradeView[];
  onClose: () => void;
  onImported: (data: DashboardData, message: string) => void;
}

interface PendingFile {
  kind: "csv" | "json";
  name: string;
  size: number;
  content: string | File;
}

const MAX_BYTES = MAX_IMPORT_BYTES;

function formatBytes(
  bytes: number,
  formatNumber: (value: number, decimals?: number) => string,
): string {
  // Byte math and units are unchanged; only the numeral is rendered through the
  // language-bound formatter so Persian mode shows Persian digits.
  if (bytes < 1_024) return `${formatNumber(bytes)} B`;
  if (bytes < 1_048_576) return `${formatNumber(bytes / 1_024, 1)} KB`;
  return `${formatNumber(bytes / 1_048_576, 1)} MB`;
}

export function DataModal({
  open,
  totalTrades,
  trades,
  onClose,
  onImported,
}: DataModalProps) {
  const { t, format, language } = useApp();
  const [pending, setPending] = useState<PendingFile | null>(null);
  const [csvMode, setCsvMode] = useState<"append" | "replace">("append");
  const [choice, setChoice] = useState<"skip" | "retain" | null>(null);
  const [refreshed, setRefreshed] = useState<number[] | null>(null);
  const rows = useMemo(() => {
    if (typeof pending?.content !== "string") return [];
    const result = parseTradesCsv(pending.content);
    return result.errors.length ? [] : result.trades;
  }, [pending]);
  const matches = useMemo(() => {
    if (refreshed !== null) return refreshed;
    if (!rows.length) return [];
    return duplicateIndexes(rows, csvMode === "append" ? trades : []);
  }, [rows, csvMode, trades, refreshed]);
  const needsReview = matches.length > 0 || refreshed !== null;
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setPending(null);
    setChoice(null);
    setRefreshed(null);
    setCsvMode("append");
    setImporting(false);
    setError(null);
    setDetails([]);
    if (csvInputRef.current) csvInputRef.current.value = "";
    if (jsonInputRef.current) jsonInputRef.current.value = "";
  };

  const handleClose = () => {
    if (importing) return;
    resetState();
    onClose();
  };

  const readFile = async (
    kind: "csv" | "json",
    file: File | null,
  ): Promise<void> => {
    setError(null);
    setDetails([]);
    setPending(null);
    setChoice(null);
    setRefreshed(null);
    if (!file) return;
    if (file.size === 0) {
      setError(t("The selected file is empty."));
      return;
    }
    if (kind === "json") {
      setPending({ kind, name: file.name, size: file.size, content: file });
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t("The selected file is larger than 8 MB."));
      return;
    }

    try {
      const content = await file.text();
      if (content.trim() === "") {
        setError(t("The selected file is empty."));
        return;
      }
      // Re-measure the decoded text in bytes: the server applies the same
      // byte-based limit, so multi-byte text cannot pass one boundary and fail
      // the other.
      if (!isWithinByteLimit(content, MAX_BYTES)) {
        setError(t("The selected file is larger than 8 MB."));
        return;
      }
      setPending({ kind, name: file.name, size: file.size, content });
    } catch {
      setError(t("The selected file could not be read."));
    }
  };

  const runImport = async () => {
    if (!pending || importing || (needsReview && !choice)) return;
    setImporting(true);
    setError(null);
    setDetails([]);

    try {
      const response = await apiRequest<{
        data: DashboardData;
        imported: number;
        mode: string;
      }>("/api/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(pending.kind === "json" ? { "X-Navtally-Backup": "1" } : {}),
        },
        body: pending.content instanceof File ? pending.content : JSON.stringify({
          duplicates: choice,
          preview: matches,
          reviewRequired: needsReview,
          kind: pending.kind,
          content: pending.content,
          mode: pending.kind === "csv" ? csvMode : "replace",
        }),
      });

      onImported(
        response.data,
        t(
          pending.kind === "json"
            ? response.imported === 1
              ? "Backup restored. {{count}} trade recovered."
              : "Backup restored. {{count}} trades recovered."
            : response.imported === 1
              ? "Imported {{count}} trade."
              : "Imported {{count}} trades.",
          { count: format.formatNumber(response.imported) },
        ),
      );
      resetState();
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.status === 409 && pending.kind === "csv") {
          setChoice(null);
          if (caught.preview?.every((index) => index < rows.length)) {
            setRefreshed(caught.preview);
          }
        }
        setError(translateServerMessage(caught.message, language));
        setDetails(
          (caught.details ?? []).map((detail) =>
            translateDetail(detail, language),
          ),
        );
      } else {
        setError(t("Import failed."));
      }
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title={t("Journal data & backups")}
      description={t(
        "Import or export trades, or restore a journal backup. Files are processed on this device.",
      )}
    >
      <div className="space-y-5">
        <section>
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-profit" strokeWidth={1.8} />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-300">
              {t("Export")}
            </h3>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <a
              href="/api/export?format=csv"
              download
              className="group rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-profitStrong/20 hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-profitStrong/15 bg-profitStrong/[0.06] text-profit">
                  <FileSpreadsheet className="h-4 w-4" strokeWidth={1.8} />
                </div>
                <Download className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-profit" />
              </div>
              <p className="mt-3 text-[11px] font-semibold text-slate-200">
                {t("Trades CSV")}
              </p>
              <p className="mt-1 text-[10px] leading-5 text-slate-500">
                {t(
                  totalTrades === 1
                    ? "{{count}} trade · open in a spreadsheet or re-import into Navtally"
                    : "{{count}} trades · open in a spreadsheet or re-import into Navtally",
                  { count: format.formatNumber(totalTrades) },
                )}
              </p>
            </a>

            <a
              href="/api/export?format=json"
              download
              className="group rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-accentStrong/20 hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-accentStrong/15 bg-accentStrong/[0.06] text-accent">
                  <FileJson className="h-4 w-4" strokeWidth={1.8} />
                </div>
                <Download className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-accent" />
              </div>
              <p className="mt-3 text-[11px] font-semibold text-slate-200">
                {t("Full JSON backup")}
              </p>
              <p className="mt-1 text-[10px] leading-5 text-slate-500">
                {t("Trades plus account settings for a complete restore")}
              </p>
            </a>
          </div>
        </section>

        <section className="border-t border-white/[0.055] pt-5">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-info" strokeWidth={1.8} />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-300">
              {t("Import trades from CSV")}
            </h3>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-slate-500">
            {t(
              "Use a CSV exported from Navtally, or include these required columns: symbol, side, entry_date, entry_price, margin, leverage, strategy. Navtally checks every row before saving.",
            )}
          </p>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex w-fit rounded-xl border border-white/[0.07] bg-field p-1">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => {
                    if (csvMode === "append") return;
                    setChoice(null);
                    setRefreshed(null);
                    setCsvMode("append");
                  }}
                  aria-pressed={csvMode === "append"}
                  className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                    csvMode === "append"
                      ? "bg-selection text-white"
                      : "text-slate-500 hover:text-slate-200"
                  }`}
                >
                  {t("Append trades")}
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => {
                    if (csvMode === "replace") return;
                    setChoice(null);
                    setRefreshed(null);
                    setCsvMode("replace");
                  }}
                  aria-pressed={csvMode === "replace"}
                  className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                    csvMode === "replace"
                      ? "bg-selection text-white"
                      : "text-slate-500 hover:text-slate-200"
                  }`}
                >
                  {t("Replace all trades")}
                </button>
              </div>
              <p
                className={`mt-1.5 text-[10px] leading-5 ${
                  csvMode === "replace" ? "text-warning" : "text-slate-500"
                }`}
              >
                {csvMode === "replace"
                  ? t(
                      "This replaces every trade in your journal with the trades in this CSV. This can't be undone.",
                    )
                  : t(
                      "This adds trades from the CSV to your journal. Importing the same trades again creates duplicates.",
                    )}
              </p>
            </div>

            <input
              disabled={importing}
              ref={csvInputRef}
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                void readFile("csv", event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
            <label
              htmlFor="csv-file"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 text-[10px] font-medium text-slate-300 transition hover:border-white/[0.14] hover:bg-white/[0.055] hover:text-white focus-within:ring-2 focus-within:ring-focusHalo"
            >
              <Upload className="h-3.5 w-3.5" />
              {t("Choose CSV")}
            </label>
          </div>
        </section>

        <section className="border-t border-white/[0.055] pt-5">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-warning" strokeWidth={1.8} />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-300">
              {t("Restore JSON backup")}
            </h3>
          </div>
          <div className="mt-3 rounded-xl border border-warningStrong/15 bg-warningStrong/[0.045] px-4 py-3">
            <p className="text-[10px] leading-5 text-warningText/80">
              {t(
                "Restoring replaces your current trades and account settings with those in the backup. To keep a copy of your current journal, download a backup first.",
              )}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-end">
            <input
              disabled={importing}
              ref={jsonInputRef}
              id="json-file"
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(event) => {
                void readFile("json", event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
            <label
              htmlFor="json-file"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 text-[10px] font-medium text-slate-300 transition hover:border-white/[0.14] hover:bg-white/[0.055] hover:text-white focus-within:ring-2 focus-within:ring-focusHalo"
            >
              <FileJson className="h-3.5 w-3.5" />
              {t("Choose backup")}
            </label>
          </div>
        </section>

        {pending ? (
          <section
            className={`rounded-2xl border p-4 ${
              pending.kind === "json"
                ? "border-lossStrong/20 bg-lossStrong/[0.045]"
                : "border-infoStrong/20 bg-infoStrong/[0.04]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  pending.kind === "json"
                    ? "bg-lossStrong/10 text-loss"
                    : "bg-infoStrong/10 text-info"
                }`}
              >
                {pending.kind === "json" ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-slate-200">
                  {pending.name}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {formatBytes(pending.size, format.formatNumber)} ·{" "}
                  {pending.kind === "json"
                    ? t("Full restore replaces existing data")
                    : t("Import mode: {{mode}}", {
                        mode:
                          csvMode === "append"
                            ? t("Add to existing trades")
                            : t("Replace all trades"),
                      })}
                </p>
              </div>
            </div>

            {needsReview && (
              <fieldset className="mt-3 text-xs">
                <legend>{t("Exact duplicate trades")} · {format.formatNumber(matches.length)}</legend>
                <div className="my-2 max-h-28 overflow-auto">
                  {matches.slice(0, 100).map((index) => (
                    <p key={index} dir="ltr">
                      #{format.formatNumber(index + 1)} · {rows[index].symbol} ·{" "}
                      {rows[index].entryDate} {rows[index].entryTime} ·{" "}
                      {t(rows[index].side)} · {rows[index].entryPrice}
                    </p>
                  ))}
                  {matches.length > 100 && <p>{t("Showing the first 100 matches.")}</p>}
                </div>
                {matches.length === 0 && <p>{t("No duplicates remain. Confirm to keep all rows.")}</p>}
                {(["skip", "retain"] as const).map((option) => (
                  option === "skip" && matches.length === 0 ? null :
                  <label key={option} className="me-4 inline-flex items-center gap-1">
                    <input type="radio" name="duplicates" disabled={importing}
                      checked={choice === option} onChange={() => setChoice(option)} />
                    {t(option === "skip" ? "Skip duplicates" : "Keep all rows")}
                  </label>
                ))}
              </fieldset>
            )}
            {pending.kind === "json" ? (
              <p className="mt-3 text-[10px] leading-5 text-dangerText/80">
                {t(
                  "This replaces all current trades and account settings with the contents of the backup. This can't be undone.",
                )}
              </p>
            ) : null}

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                disabled={importing}
                className="h-9 rounded-xl border border-white/[0.08] px-3 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={() => void runImport()}
                disabled={importing || (needsReview && !choice)}
                className={`inline-flex h-9 items-center justify-center gap-2 rounded-xl px-3 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  pending.kind === "json"
                    ? "bg-dangerSolidSoft text-onDangerSoft hover:bg-dangerSoftHover"
                    : "bg-infoSolid text-onInfo hover:bg-infoSolidHover"
                }`}
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Database className="h-3.5 w-3.5" />
                )}
                {importing
                  ? t("Working…")
                  : pending.kind === "json"
                    ? t("Restore backup")
                    : t("Import CSV")}
              </button>
            </div>
          </section>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-lossStrong/20 bg-lossStrong/[0.055] px-4 py-3"
          >
            <p className="text-[11px] font-medium text-dangerText">{error}</p>
            {details.length > 0 ? (
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[10px] leading-5 text-dangerText/75">
                {details.map((detail, index) => (
                  <li key={`${index}-${detail}`} className="font-mono">
                    {detail}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <p className="text-[10px] leading-5 text-slate-500">
          {t(
            "Navtally checks the file before saving. If it finds an error, your journal stays as it is.",
          )}
        </p>
      </div>
    </Modal>
  );
}
