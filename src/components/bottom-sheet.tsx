"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { useDialogFocus } from "@/lib/use-dialog";

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  footer,
  labelledBy,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  labelledBy?: string;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => onClose(), [onClose]);
  useDialogFocus({ open, containerRef: sheetRef, onClose: close });

  if (!open) return null;

  const titleId = labelledBy ?? "bottom-sheet-title";

  return (
    <div
      ref={sheetRef}
      className="fixed inset-0 z-[80] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <button className="absolute inset-0 bg-forest-950/60" type="button" aria-label="Close" onClick={close} />
      <div
        className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-3xl bg-paper shadow-[0_-20px_50px_-28px_rgba(21,44,34,0.8)]"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          overscrollBehavior: "contain",
          touchAction: "pan-y",
        }}
      >
        <div className="flex items-center justify-center px-4 pb-1 pt-3">
          <div className="h-1.5 w-12 rounded-full bg-forest-900/15" aria-hidden />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 pb-3">
          <h2 id={titleId} className="font-serif text-2xl text-forest-950">
            {title}
          </h2>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-cream text-sm font-semibold text-forest-900"
            onClick={close}
            data-dialog-initial-focus
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
        {footer ? <div className="border-t border-forest-900/10 bg-paper px-4 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}
