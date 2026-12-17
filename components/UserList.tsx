"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { adminApi } from "../lib/api";
import { Pagination, SkeletonRows, useDebounced } from "./ListKit";

export type FilterKey =
  | "status"
  | "verified"
  | "kyc"
  | "policy"
  | "reward"
  | "date"
  | "sort";

type Filters = Record<string, string>;

const LIMIT = 10; // records per page everywhere
const SEARCH_DELAY = 350; // ms after the last key press

const FILTER_DEFS: Record<
  Exclude<FilterKey, "date">,
  { label: string; aria: string; options: [string, string][] }
> = {
  status: {
    label: "Status",
    aria: "Filter users by status",
    options: [
      ["", "All statuses"],
      ["active", "Active"],
      ["inactive", "Inactive"],
      ["blocked", "Blocked"],
    ],
  },
  verified: {
    label: "Verification",
    aria: "Filter by verification",
    options: [
      ["", "Any verification"],
      ["true", "Verified"],
      ["false", "Not verified"],
    ],
  },
  kyc: {
    label: "Documents",
    aria: "Filter by documents",
    options: [
      ["", "All documents"],
      ["complete", "KYC complete"],
      ["incomplete", "KYC incomplete"],
    ],
  },
  policy: {
    label: "Policy",
    aria: "Filter by policy",
    options: [
      ["", "Any policy state"],
      ["with", "Has policy"],
      ["without", "No policy yet"],
    ],
  },
  reward: {
    label: "Rewards",
    aria: "Filter by rewards",
    options: [
      ["", "Any reward state"],
      ["pending", "Card waiting to be scratched"],
      ["scratched", "All cards scratched"],
      ["none", "No card issued"],
    ],
  },
  sort: {
    label: "Sort",
    aria: "Sort order",
    options: [
      ["", "Newest first"],
      ["oldest", "Oldest first"],
      ["name", "Name A-Z"],
    ],
  },
};

