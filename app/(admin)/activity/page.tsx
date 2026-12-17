"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity as ActivityIcon, RefreshCw, Search, X } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { ACTION_LABELS as LABELS, actionLabel } from "../../../lib/format";
import { Pagination, SkeletonRows, useDebounced } from "../../../components/ListKit";

const tone = (a: string) =>
  /FAILED|DELETED|BLOCKED|LOCKED/.test(a) ? "bad" : /SENT|ISSUED|CREATED|UPLOADED|VERIFIED|UNBLOCKED/.test(a) ? "ok" : "neutral";

const LIMIT = 10;

export default function Activity() {
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const q = useDebounced(query.trim(), 350);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const r = await adminApi.activity({ page, limit: LIMIT, search: q, action, from, to });
      if (id === reqId.current) setData(r);
    } catch (e: any) {
      if (id === reqId.current) setError(e?.message || "Unable to load activity. Please try again.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [page, q, action, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPage(1);
  }, [q, action, from, to]);

  const logs: any[] = data?.logs || [];
  const pg = data?.pagination;
  const filtered = !!(query || action || from || to);

  return (
    <div className="page">
      <div className="head">
        <div>
          <h1 className="title">Activity</h1>
          <p className="sub">Latest recorded admin and system actions.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={load} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin" : ""} />
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          <div>
            <strong>Unable to load activity</strong>
            <div>{error}</div>
          </div>
          <button type="button" className="btn" onClick={load}>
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
            placeholder="Search in descriptions (name, phone, e-mail)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search activity"
          />
          {query && (
            <button type="button" className="searchClear" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="filterPanel">
        <div className="fgroup">
          <label className="flabel" htmlFor="act-type">
            Type
          </label>
          <select id="act-type" className="select" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Filter by action">
            <option value="">All actions</option>
            {Object.entries(LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="fgroup">
          <label className="flabel" htmlFor="act-from">
            From
          </label>
          <input id="act-from" className="input" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <label className="flabel" htmlFor="act-to">
            to
          </label>
          <input id="act-to" className="input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
        {filtered && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setQuery("");
              setAction("");
              setFrom("");
              setTo("");
            }}
          >
            <X size={14} />
            <span>Clear all</span>
          </button>
        )}
      </div>

      <section className="card listCard" aria-busy={loading}>
        {loading && data && <div className="progressBar" aria-hidden="true" />}
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Description</th>
                <th>Admin</th>
                <th>User</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody className={loading && data ? "dim" : ""}>
              {!data && loading && <SkeletonRows cols={5} />}
              {logs.map((item) => (
                <tr key={item._id}>
                  <td>
                    <span className={`badge ${tone(item.action)}`}>{actionLabel(item.action)}</span>
                  </td>
                  <td>{item.description || "-"}</td>
                  <td>{item.performedBy?.name || item.performedBy?.email || "-"}</td>
                  <td>{item.targetUser?.name || item.targetUser?.email || item.targetUser?.phone || "-"}</td>
                  <td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : "-"}</td>
                </tr>
              ))}
              {data && !logs.length && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty">
                      <ActivityIcon size={25} />
                      <strong>No activity found</strong>
                      <span>{filtered ? "Nothing matches these filters." : "No admin actions have been recorded yet."}</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={pg?.page ?? page} pages={pg?.pages ?? 1} total={pg?.total ?? 0} limit={LIMIT} loading={loading} noun="actions" onPage={setPage} />
      </section>
    </div>
  );
}
