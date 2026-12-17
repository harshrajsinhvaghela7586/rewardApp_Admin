"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, FileText, Gift, ShieldCheck, Users, UserCheck } from "lucide-react";
import { adminApi } from "../../../lib/api";
import UserList from "../../../components/UserList";
import { actionLabel, docsCount } from "../../../lib/format";

type Stats = {
  totalUsers: number;
  activeUsers: number;
  scratchCardsIssued: number;
  totalPolicies: number;
};

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<any[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    adminApi
      .dashboard()
      .then((d: any) => {
        setStats(d.stats);
        setRecent((d.recentActivity || []).slice(0, 5));
      })
      .catch((e: any) => setErr(e?.message || "Unable to load dashboard."));
  }, []);

  const cards = [
    { k: "totalUsers", label: "Total users", icon: Users, tone: "blue" },
    { k: "activeUsers", label: "Active users", icon: UserCheck, tone: "green" },
    { k: "totalPolicies", label: "Policies uploaded", icon: ShieldCheck, tone: "violet" },
    { k: "scratchCardsIssued", label: "Reward cards issued", icon: Gift, tone: "amber" },
  ] as const;

  return (
    <div className="page">
      <div className="head">
        <div>
          <h1 className="title">Dashboard</h1>
          <p className="sub">Overview of customers, policies and rewards.</p>
        </div>
      </div>

      {err && (
        <div className="error" role="alert">
          {err}
        </div>
      )}

      <div className="stats">
        {cards.map(({ k, label, icon: Icon, tone }) => (
          <div className={`stat tone-${tone}`} key={k}>
            <i aria-hidden="true">
              <Icon size={20} />
            </i>
            <small>{label}</small>
            <strong>
              {stats ? Number((stats as any)[k] ?? 0).toLocaleString() : <span className="skel" style={{ width: 48 }} />}
            </strong>
          </div>
        ))}
      </div>

      <div className="dashGrid">
        <div className="dashMain">
          <div className="sectionTitle">
            <h2>Recent applications</h2>
            <Link href="/applications" className="linkBtn">
              View all
            </Link>
          </div>
          <UserList
            compactHeader
            title="Applications"
            noun="applications"
            searchAria="Search applications"
            searchPlaceholder="Search by name, phone, email..."
            columns={["Applicant", "Phone", "Vehicle", "Documents", "Status", "Action"]}
            filters={["status", "kyc"]}
            emptyText="No applications yet."
            renderRow={(u: any) => {
              const d = docsCount(u);
              return (
                <tr key={u._id}>
                  <td>
                    <strong>{u.name || "-"}</strong>
                  </td>
                  <td>{u.phone}</td>
                  <td>{u.vehicleDetails || "-"}</td>
                  <td>
                    <span className={`badge ${d.have === d.need ? "ok" : d.have === 0 ? "neutral" : "warn"}`}>
                      {d.have} / {d.need}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.status === "active" ? "ok" : u.status === "blocked" ? "bad" : "warn"}`}>
                      {u.status || "pending"}
                    </span>
                  </td>
                  <td>
                    <Link className="btn" href={`/users/${u._id}`} aria-label={`View ${u.name || "applicant"}`}>
                      <Eye size={15} />
                      <span>View</span>
                    </Link>
                  </td>
                </tr>
              );
            }}
          />
        </div>

        <aside className="dashSide card">
          <div className="cardhead">
            <strong>Latest activity</strong>
            <Link href="/activity" className="linkBtn">
              All
            </Link>
          </div>
          <ul className="feed">
            {recent.map((a) => (
              <li key={a._id}>
                <FileText size={14} aria-hidden="true" />
                <div>
                  <b>{actionLabel(a.action)}</b>
                  <span>{a.description || "-"}</span>
                  <small>{a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}</small>
                </div>
              </li>
            ))}
            {!recent.length && <li className="muted">No activity yet.</li>}
          </ul>
        </aside>
      </div>
    </div>
  );
}
