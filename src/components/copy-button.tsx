"use client";

import { useState } from "react";
import { btnGhost } from "@/components/ui";

export function CopyButton({ text, label = "Copy details" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className={`${btnGhost} w-full sm:w-auto`}
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
