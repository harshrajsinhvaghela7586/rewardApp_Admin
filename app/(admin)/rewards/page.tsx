"use client";

import Link from "next/link";
import { Gift } from "lucide-react";
import UserList from "../../../components/UserList";

export default function Rewards() {
  return (
    <UserList
      title="Rewards"
      subtitle="Scratch cards issued to customers. Open a customer to issue a new reward."
      noun="customers"
      searchAria="Search rewards"
      searchPlaceholder="Search customer by name, email or phone..."
      columns={["Customer", "Phone", "Cards", "Total Amount", "Redeemed", "Action"]}
      filters={["reward", "status", "date", "sort"]}
      emptyText="No customers are available."
      renderRow={(user: any) => {
        const s = user.rewardStats || { totalIssued: 0, totalAmount: 0, totalRedeemed: 0 };
        return (
          <tr key={user._id}>
            <td>
              <strong>{user.name || "-"}</strong>
            </td>
            <td>{user.phone || "-"}</td>
            <td>
              <span className="badge neutral">{Number(s.totalIssued || 0).toLocaleString()}</span>
            </td>
            <td>
              <strong>₹{Number(s.totalAmount || 0).toLocaleString()}</strong>
            </td>
            <td>
              <span className="badge ok">{Number(s.totalRedeemed || 0).toLocaleString()}</span>
            </td>
            <td>
              <Link
                className="btn"
                href={`/users/${user._id}`}
                aria-label={`View rewards for ${user.name || "customer"}`}
              >
                <Gift size={15} />
                <span>View</span>
              </Link>
            </td>
          </tr>
        );
      }}
    />
  );
}
