// Hand-drawn SVG props for the studio rooms. Decorative only.

import type { Prop } from "@/lib/rooms";

export function PropArt({ prop, size = 120 }: { prop: Prop; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 120 120", "aria-hidden": true, focusable: false } as const;
  switch (prop) {
    case "heel":
      return (
        <svg {...common}>
          <path d="M98 58 L104 56 L102 110 L99 110 Z" fill="var(--prop-ink)" />
          <path d="M8 100 Q6 88 26 85 Q50 82 64 68 L84 40 Q91 31 100 34 Q108 38 105 48 L101 58 Q97 62 92 62 Q76 64 66 80 Q56 98 34 102 L14 104 Q8 104 8 100 Z" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" strokeLinejoin="round" />
          <path d="M64 70 Q80 52 102 44" fill="none" stroke="var(--prop-ink)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 98 Q40 96 58 84" fill="none" stroke="#fff" strokeWidth="2" opacity=".5" />
        </svg>
      );
    case "hanger":
      return (
        <svg {...common}>
          <path d="M60 18c-7 0-12 5-12 11 0 5 4 8 8 10l4 3" fill="none" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 42L12 78c-4 3-2 8 3 8h90c5 0 7-5 3-8z" fill="none" stroke="var(--prop-1)" strokeWidth="7" strokeLinejoin="round" />
          <path d="M60 42L12 78c-4 3-2 8 3 8h90c5 0 7-5 3-8z" fill="none" stroke="var(--prop-ink)" strokeWidth="2" strokeLinejoin="round" opacity=".6" />
          <path d="M24 86c6 14 18 22 36 22s30-8 36-22" fill="var(--prop-2)" opacity=".55" />
        </svg>
      );
    case "lipstick":
      return (
        <svg {...common}>
          <path d="M48 20l22-6v30H48z" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" strokeLinejoin="round" />
          <rect x="44" y="44" width="30" height="16" rx="3" fill="#e8d6a8" stroke="var(--prop-ink)" strokeWidth="3" />
          <rect x="40" y="60" width="38" height="48" rx="6" fill="var(--prop-2)" stroke="var(--prop-ink)" strokeWidth="3" />
          <circle cx="92" cy="30" r="8" fill="var(--prop-1)" opacity=".8" />
          <circle cx="100" cy="52" r="5" fill="var(--prop-2)" opacity=".8" />
          <circle cx="22" cy="40" r="6" fill="#ffd36b" opacity=".9" />
        </svg>
      );
    case "sunglasses":
      return (
        <svg {...common}>
          <path d="M8 46h104" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" />
          <path d="M12 46h38c0 18-6 30-20 30S12 64 12 46z" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" />
          <path d="M70 46h38c0 18-4 30-18 30S70 64 70 46z" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" />
          <path d="M20 52l10 10M78 52l10 10" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" />
          <path d="M50 46c4-4 16-4 20 0" fill="none" stroke="var(--prop-ink)" strokeWidth="3" />
        </svg>
      );
    case "tag":
      return (
        <svg {...common}>
          <path d="M20 14c10 4 14 12 12 22" fill="none" stroke="var(--prop-ink)" strokeWidth="2.5" />
          <path d="M34 34l40-6 34 34-40 40-34-34z" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="46" cy="40" r="5" fill="var(--bg)" stroke="var(--prop-ink)" strokeWidth="2.5" />
          <text x="66" y="76" fontSize="18" fontWeight="700" fill="var(--prop-ink)" transform="rotate(45 66 70)" textAnchor="middle">
            £5
          </text>
        </svg>
      );
  }
}
