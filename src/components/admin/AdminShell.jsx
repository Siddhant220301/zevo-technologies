"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Palette,
  PanelTop,
  Search,
} from "lucide-react";
import { signOutAction } from "@/app/admin/actions";

const NAV_ITEMS = [
  { href: "/admin", label: "Pages", icon: FileText, exact: true },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, badgeKey: "enquiries" },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/navigation", label: "Nav & Footer", icon: PanelTop },
  { href: "/admin/theme", label: "Theme & Devices", icon: Palette },
  { href: "/admin/media", label: "Media Library", icon: ImageIcon },
  { href: "/admin/seo", label: "SEO & Redirects", icon: Search },
];

export default function AdminShell({ children, adminEmail = "", fullWidth = false }) {
  const pathname = usePathname();
  const [newLeadCount, setNewLeadCount] = useState(0);
  const [storageMode, setStorageMode] = useState("");

  useEffect(() => {
    let active = true;
    let signedOut = false;
    const checkCount = async () => {
      // No database calls while the admin tab is in the background, and none
      // once the sign-in has ended (the next page you open asks you to sign in)
      if (document.hidden || signedOut) return;
      try {
        const res = await fetch("/api/admin/enquiries?count=1", { cache: "no-store" });
        if (res.status === 401) {
          signedOut = true;
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (typeof data.newCount === "number") {
          setNewLeadCount(data.newCount);
        }
        if (typeof data.mode === "string") {
          setStorageMode(data.mode);
        }
      } catch {
        // Ignore silent badge refresh error
      }
    };
    checkCount();
    const timer = window.setInterval(checkCount, 25000);
    // Catch up straight away when the tab comes back to the front
    document.addEventListener("visibilitychange", checkCount);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", checkCount);
    };
  }, [pathname]);

  return (
    <div className="adm-layout">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <span className="adm-brand-mark">Z</span>
          <div>
            <div>Zevo CMS</div>
            {adminEmail && (
              <div style={{ fontSize: 11, fontWeight: 500, color: "var(--adm-text-muted)" }}>
                {adminEmail}
              </div>
            )}
          </div>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href || pathname.startsWith("/admin/pages")
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`adm-nav-link ${active ? "is-active" : ""}`}
                style={{ justifyContent: "space-between" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badgeKey === "enquiries" && newLeadCount > 0 && (
                  <span className="adm-pill adm-pill--published" style={{ fontSize: 10.5, padding: "1px 7px" }}>
                    {newLeadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="adm-sidebar-foot">
          {storageMode && (
            <div className="adm-mode-badge" title={storageMode === "local" ? "Saving to local .cms-data JSON files" : "Connected to Supabase Postgres & Realtime"}>
              <span className={`adm-mode-dot ${storageMode === "local" ? "adm-mode-dot--local" : ""}`} />
              <span>{storageMode === "local" ? "Local Studio Mode" : "Supabase Live"}</span>
            </div>
          )}
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-nav-link">
            <ExternalLink size={16} />
            <span>View Live Site</span>
          </a>
          <form action={signOutAction}>
            <button type="submit" className="adm-nav-link" style={{ width: "100%", textAlign: "left" }}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      <main className={`adm-main ${fullWidth ? "adm-main--full" : ""}`}>{children}</main>
    </div>
  );
}
