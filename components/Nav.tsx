"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { ROOMS, roomForPath } from "@/lib/rooms";
import { newAlerts, rankTrends, curatedTrends } from "@/lib/trends";
import { LookPanel } from "./LookPanel";
import { useStore } from "./Store";


export function Nav() {
  const path = usePathname();
  const { closet, profile, palette, seenTrends, status, ready } = useStore();
  const [open, setOpen] = useState(false);
  const alerts = useMemo(
    () => (ready ? newAlerts(rankTrends(curatedTrends(), closet, { aesthetics: profile.aesthetics, palette }), seenTrends).length : 0),
    [ready, closet, profile.aesthetics, palette, seenTrends],
  );
  const here = roomForPath(path);
  const active = (href: string) => here !== null && path === href;

  return (
    <header className="site-header">
      <div className="header-row">
        <Link href="/" className="brand" aria-label="FitCheck Studio home">
          <b>FitCheck</b> Studio<span className="brand-tag">your closet, tried on</span>
        </Link>
        <div className="modes" aria-label="Feature status">
          {status && (
            <>
              <span className={`mode ${status.tryon === "live" ? "mode-live" : ""}`}>Try-on: {status.tryon}</span>
              <span className={`mode ${status.ai === "live" ? "mode-live" : ""}`}>AI: {status.ai}</span>
            </>
          )}
        </div>
        <LookPanel />
        <button type="button" className="btn btn-ghost menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
          Menu
        </button>
      </div>
      <nav id="main-nav" className={`nav ${open ? "nav-open" : ""}`} aria-label="Main">
        <Link href="/" className={`nav-start ${path === "/" ? "active" : ""}`} onClick={() => setOpen(false)}>
          Studio map
        </Link>
        {ROOMS.map((g) => (
          <div key={g.id} className="nav-group">
            <span className="nav-group-label">
              <span className={`room-dot room-dot-${g.id}`} aria-hidden="true" />
              <span className="nav-group-text">{g.name.replace(/^The /, "")}</span>
            </span>
            {g.links.map((l) => (
              <Link key={l.href} href={l.href} className={active(l.href) ? "active" : ""} aria-current={active(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                {l.label.replace("Pinterest to Reality", "Inspire").replace("Should I buy this?", "Buy?")}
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
