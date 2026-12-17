"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  FileText,
  Gift,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { adminApi } from "../lib/api";
import Logo from "./Logo";

const links = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/applications", "Applications", FileText],
  ["/users", "Users", Users],
  ["/policies", "Policies", ShieldCheck],
  ["/rewards", "Rewards", Gift],
  ["/banners", "Banners", ImageIcon],
  ["/activity", "Activity", Activity],
] as const;

export default function Shell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  const [adminName, setAdminName] = useState("Admin");

  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!localStorage.getItem("adminToken")) {
      router.replace("/login");
      return;
    }

    try {
      const u = JSON.parse(localStorage.getItem("adminUser") || "{}");
      if (u?.name) setAdminName(String(u.name));
    } catch {
      /* ignore a corrupted value */
    }

    adminApi
      .me()
      .then(() => setReady(true))
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!ready) {
    return (
      <div className="loading">
        <Logo size={44} />
        <span>Loading admin panel...</span>
      </div>
    );
  }

  function logout() {
    localStorage.clear();
    router.replace("/login");
  }

  return (
    <div className="admin">
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="brand">
          <Logo size={38} />
          <div className="brandText">
            <b>Vinsure</b>
            <small>Admin Console</small>
          </div>
        </div>

        <nav className="nav">
          {links.map(
            ([href, label, Icon]) => (
              <Link
                key={href}
                href={href}
                className={
                  path === href ||
                  path.startsWith(href + "/")
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setOpen(false)
                }
              >
                <Icon size={18} />
                {label}
              </Link>
            )
          )}
        </nav>

        <button
          className="logout"
          onClick={logout}
        >
          <LogOut size={15} />
          Logout
        </button>
      </aside>

      {open && (
        <div
          className="drawer"
          onClick={() => setOpen(false)}
        />
      )}

      <main className="main">
        <header className="top">
          <button
            className="menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={23} />
          </button>

          <div className="topUser">
            <span className="topName">{adminName}</span>
            <span className="avatar" aria-hidden="true">
              {adminName.charAt(0).toUpperCase()}
            </span>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}