"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { newAlerts, rankTrends, curatedTrends } from "@/lib/trends";
import { useStore } from "./Store";

const GROUPS: { label: string; links: { href: string; label: string }[] }[] = [
  { label: "Style", links: [{ href: "/stylist", label: "Stylist" }, { href: "/inspire", label: "Inspire" }] },
  { label: "Wardrobe", links: [{ href: "/closet", label: "Closet" }, { href: "/colour", label: "Colour" }, { href: "/insights", label: "Insights" }] },
  { label: "Discover", links: [{ href: "/trends", label: "Trends" }, { href: "/thrift", label: "Thrift" }] },
];

export function Nav() {
  const path = usePathname();
  const { closet, profile, palette, seenTrends, status, ready } = useStore();
  const [open, setOpen] = useState(false);
  const alerts = useMemo(
    () => (ready ? newAlerts(rankTrends(curatedTrends(), closet, { aesthetics: profile.aesthetics, palette }), seenTrends).length : 0),
    [ready, closet, profile.aesthetics, palette, seenTrends],
  );
  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <div className="header-row">
        <Link href="/" className="brand" aria-label="FitCheck Studio home">
          FitCheck Studio<span className="brand-tag">your closet, tried on</span>
        </Link>
        <div className="modes" aria-label="Feature status">
          {status && (
            <>
              <span className={`mode ${status.tryon === "live" ? "mode-live" : ""}`}>Try-on: {status.tryon}</span>
              <span className={`mode ${status.ai === "live" ? "mode-live" : ""}`}>AI: {status.ai}</span>
            </>
          )}
        </div>
        <button type="button" className="btn btn-ghost menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
          Menu
        </button>
      </div>
      <nav id="main-nav" className={`nav ${open ? "nav-open" : ""}`} aria-label="Main">
        <Link href="/" className={`nav-start ${path === "/" ? "active" : ""}`} onClick={() => setOpen(false)}>
          Start here
        </Link>
        {GROUPS.map((g) => (
          <div key={g.label} className="nav-group">
            <span className="nav-group-label">{g.label}</span>
            {g.links.map((l) => (
              <Link key={l.href} href={l.href} className={active(l.href) ? "active" : ""} aria-current={active(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                {l.label}
                {l.href === "/trends" && alerts > 0 && (
                  <span className="badge" aria-label={`${alerts} new trend alerts`}>
                    {alerts}
                  </span>
                )}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </header>
  );
}
