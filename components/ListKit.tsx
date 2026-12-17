"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Returns `value` after it has stopped changing for `ms` milliseconds. */
export function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Compact page list: 1 … 4 5 [6] 7 8 … 20 */
function pageList(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "gap")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) out.push("gap");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pages - 1) out.push("gap");
  out.push(pages);
  return out;
}

export function Pagination({
  page,
  pages,
  total,
  limit,
  loading,
  noun = "records",
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  limit: number;
  loading?: boolean;
  noun?: string;
  onPage: (p: number) => void;
}) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="pagination">
      <div className="paginationInfo">
        {total === 0 ? (
          <>No {noun}</>
        ) : (
          <>
            Showing <strong>{from}</strong>-<strong>{to}</strong> of{" "}
            <strong>{total.toLocaleString()}</strong> {noun}
          </>
        )}
      </div>

      {pages > 1 && (
        <nav className="paginationActions" aria-label="Pagination">
          <button
            type="button"
            className="pageBtn"
            disabled={page <= 1 || loading}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="pageNums">
            {pageList(page, pages).map((p, i) =>
              p === "gap" ? (
                <span key={"g" + i} className="pageGap" aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  className={`pageNo ${p === page ? "on" : ""}`}
                  aria-current={p === page ? "page" : undefined}
                  aria-label={`Page ${p}`}
                  disabled={loading}
                  onClick={() => p !== page && onPage(p)}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="pageBtn"
            disabled={page >= pages || loading}
            onClick={() => onPage(page + 1)}
          >
            <span>Next</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}

export function SkeletonRows({ cols, rows = 10 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className="skelRow" aria-hidden="true">
          {Array.from({ length: cols }, (_, c) => (
            <td key={c}>
              <span className="skel" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
