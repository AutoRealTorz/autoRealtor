const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => {
    if (element.hasAttribute("disabled") || element.getAttribute("aria-hidden") === "true") return false;
    if (element.tabIndex < 0) return false;
    return element.getClientRects().length > 0;
  });
}

export function trapTabKey(event: KeyboardEvent, container: HTMLElement) {
  if (event.key !== "Tab") return;
  const nodes = getFocusableElements(container);
  if (nodes.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
    return;
  }
  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function channel(value: number) {
  const scaled = value / 255;
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string) {
  const value = hex.replace("#", "");
  const r = channel(Number.parseInt(value.slice(0, 2), 16));
  const g = channel(Number.parseInt(value.slice(2, 4), 16));
  const b = channel(Number.parseInt(value.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const [hi, lo] = first > second ? [first, second] : [second, first];
  return (hi + 0.05) / (lo + 0.05);
}

export const BRAND_CONTRAST_PAIRS = [
  { name: "gold-700 on cream", foreground: "#7A5A24", background: "#F7F4EE", minimum: 4.5 },
  { name: "gold-700 on white", foreground: "#7A5A24", background: "#FFFFFF", minimum: 4.5 },
  { name: "muted on cream", foreground: "#4F5F57", background: "#F7F4EE", minimum: 4.5 },
  { name: "gold-400 on forest-950", foreground: "#EFC794", background: "#152C22", minimum: 4.5 },
  { name: "cream on forest-950", foreground: "#F7F4EE", background: "#152C22", minimum: 4.5 },
  { name: "forest-950 on gold-400", foreground: "#152C22", background: "#EFC794", minimum: 4.5 },
  { name: "focus forest on cream", foreground: "#152C22", background: "#F7F4EE", minimum: 3 },
  { name: "focus cream on forest-950", foreground: "#F7F4EE", background: "#152C22", minimum: 3 },
  { name: "placeholder muted on white", foreground: "#4F5F57", background: "#FFFFFF", minimum: 4.5 },
] as const;
