"use client";

import { AlertTriangle, CheckCircle2, X } from "lucide-react";

import { useApp } from "@/lib/app-context";

export interface ToastState {
  id: number;
  kind: "success" | "error";
  message: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  const { t } = useApp();
  if (!toast) return null;
  const isSuccess = toast.kind === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-[90] flex w-[min(380px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border p-4 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl ${
        isSuccess
          ? "border-profitStrong/20 bg-toastSuccess/95"
          : "border-lossStrong/25 bg-toastError/95"
      }`}
    >
      <div
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
          isSuccess
            ? "bg-profitStrong/10 text-profit"
            : "bg-lossStrong/10 text-loss"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="h-4 w-4" strokeWidth={1.9} />
        ) : (
          <AlertTriangle className="h-4 w-4" strokeWidth={1.9} />
        )}
      </div>
      <p className="flex-1 pt-0.5 text-[11px] leading-5 text-slate-200">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("Dismiss notification")}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