export default function UserList({
  title,
  subtitle,
  noun,
  searchAria,
  searchPlaceholder = "Search name, email or phone...",
  columns,
  renderRow,
  filters = ["status"],
  actions,
  emptyText = "No records found.",
  compactHeader = false,
}: {
  title: string;
  subtitle?: string;
  noun: string;
  searchAria: string;
  searchPlaceholder?: string;
  columns: string[];
  renderRow: (user: any) => ReactNode;
  filters?: FilterKey[];
  actions?: ReactNode;
  emptyText?: string;
  compactHeader?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const debounced = useDebounced(query.trim(), SEARCH_DELAY);
  const reqId = useRef(0);

  const load = useCallback(
    async (p: number, q: string, f: Filters) => {
      const id = ++reqId.current;
      setLoading(true);
      setError("");
      try {
        const res = await adminApi.users({ page: p, limit: LIMIT, search: q, ...f });
        if (id !== reqId.current) return; // an older, slower answer must never overwrite a newer one
        setData(res);
        // if the page disappeared (e.g. filter changed), go to the last valid one
        const pages = res?.pagination?.pages ?? 1;
        if (p > pages && pages >= 1) setPage(pages);
      } catch (e: any) {
        if (id !== reqId.current) return;
        setError(e?.message || `Unable to load ${noun}. Please try again.`);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [noun]
  );

  // Search text changed (after the short pause) → back to page 1
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
  }, [debounced]);

  const filterSig = JSON.stringify(applied);
  useEffect(() => {
    load(page, debounced, applied);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debounced, filterSig, load]);

  const setFilter = (key: string, value: string) => {
    setApplied((cur) => {
      const next = { ...cur };
      if (value) next[key] = value;
      else delete next[key];
      return next;
    });
    setPage(1);
  };

  const activeCount = Object.keys(applied).length;
  const clearAll = () => {
    setApplied({});
    setQuery("");
    setPage(1);
  };

  const pg = data?.pagination;
  const total = pg?.total ?? 0;
  const pages = pg?.pages ?? 1;
  const current = pg?.page ?? page;
  const rows: any[] = data?.users || [];
  const refresh = () => load(page, debounced, applied);

  return (
    <div className={compactHeader ? "embedded" : "page"}>
      {!compactHeader && (
        <div className="head">
          <div>
            <h1 className="title">{title}</h1>
            {subtitle && <p className="sub">{subtitle}</p>}
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={refresh} disabled={loading}>
              <RefreshCw size={15} className={loading ? "spin" : ""} />
              <span>{loading ? "Loading..." : "Refresh"}</span>
            </button>
            {actions}
          </div>
        </div>
      )}

      {error && (
        <div className="error" role="alert">
          <div>
            <strong>Unable to load {noun}</strong>
            <div>{error}</div>
          </div>
          <button type="button" className="btn" onClick={refresh}>
            Try Again
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="searchWrap">
          <Search size={17} className="searchIcon" aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(1);
                load(1, query.trim(), applied);
              }
            }}
            aria-label={searchAria}
          />
          {query && (
            <button
              type="button"
              className="searchClear"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {filters.length > 0 && (
          <button
            type="button"
            className={`btn filterToggle ${showFilters || activeCount ? "on" : ""}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={15} />
            <span>Filters</span>
            {activeCount > 0 && <b className="filterCount">{activeCount}</b>}
          </button>
        )}

        <button
          type="button"
          className="btn primary"
          onClick={() => {
            setPage(1);
            load(1, query.trim(), applied);
          }}
          disabled={loading}
        >
          <Search size={15} />
          <span>Search</span>
        </button>
      </div>

      {filters.length > 0 && (showFilters || activeCount > 0) && (
        <div className="filterPanel">
          {filters.map((key) =>
            key === "date" ? (
              <div className="fgroup" key="date">
                <label className="flabel" htmlFor={`f-from-${title}`}>
                  Joined from
                </label>
                <input
                  id={`f-from-${title}`}
                  className="input"
                  type="date"
                  value={applied.from || ""}
                  max={applied.to || undefined}
                  onChange={(e) => setFilter("from", e.target.value)}
                />
                <label className="flabel" htmlFor={`f-to-${title}`}>
                  to
                </label>
                <input
                  id={`f-to-${title}`}
                  className="input"
                  type="date"
                  value={applied.to || ""}
                  min={applied.from || undefined}
                  onChange={(e) => setFilter("to", e.target.value)}
                />
              </div>
            ) : (
              <div className="fgroup" key={key}>
                <label className="flabel" htmlFor={`f-${key}-${title}`}>
                  {FILTER_DEFS[key].label}
                </label>
                <select
                  id={`f-${key}-${title}`}
                  className="select"
                  aria-label={FILTER_DEFS[key].aria}
                  value={applied[key === "sort" ? "sort" : key] || ""}
                  onChange={(e) => setFilter(key, e.target.value)}
                >
                  {FILTER_DEFS[key].options.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            )
          )}
          {(activeCount > 0 || query) && (
            <button type="button" className="btn ghost" onClick={clearAll}>
              <X size={14} />
              <span>Clear all</span>
            </button>
          )}
        </div>
      )}

      <section className="card listCard" aria-busy={loading}>
        {loading && data && <div className="progressBar" aria-hidden="true" />}
        <div className="table">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className={loading && data ? "dim" : ""}>
              {!data && loading && <SkeletonRows cols={columns.length} />}
              {rows.map((u) => renderRow(u))}
              {data && !rows.length && (
                <tr>
                  <td colSpan={columns.length}>
                    <div className="empty">
                      {query.trim() || activeCount
                        ? `No ${noun} match your search or filters.`
                        : emptyText}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={current}
          pages={pages}
          total={total}
          limit={LIMIT}
          loading={loading}
          noun={noun}
          onPage={setPage}
        />
      </section>
    </div>
  );
}
