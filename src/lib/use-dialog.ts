"use client";

import { useEffect, useRef, type RefObject } from "react";
import { getFocusableElements, trapTabKey } from "@/lib/a11y";

export function useDialogFocus({
  open,
  containerRef,
  onClose,
  restoreFocus = true,
}: {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  restoreFocus?: boolean;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFirst = () => {
      const node = containerRef.current;
      if (!node) return;
      const preferred = node.querySelector<HTMLElement>("[data-dialog-initial-focus]");
      const first = preferred ?? getFocusableElements(node)[0] ?? node;
      first.focus();
    };
    const frame = window.requestAnimationFrame(focusFirst);

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      const node = containerRef.current;
      if (node) trapTabKey(event, node);
    }

    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      if (restoreFocus) previousFocus.current?.focus();
    };
  }, [open, containerRef, onClose, restoreFocus]);

  return previousFocus;
}
