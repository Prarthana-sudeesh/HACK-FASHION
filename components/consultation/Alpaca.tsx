// Our own hand-drawn alpaca, the consultation's host. Decorative.

export function Alpaca({ scarf = "#b98d63", size = 160, className = "" }: { scarf?: string; size?: number; className?: string }) {
  return (
    <svg className={`pc-alpaca ${className}`} width={size} height={size * 1.2} viewBox="0 0 120 144" aria-hidden="true" focusable="false">
      <g fill="#fbf7ef" stroke="#4a3b30" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <path className="pc-ear" d="M42 36 C34 18 36 8 41 6 C47 10 51 20 52 30" />
        <path className="pc-ear pc-ear-r" d="M78 36 C86 18 84 8 79 6 C73 10 69 20 68 30" />
        {/* neck and woolly chest */}
        <path d="M43 62 C40 84 40 100 30 112 C22 122 24 138 30 142 L92 142 C100 134 98 120 90 112 C80 100 80 84 77 62 Z" />
        {/* head */}
        <path d="M60 24 C74 24 82 36 82 52 C82 68 72 76 60 76 C48 76 38 68 38 52 C38 36 46 24 60 24 Z" />
        {/* fringe */}
        <path d="M44 36 C42 28 50 24 53 28 C54 20 66 20 67 28 C72 23 80 28 76 37 C70 33 66 37 62 34 C57 39 52 33 44 36 Z" />
        <ellipse cx="60" cy="62" rx="12" ry="10" fill="#efe4d2" />
      </g>
      <g stroke="#4a3b30" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M49 49 q3 -3 6 0" />
        <path d="M65 49 q3 -3 6 0" />
        <path d="M57 59 h6 l-3 4 z M60 63 v3 M55 67 q5 4 10 0" />
      </g>
      <g className="pc-scarf">
        <path d="M42 80 C52 90 68 90 78 80 L80 92 C68 102 52 102 40 92 Z" fill={scarf} stroke="#4a3b30" strokeWidth="1.4" />
        <path d="M66 96 L74 124 L62 126 L58 99 Z" fill={scarf} stroke="#4a3b30" strokeWidth="1.4" />
      </g>
    </svg>
  );
}
