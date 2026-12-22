"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { newAlerts, rankTrends, curatedTrends } from "@/lib/trends";
import { useStore } from "./Store";

const GROUPS: { label: string; links: { href: string; label: string }[] }[] = [
  { label: "Style", links: [{ href: "/stylist", label: "Stylist" }, { href: "/inspire", label: "Inspire" }, { href: "/complete", label: "Complete the look" }] },
  { label: "Wardrobe", links: [{ href: "/closet", label: "Closet" }, { href: "/colour", label: "Colour" }, { href: "/insights", label: "Insights" }] },
  { label: "Discover", links: [{ href: "/trends", label: "Trends" }, { href: "/thrift", label: "Thrift" }] },
];

export function Nav() {
  const path = usePathname();
  const { closet, profile, palette, seenTrends, status, ready } = useStore();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const alerts = useMemo(
    () => (ready ? newAlerts(rankTrends(curatedTrends(), closet, { aesthetics: profile.aesthetics, palette }), seenTrends).length : 0),
    [ready, closet, profile.aesthetics, palette, seenTrends],
  );
  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  // Condense once scrolled; hide while scrolling down, reveal on the way up.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y > 24);
        setHidden(y > 240 && y > lastY.current + 4);
        if (Math.abs(y - lastY.current) > 4) lastY.current = y;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""} ${hidden && !open ? "is-hidden" : ""}`}>
      <div className="header-row">
        <button type="button" className="btn btn-ghost btn-small menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
        <Link href="/" className="brand" aria-label="FitCheck Studio home">
          FitCheck<span className="brand-tag">Studio · your closet, tried on</span>
        </Link>
        <div className="modes" aria-label="Feature status">
          {status && (
            <>
              <span className={`mode ${status.tryon === "live" ? "mode-live" : ""}`}>Try-on {status.tryon}</span>
              <span className={`mode ${status.ai === "live" ? "mode-live" : ""}`}>AI {status.ai}</span>
            </>
          )}
        </div>
      </div>
      <nav id="main-nav" className={`nav ${open ? "nav-open" : ""}`} aria-label="Main">
        <Link href="/" className={`nav-start ${path === "/" ? "active" : ""}`} aria-current={path === "/" ? "page" : undefined}>
          Home
        </Link>
        {GROUPS.map((g) => (
          <div key={g.label} className="nav-group">
            <span className="nav-group-label">{g.label}</span>
            {g.links.map((l) => (
              <Link key={l.href} href={l.href} className={active(l.href) ? "active" : ""} aria-current={active(l.href) ? "page" : undefined}>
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
