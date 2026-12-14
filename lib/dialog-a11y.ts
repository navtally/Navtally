"use client";

import { useEffect, useRef } from "react";

/**
 * Shared dialog behaviour for the modal shells (Modal, mobile drawer).
 *
 * NS-A12 / NS-A13: the dialogs previously moved focus once but let Tab escape
 * into the page behind the overlay, re-ran their effect on every render because
 * `onClose` changes identity, and closed every stacked dialog at once on Escape.
 *
 * This hook keeps one source of truth for:
 *  · trapping Tab / Shift+Tab inside the dialog panel,
 *  · handling Escape only on the top-most open dialog (nested confirmations),
 *  · a reference-counted body scroll lock so closing the inner dialog does not
 *    unlock scrolling while the outer one is still open,
 *  · restoring focus to the trigger (or a logical fallback) on close.
 */

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

let scrollLocks = 0;
let previousBodyOverflow = "";
const openDialogs: object[] = [];

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      element.getClientRects().length > 0 &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

export function useDialogA11y<T extends HTMLElement>({
  active,
  onClose,
  initialFocus = "autofocus",
}: {
  active: boolean;
  onClose: () => void;
  /** `autofocus` prefers a `[data-autofocus]` element, then the first control. */
  initialFocus?: "container" | "first" | "autofocus";
}) {
  const containerRef = useRef<T | null>(null);
  const onCloseRef = useRef(onClose);

  // Keep the Escape handler's callback current without touching the ref during
  // render; the effect runs before any user keydown can reach the listener.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const dialogKey = {};
    openDialogs.push(dialogKey);
    const isTopMost = () => openDialogs[openDialogs.length - 1] === dialogKey;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (scrollLocks === 0) {
      previousBodyOverflow = document.body.style.overflow;
    }
    scrollLocks += 1;
    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      const controls = focusableElements(container);
      const body = container.querySelector<HTMLElement>("[data-dialog-body]");
      const preferred =
        initialFocus === "autofocus"
          ? (container.querySelector<HTMLElement>("[data-autofocus]") ??
            (body ? focusableElements(body)[0] : null))
          : null;
      const target =
        (initialFocus === "container" ? container : preferred) ??
        controls[0] ??
        container;
      target.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopMost()) return;

      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const controls = focusableElements(container);
      if (controls.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = controls[0];
      const last = controls[controls.length - 1];
      const current = document.activeElement;

      if (event.shiftKey) {
        if (current === first || !container.contains(current)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (current === last || !container.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.cancelAnimationFrame(focusFrame);

      const index = openDialogs.indexOf(dialogKey);
      if (index >= 0) openDialogs.splice(index, 1);

      scrollLocks = Math.max(0, scrollLocks - 1);
      if (scrollLocks === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }

      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
        return;
      }

      const fallback =
        document.querySelector<HTMLElement>("[data-dialog-fallback]") ??
        document.querySelector<HTMLElement>("main");
      fallback?.focus?.({ preventScroll: true });
    };
  }, [active, initialFocus]);

  return containerRef;
}
