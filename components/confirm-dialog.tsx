"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

import { Modal } from "@/components/modal";
import { useApp } from "@/lib/app-context";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  busy?: boolean;
  children?: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy = false,
  children,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const { t } = useApp();
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={title}
      description={description}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
          >
            {t("Cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-dangerSolid px-4 text-[11px] font-semibold text-onDanger transition hover:bg-dangerSolidHover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            {busy ? t("Deleting…") : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="rounded-xl border border-lossStrong/15 bg-lossStrong/[0.045] p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
          <div className="min-w-0 text-[11px] leading-5 text-dangerTextStrong/80">
            {children ?? (
              <p>
                {t(
                  "This removes the trade from the journal and recalculates all metrics. It cannot be undone.",
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
