"use client";

import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import UserList from "../../../components/UserList";

export default function Users() {
  return (
    <UserList
      title="Users"
      subtitle="Manage customers and their applications."
      noun="users"
      searchAria="Search users"
      columns={["Name", "Phone", "Email", "Status", "Verified", "Created", "Action"]}
      filters={["status", "verified", "kyc", "policy", "reward", "date", "sort"]}
      actions={
        <Link className="btn primary" href="/users/new">
          <Plus size={15} />
          <span>Add User</span>
        </Link>
      }
      emptyText="No users found."
      renderRow={(user: any) => {
        const st = user.status || "inactive";
        return (
          <tr key={user._id}>
            <td>
              <div className="who">
                <span className="avatar" aria-hidden="true">
                  {(user.name || user.phone || "?").trim().charAt(0).toUpperCase()}
                </span>
                <strong>{user.name || "-"}</strong>
              </div>
            </td>
            <td>{user.phone || "-"}</td>
            <td>{user.email || "-"}</td>
            <td>
              <span className={`badge ${st === "active" ? "ok" : st === "blocked" ? "bad" : "warn"}`}>
                {st}
              </span>
            </td>
            <td>
              <span className={`badge ${user.isVerified ? "ok" : "neutral"}`}>
                {user.isVerified ? "Verified" : "Not Verified"}
              </span>
            </td>
            <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-"}</td>
            <td>
              <Link
                className="btn"
                href={`/users/${user._id}`}
                aria-label={`View ${user.name || "user"}`}
              >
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
