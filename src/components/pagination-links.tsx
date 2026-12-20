import Link from "next/link";
import { pageCount } from "@/lib/pagination";

export function PaginationLinks({
  page,
  pageSize,
  total,
  path,
  extraParams = {},
  pageKey = "page",
}: {
  page: number;
  pageSize: number;
  total: number;
  path: string;
  extraParams?: Record<string, string>;
  pageKey?: string;
}) {
  const pages = pageCount(total, pageSize);
  if (pages <= 1) return null;
  const prev = Math.max(1, page - 1);
  const next = Math.min(pages, page + 1);
  const href = (target: number) => {
    const params = new URLSearchParams(extraParams);
    params.set(pageKey, String(target));
    return `${path}?${params.toString()}`;
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-forest-800">
      {page > 1 ? (
        <Link className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline" href={href(prev)}>
          Previous
        </Link>
      ) : null}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline" href={href(next)}>
          Next
        </Link>
      ) : null}
    </div>
  );
}
