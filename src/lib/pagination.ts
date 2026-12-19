export const LIST_PAGE_SIZE = 25;
export const LIST_HARD_CAP = 100;
export const SEARCH_PAGE_SIZE = 24;
export const SEARCH_PAGE_HARD_CAP = 48;
export const PIN_HARD_CAP = 2000;
export const MESSAGE_PAGE_SIZE = 30;
export const AUDIT_PAGE_SIZE = 50;

export type PageParams = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
};

export function parsePageParams(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
  defaults: { pageSize?: number; hardCap?: number } = {},
): PageParams {
  const pageSizeDefault = defaults.pageSize ?? LIST_PAGE_SIZE;
  const hardCap = defaults.hardCap ?? LIST_HARD_CAP;
  const rawPage = readParam(input, "page");
  const rawSize = readParam(input, "pageSize");
  const page = Math.max(1, Number.parseInt(rawPage || "1", 10) || 1);
  const requested = Number.parseInt(rawSize || String(pageSizeDefault), 10) || pageSizeDefault;
  const pageSize = Math.min(hardCap, Math.max(1, requested));
  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function clampTake(value: number | undefined, fallback: number, hardCap: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(hardCap, Math.max(1, Math.round(value)));
}

function readParam(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
  key: string,
): string {
  if (input instanceof URLSearchParams) return input.get(key) ?? "";
  const value = input[key];
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
