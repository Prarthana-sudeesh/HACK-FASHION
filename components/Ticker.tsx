"use client";

import { usePathname } from "next/navigation";
import { STUDIO_TICKER, roomForPath } from "@/lib/rooms";

/** A constantly sliding strip of room taglines. */
export function Ticker() {
  const room = roomForPath(usePathname());
  const items = room?.ticker ?? STUDIO_TICKER;
  const run = [...items, ...items, ...items];
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[...run, ...run].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}
