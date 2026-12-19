"use client";

import { useEffect, type ReactNode } from "react";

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
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const titleId = labelledBy ?? "bottom-sheet-title";

  return (
    <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button className="absolute inset-0 bg-forest-950/50" type="button" aria-label="Close" onClick={onClose} />
      <div
        className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-3xl bg-paper shadow-[0_-20px_50px_-28px_rgba(7,21,16,0.8)]"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          overscrollBehavior: "contain",
          touchAction: "pan-y",
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-forest-900/15" aria-hidden />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 pb-3">
          <h2 id={titleId} className="font-serif text-2xl text-forest-950">
            {title}
          </h2>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-cream text-sm font-semibold text-forest-900"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
        {footer ? <div className="border-t border-forest-900/10 px-4 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}
