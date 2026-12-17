"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import UserList from "../../../components/UserList";

export default function Policies() {
  return (
    <UserList
      title="Policies"
      subtitle="Policy documents uploaded for each customer."
      noun="policy records"
      searchAria="Search policies"
      searchPlaceholder="Search customer by name, email or phone..."
      columns={["Customer", "Phone", "Policy Number", "Policy Status", "Action"]}
      filters={["policy", "status", "date", "sort"]}
      emptyText="No policy records found."
      renderRow={(user: any) => {
        const policy = user.policy;
        return (
          <tr key={user._id}>
            <td>
              <strong>{user.name || "-"}</strong>
            </td>
            <td>{user.phone || "-"}</td>
            <td>
              {policy?.policyNumber ? (
                <strong>{policy.policyNumber}</strong>
              ) : (
                <span className="muted">No policy</span>
              )}
            </td>
            <td>
              {policy ? (
                <span
                  className={`badge ${
                    policy.status === "active" ? "ok" : policy.status === "expired" ? "bad" : "warn"
                  }`}
                >
                  {policy.status || "Available"}
                </span>
              ) : (
                <span className="badge neutral">No Policy</span>
              )}
            </td>
            <td>
              <Link
                className="btn"
                href={`/users/${user._id}`}
                aria-label={`View policy for ${user.name || "customer"}`}
              >
                <FileText size={15} />
                <span>View</span>
              </Link>
            </td>
          </tr>
        );
      }}
    />
  );
}
