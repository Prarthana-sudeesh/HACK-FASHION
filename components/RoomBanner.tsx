"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { roomForPath } from "@/lib/rooms";
import { printName } from "@/lib/prints";
import { Print } from "./Print";

/** Shows which studio room you're in, its print, and the other pages in it. */
export function RoomBanner() {
  const path = usePathname();
  const room = roomForPath(path);
  if (!room) return null;
  return (
    <div className="room-banner">
      <div className={`room-banner-inner theme-${room.id}`}>
        <div className="room-banner-print">
          <Print id={room.print} />
        </div>
        <div className="room-banner-text">
          <span className="room-card-num">
            Room {room.number} of 5 · {printName(room.print)}
          </span>
          <p className="room-banner-name">{room.name}</p>
          {room.links.length > 1 && (
            <nav className="room-banner-links" aria-label={`${room.name} pages`}>
              {room.links.map((l) => {
                const current = path === l.href;
                return (
                  <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined}>
                    {l.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
