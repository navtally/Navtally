"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { useDialogA11y } from "@/lib/dialog-a11y";
import { useApp } from "@/lib/app-context";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg" | "xl";
}

const SIZE_CLASSES = {
  md: "max-w-[560px]",
  lg: "max-w-[760px]",
  xl: "max-w-[940px]",
} as const;

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "lg",
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const { t } = useApp();
  // Focus containment, Escape handling, scroll locking and focus restoration
  // all live in the shared dialog hook so stacked dialogs behave predictably.
  const panelRef = useDialogA11y<HTMLDivElement>({ active: open, onClose });

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-5">
      <button
        type="button"
        aria-label={t("Close dialog")}
        onClick={onClose}
        tabIndex={-1}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/[0.09] bg-surface shadow-[0_40px_140px_-30px_rgba(0,0,0,0.95)] outline-none sm:rounded-3xl ${SIZE_CLASSES[size]}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-profitStrong/30 to-transparent"
        />
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold tracking-[-0.02em] text-white"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1 text-[11px] leading-5 text-slate-400"
              >
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close dialog")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          data-dialog-body
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
        >
          {children}
        </div>

        {footer ? (
          <div className="shrink-0 border-t border-white/[0.06] bg-white/[0.018] px-5 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
