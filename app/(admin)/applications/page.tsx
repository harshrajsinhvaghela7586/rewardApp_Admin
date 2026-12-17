"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import UserList from "../../../components/UserList";
import { docsCount } from "../../../lib/format";

export default function Applications() {
  return (
    <UserList
      title="Applications"
      subtitle="Customer applications and how many documents each one has uploaded."
      noun="applications"
      searchAria="Search applications"
      searchPlaceholder="Search applicant name, phone or email..."
      columns={["Applicant", "Phone", "Vehicle", "Docs", "Status", "Action"]}
      filters={["kyc", "status", "policy", "date", "sort"]}
      emptyText="No applications."
      renderRow={(u: any) => {
        const d = docsCount(u);
        return (
          <tr key={u._id}>
            <td>
              <div className="who">
                <span className="avatar" aria-hidden="true">
                  {(u.name || u.phone || "?").trim().charAt(0).toUpperCase()}
                </span>
                <strong>{u.name || "-"}</strong>
              </div>
            </td>
            <td>{u.phone}</td>
            <td>{u.vehicleDetails || "-"}</td>
            <td>
              <span className={`badge ${d.have === d.need ? "ok" : d.have === 0 ? "neutral" : "warn"}`}>
                {d.have}/{d.need}
              </span>
            </td>
            <td>
              <span className={`badge ${u.status === "active" ? "ok" : u.status === "blocked" ? "bad" : "warn"}`}>
                {u.status}
              </span>
            </td>
            <td>
              <Link className="btn" href={"/users/" + u._id} aria-label={`View ${u.name || "applicant"}`}>
                <Eye size={15} />
                <span>View</span>
              </Link>
            </td>
          </tr>
        );
      }}
    />
  );
}
