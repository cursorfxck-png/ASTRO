/* ==========================================================================
   ASTRO — multichrome icon set

   Every glyph is hand-drawn inline SVG on a 24x24 grid and painted with two
   gradient ramps: a primary ramp for the silhouette and a contrasting accent
   ramp for the detail that makes the icon unmistakable at 14px.

   Gradient ids are minted per instance with useId(), so icons can be reused
   anywhere without id collisions.
   ========================================================================== */

import { useId } from "react"

/* Ramps are tuned for the iOS-style vibrancy palette: light stop first so the
   glyph catches the light from the top-left, like the rest of the surfaces. */
const TONES = {
  blue: ["#7CD4FF", "#0A84FF"],
  indigo: ["#93A2FF", "#4B5BFF"],
  purple: ["#D8A6FF", "#8B5CF6"],
  pink: ["#FFA6D4", "#FF2D87"],
  red: ["#FFA095", "#FF3B30"],
  orange: ["#FFC474", "#FF8A00"],
  gold: ["#FFE38F", "#E9A227"],
  yellow: ["#FFEB8A", "#FFB400"],
  green: ["#93EFAB", "#22C55E"],
  mint: ["#A2F2DE", "#00C2A8"],
  teal: ["#86EAF7", "#00A6C4"],
  silver: ["#F4F7FB", "#AEB7C3"],
  steel: ["#D7DDE6", "#8A94A3"],
  slate: ["#C3CAD4", "#7C8695"],
  white: ["#FFFFFF", "rgba(255,255,255,.74)"],
  current: ["currentColor", "currentColor"],
}

function Glyph({
  size = 16,
  tone = "blue",
  accent,
  strokeWidth = 1.7,
  children,
  filled,
  ...rest
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const a = `a${uid}`
  const b = `b${uid}`
  const [a1, a2] = TONES[tone] || TONES.blue
  const [b1, b2] = TONES[accent] || TONES[tone] || TONES.blue
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <defs>
        <linearGradient
          id={a}
          x1="3.5"
          y1="3"
          x2="20"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={a1} />
          <stop offset="1" stopColor={a2} />
        </linearGradient>
        <linearGradient
          id={b}
          x1="20"
          y1="3.5"
          x2="5"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={b1} />
          <stop offset="1" stopColor={b2} />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={`url(#${a})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children({ a, b, uid })}
      </g>
    </svg>
  )
}

export const Icon = {
  /* ---------------- brand ---------------- */

  logo: (p) => (
    <Glyph tone="white" {...p}>
      {({ a }) => (
        <>
          <path
            d="M12 2.7l2.05 5.5c.2.55.63.98 1.18 1.18l5.57 2.02-5.57 2.05c-.55.2-.98.63-1.18 1.18L12 20.2l-2.05-5.57a2.05 2.05 0 0 0-1.18-1.18L3.2 11.4l5.57-2.02c.55-.2.98-.63 1.18-1.18L12 2.7z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <circle
            cx="18.8"
            cy="18.6"
            r="1.45"
            fill={`url(#${a})`}
            stroke="none"
            opacity=".75"
          />
        </>
      )}
    </Glyph>
  ),

  spark: (p) => (
    <Glyph tone="purple" accent="yellow" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M10.6 2.9l1.5 4.05c.2.53.6.94 1.13 1.13l4.05 1.5-4.05 1.5c-.53.2-.94.6-1.13 1.13l-1.5 4.05-1.5-4.05a2 2 0 0 0-1.13-1.13L4.02 9.58l4.05-1.5A2 2 0 0 0 9.2 6.95l1.4-4.05z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <path
            d="M18.1 14.4l.72 1.94 1.94.72-1.94.72-.72 1.94-.72-1.94-1.94-.72 1.94-.72.72-1.94z"
            fill={`url(#${b})`}
            stroke="none"
          />
        </>
      )}
    </Glyph>
  ),

  /* ---------------- conversation ---------------- */

  chat: (p) => (
    <Glyph tone="blue" accent="mint" {...p}>
      {({ b }) => (
        <>
          <path d="M6.7 4.2h10.6A2.7 2.7 0 0 1 20 6.9v5.9a2.7 2.7 0 0 1-2.7 2.7h-7.1l-4.05 3.4v-3.4A2.7 2.7 0 0 1 4 12.8V6.9a2.7 2.7 0 0 1 2.7-2.7z" />
          <circle cx="9.1" cy="9.9" r="1.05" fill={`url(#${b})`} stroke="none" />
          <circle cx="12.4" cy="9.9" r="1.05" fill={`url(#${b})`} stroke="none" />
          <circle cx="15.7" cy="9.9" r="1.05" fill={`url(#${b})`} stroke="none" />
        </>
      )}
    </Glyph>
  ),

  quote: (p) => (
    <Glyph tone="purple" accent="pink" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M9.9 5.2c-3.1 1.5-4.8 3.9-4.8 7.4 0 3.1 1.65 5.2 4 5.2 1.95 0 3.3-1.35 3.3-3.2 0-1.75-1.15-3-2.8-3-.3 0-.6.03-.9.1.3-1.65 1.45-3 3.3-4l-2.1-2.5z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <path
            d="M18.6 5.2c-3.1 1.5-4.8 3.9-4.8 7.4 0 3.1 1.65 5.2 4 5.2 1.95 0 3.3-1.35 3.3-3.2 0-1.75-1.15-3-2.8-3-.3 0-.6.03-.9.1.3-1.65 1.45-3 3.3-4l-2.1-2.5z"
            fill={`url(#${b})`}
            stroke="none"
          />
        </>
      )}
    </Glyph>
  ),

  reply: (p) => (
    <Glyph tone="blue" accent="mint" {...p} strokeWidth={1.85}>
      {({ b }) => (
        <>
          <path d="M9 8.2 4.4 12.8 9 17.4" />
          <path
            d="M4.4 12.8h9.3a5.4 5.4 0 0 0 5.4-5.4V6.2"
            stroke={`url(#${b})`}
          />
        </>
      )}
    </Glyph>
  ),

  /* ---------------- chrome ---------------- */

  chevronDown: (p) => (
    <Glyph tone="steel" {...p} strokeWidth={2}>
      {() => <path d="M6.8 9.6 12 14.8l5.2-5.2" />}
    </Glyph>
  ),

  chevronUp: (p) => (
    <Glyph tone="steel" {...p} strokeWidth={2}>
      {() => <path d="M6.8 14.4 12 9.2l5.2 5.2" />}
    </Glyph>
  ),

  chevronRight: (p) => (
    <Glyph tone="slate" {...p} strokeWidth={2}>
      {() => <path d="M9.6 6.8 14.8 12l-5.2 5.2" />}
    </Glyph>
  ),

  close: (p) => (
    <Glyph tone="steel" {...p} strokeWidth={2}>
      {() => <path d="M6.9 6.9l10.2 10.2M17.1 6.9 6.9 17.1" />}
    </Glyph>
  ),

  menu: (p) => (
    <Glyph tone="steel" accent="blue" {...p} strokeWidth={2}>
      {({ b }) => (
        <>
          <path d="M4.2 7h15.6" />
          <path d="M4.2 12h15.6" stroke={`url(#${b})`} />
          <path d="M4.2 17h10.4" />
        </>
      )}
    </Glyph>
  ),

  dots: (p) => (
    <Glyph tone="steel" accent="blue" {...p}>
      {({ a, b }) => (
        <>
          <circle cx="5.6" cy="12" r="1.65" fill={`url(#${a})`} stroke="none" />
          <circle cx="12" cy="12" r="1.65" fill={`url(#${b})`} stroke="none" />
          <circle cx="18.4" cy="12" r="1.65" fill={`url(#${a})`} stroke="none" />
        </>
      )}
    </Glyph>
  ),

  compose: (p) => (
    <Glyph tone="orange" accent="gold" {...p}>
      {({ b }) => (
        <>
          <path d="M15.9 4.7a2.2 2.2 0 0 1 3.1 3.1l-9.2 9.3-4 1 1-4 9.1-9.4z" />
          <path
            d="M5.9 18l.85-3.25 2.4 2.4L5.9 18z"
            fill={`url(#${b})`}
            stroke="none"
          />
          <path d="M4.6 20.6h14.8" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  target: (p) => (
    <Glyph tone="red" accent="orange" {...p}>
      {({ b }) => (
        <>
          <circle cx="12" cy="12" r="7.4" />
          <circle cx="12" cy="12" r="3.5" stroke={`url(#${b})`} />
          <circle cx="12" cy="12" r="1.35" fill={`url(#${b})`} stroke="none" />
          <path d="M12 2.2v2.2M12 19.6v2.2M2.2 12h2.2M19.6 12h2.2" />
        </>
      )}
    </Glyph>
  ),

  contrast: (p) => (
    <Glyph tone="steel" accent="indigo" {...p}>
      {({ b }) => (
        <>
          <path
            d="M12 4.6h5.6A2.8 2.8 0 0 1 20.4 7.4v9.2a2.8 2.8 0 0 1-2.8 2.8H12z"
            fill={`url(#${b})`}
            stroke="none"
          />
          <rect x="3.6" y="4.6" width="16.8" height="14.8" rx="3.2" />
          <path d="M12 4.6v14.8" />
        </>
      )}
    </Glyph>
  ),

  expand: (p) => (
    <Glyph tone="mint" accent="teal" {...p} strokeWidth={1.85}>
      {({ b }) => (
        <>
          <path d="M14.2 4.6h5.2v5.2M19.4 4.6 13 11" />
          <path d="M9.8 19.4H4.6v-5.2M4.6 19.4 11 13" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  /* ---------------- composer ---------------- */

  clip: (p) => (
    <Glyph tone="silver" accent="blue" {...p}>
      {({ b }) => (
        <>
          <path d="M19.8 11.6 12.2 19.2a4.35 4.35 0 0 1-6.15-6.15l7.6-7.6a2.9 2.9 0 0 1 4.1 4.1l-7.6 7.6" />
          <path
            d="M10.15 16.75a1.5 1.5 0 0 1-2.1-2.1l6.4-6.4"
            stroke={`url(#${b})`}
          />
        </>
      )}
    </Glyph>
  ),

  globe: (p) => (
    <Glyph tone="teal" accent="green" {...p}>
      {({ b }) => (
        <>
          <circle cx="12" cy="12" r="8.4" />
          <path d="M3.6 12h16.8" />
          <path
            d="M12 3.6c2.3 2.4 3.45 5.2 3.45 8.4S14.3 18 12 20.4c-2.3-2.4-3.45-5.2-3.45-8.4S9.7 6 12 3.6z"
            stroke={`url(#${b})`}
          />
        </>
      )}
    </Glyph>
  ),

  wave: (p) => (
    <Glyph tone="teal" accent="pink" {...p} strokeWidth={1.9}>
      {({ a, b }) => (
        <>
          <path d="M4 10.6v2.8" stroke={`url(#${b})`} />
          <path d="M7.6 8v8" />
          <path d="M11.2 4.8v14.4" stroke={`url(#${b})`} />
          <path d="M14.8 7.4v9.2" />
          <path d="M18.4 9.8v4.4" stroke={`url(#${b})`} />
          <path d="M21.4 11.2v1.6" stroke={`url(#${a})`} />
        </>
      )}
    </Glyph>
  ),

  arrowUp: (p) => (
    <Glyph tone="white" {...p} strokeWidth={2.2}>
      {() => <path d="M12 18.8V5.8M6.2 11.6 12 5.8l5.8 5.8" />}
    </Glyph>
  ),

  arrowRight: (p) => (
    <Glyph tone="blue" accent="indigo" {...p} strokeWidth={1.9}>
      {({ b }) => (
        <>
          <path d="M4.6 12h13.8" />
          <path d="M13.2 6.6 18.6 12l-5.4 5.4" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  stop: (p) => (
    <Glyph tone="red" accent="orange" {...p}>
      {({ a, b }) => (
        <>
          <rect
            x="6.6"
            y="6.6"
            width="10.8"
            height="10.8"
            rx="3.2"
            fill={`url(#${a})`}
            stroke="none"
          />
          <rect
            x="9.4"
            y="9.4"
            width="5.2"
            height="5.2"
            rx="1.6"
            fill={`url(#${b})`}
            stroke="none"
            opacity=".55"
          />
        </>
      )}
    </Glyph>
  ),

  /* ---------------- actions ---------------- */

  check: (p) => (
    <Glyph tone="current" {...p} strokeWidth={2.15}>
      {() => <path d="M5.2 12.9 9.7 17.3 18.9 7.6" />}
    </Glyph>
  ),

  plus: (p) => (
    <Glyph tone="green" accent="mint" {...p} strokeWidth={2}>
      {({ b }) => (
        <>
          <path d="M12 5.2v13.6" />
          <path d="M5.2 12h13.6" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  trash: (p) => (
    <Glyph tone="red" accent="steel" {...p}>
      {({ b }) => (
        <>
          <path
            d="M4.6 7.2h14.8M9.6 7.2V5.3c0-.7.55-1.25 1.25-1.25h2.3c.7 0 1.25.55 1.25 1.25v1.9"
            stroke={`url(#${b})`}
          />
          <path d="M6.6 7.2l.8 11.3c.06.92.83 1.64 1.75 1.64h5.7c.92 0 1.69-.72 1.75-1.64l.8-11.3" />
          <path d="M10.5 11.2v5.4M13.5 11.2v5.4" />
        </>
      )}
    </Glyph>
  ),

  copy: (p) => (
    <Glyph tone="indigo" accent="silver" {...p}>
      {({ b }) => (
        <>
          <path
            d="M15 6.5A2.5 2.5 0 0 0 12.5 4H6.5A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15"
            stroke={`url(#${b})`}
          />
          <rect x="9" y="9" width="11" height="11" rx="3.2" />
        </>
      )}
    </Glyph>
  ),

  refresh: (p) => (
    <Glyph tone="mint" accent="teal" {...p} strokeWidth={1.85}>
      {({ b }) => (
        <>
          <path d="M19.4 12a7.4 7.4 0 1 1-2.55-5.6" />
          <path d="M19.8 4.6v4.15h-4.15" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  download: (p) => (
    <Glyph tone="blue" accent="steel" {...p}>
      {({ b }) => (
        <>
          <path d="M12 4.2v10.2M7.9 10.3 12 14.4l4.1-4.1" />
          <path d="M4.6 19.6h14.8" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  upload: (p) => (
    <Glyph tone="green" accent="steel" {...p}>
      {({ b }) => (
        <>
          <path d="M12 14.4V4.2M7.9 8.3 12 4.2l4.1 4.1" />
          <path d="M4.6 19.6h14.8" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  search: (p) => (
    <Glyph tone="steel" accent="teal" {...p} strokeWidth={1.85}>
      {({ a, b }) => (
        <>
          <circle
            cx="11"
            cy="11"
            r="6.4"
            fill={`url(#${b})`}
            stroke="none"
            opacity=".22"
          />
          <circle cx="11" cy="11" r="6.4" />
          <path d="M15.8 15.8 20 20" stroke={`url(#${a})`} />
        </>
      )}
    </Glyph>
  ),

  external: (p) => (
    <Glyph tone="blue" accent="steel" {...p}>
      {({ b }) => (
        <>
          <path d="M13.6 5.4h5v5M18.1 5.9 11 13" />
          <path
            d="M17.6 14v4.1a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18.1V8a1.5 1.5 0 0 1 1.5-1.5h4.1"
            stroke={`url(#${b})`}
          />
        </>
      )}
    </Glyph>
  ),

  /* ---------------- ASTRO domain ---------------- */

  calendar: (p) => (
    <Glyph tone="steel" accent="red" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M6.8 5.6h10.4A3.4 3.4 0 0 1 20.6 9v1.3H3.4V9a3.4 3.4 0 0 1 3.4-3.4z"
            fill={`url(#${b})`}
            stroke="none"
          />
          <rect x="3.4" y="5.6" width="17.2" height="15" rx="3.6" />
          <path d="M3.4 10.3h17.2" />
          <path d="M8.4 3.4v3.2M15.6 3.4v3.2" stroke={`url(#${a})`} />
          <circle cx="8.4" cy="14.2" r="1.1" fill={`url(#${b})`} stroke="none" />
          <circle cx="12" cy="14.2" r="1.1" fill={`url(#${a})`} stroke="none" />
          <circle
            cx="8.4"
            cy="17.6"
            r="1.1"
            fill={`url(#${a})`}
            stroke="none"
            opacity=".7"
          />
        </>
      )}
    </Glyph>
  ),

  clock: (p) => (
    <Glyph tone="blue" accent="orange" {...p}>
      {({ b }) => (
        <>
          <circle cx="12" cy="12" r="8.4" />
          <path d="M12 7.3V12l3.4 2.1" stroke={`url(#${b})`} strokeWidth="1.95" />
        </>
      )}
    </Glyph>
  ),

  note: (p) => (
    <Glyph tone="gold" accent="orange" {...p}>
      {({ b }) => (
        <>
          <path d="M6.4 3.5h7.7l5.4 5.4v11.1a1.5 1.5 0 0 1-1.5 1.5H6.4a1.5 1.5 0 0 1-1.5-1.5V5a1.5 1.5 0 0 1 1.5-1.5z" />
          <path d="M14.1 3.7v5.2h5.2" />
          <path d="M8.2 13.2h7.6M8.2 16.6h5.2" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  task: (p) => (
    <Glyph tone="green" accent="slate" {...p}>
      {({ b }) => (
        <>
          <path d="M4.4 7.6 6.7 9.9l3.4-3.6M4.4 16.4l2.3 2.3 3.4-3.6" />
          <path d="M13.4 8H20M13.4 17H20" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  layers: (p) => (
    <Glyph tone="purple" accent="indigo" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M12 3.6 3.8 8 12 12.4 20.2 8 12 3.6z"
            fill={`url(#${a})`}
            stroke="none"
            opacity=".3"
          />
          <path d="M12 3.6 3.8 8 12 12.4 20.2 8 12 3.6z" />
          <path d="M4 12.5 12 16.8l8-4.3" stroke={`url(#${b})`} />
          <path d="M4 16.6 12 21l8-4.4" stroke={`url(#${b})`} opacity=".75" />
        </>
      )}
    </Glyph>
  ),

  flame: (p) => (
    <Glyph tone="orange" accent="yellow" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M12 2.9c.9 1.7 2.1 2.7 3.4 4.1 1.5 1.6 2.3 3.3 2.3 5.2a5.7 5.7 0 0 1-11.4 0c0-2.2 1-3.7 2.2-5.1.4 1.4 1.1 2.2 1.9 2.2 1 0 1.7-.9 1.7-2.3 0-1.4-.3-2.7-.1-4.1z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <path
            d="M12 12.1c.7 1 1.6 1.7 1.6 3a2.5 2.5 0 0 1-3.2 2.4c1.1-.5 1.6-1.3 1.6-2.4 0-.9-.3-1.6 0-3z"
            fill={`url(#${b})`}
            stroke="none"
          />
        </>
      )}
    </Glyph>
  ),

  pin: (p) => (
    <Glyph tone="pink" accent="red" {...p}>
      {({ a }) => (
        <>
          <path
            d="M8.2 3.6h7.6l-1 6.2 2.5 2.3a.85.85 0 0 1-.58 1.47H7.28a.85.85 0 0 1-.58-1.47l2.5-2.3-1-6.2z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <path d="M12 13.6V21" strokeWidth="1.9" />
        </>
      )}
    </Glyph>
  ),

  key: (p) => (
    <Glyph tone="gold" accent="orange" {...p}>
      {({ a, b }) => (
        <>
          <circle
            cx="8.1"
            cy="15.6"
            r="3.6"
            fill={`url(#${a})`}
            stroke="none"
            opacity=".25"
          />
          <circle cx="8.1" cy="15.6" r="3.6" />
          <path d="M10.75 13 19.2 4.5" />
          <path d="M16.3 7.4l2.3 2.3M14.1 5.6l2.3 2.3" stroke={`url(#${b})`} />
        </>
      )}
    </Glyph>
  ),

  alert: (p) => (
    <Glyph tone="orange" accent="red" {...p}>
      {({ b }) => (
        <>
          <path d="M10.55 4.6a1.7 1.7 0 0 1 2.9 0l7.2 12.6a1.7 1.7 0 0 1-1.45 2.6H4.8a1.7 1.7 0 0 1-1.45-2.6l7.2-12.6z" />
          <path d="M12 9.6v4.1" stroke={`url(#${b})`} strokeWidth="2" />
          <circle cx="12" cy="16.5" r="1.15" fill={`url(#${b})`} stroke="none" />
        </>
      )}
    </Glyph>
  ),

  sun: (p) => (
    <Glyph tone="gold" accent="yellow" {...p}>
      {({ a, b }) => (
        <>
          <circle cx="12" cy="12" r="4.1" fill={`url(#${b})`} stroke="none" />
          <circle cx="12" cy="12" r="4.1" />
          <path
            d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.55 1.55M17.05 17.05l1.55 1.55M18.6 5.4l-1.55 1.55M6.95 17.05 5.4 18.6"
            stroke={`url(#${a})`}
          />
        </>
      )}
    </Glyph>
  ),

  moon: (p) => (
    <Glyph tone="indigo" accent="purple" {...p}>
      {({ a, b }) => (
        <>
          <path
            d="M20.1 14.6A8.6 8.6 0 0 1 9.4 3.9a8.6 8.6 0 1 0 10.7 10.7z"
            fill={`url(#${a})`}
            stroke="none"
          />
          <path
            d="M17.6 3.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z"
            fill={`url(#${b})`}
            stroke="none"
          />
        </>
      )}
    </Glyph>
  ),

  /* User-supplied circular graphite settings icon: #616161 shell with the
     layered #d1d1d1 / #bdbdbd turbine gear, used everywhere Settings appears. */
  settings: function SettingsIcon({ size = 16, className = "", ...rest }) {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
    const teeth = Array.from({ length: 16 }, (_, index) => index * 22.5)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className={`settings-glyph${className ? ` ${className}` : ""}`}
        {...rest}
      >
        <circle cx="24" cy="24" r="20" fill="#616161" />
        <defs>
          <mask id={`settingsGear${uid}`}>
            <rect width="48" height="48" fill="#000" />
            <circle cx="24" cy="24" r="12.3" fill="#fff" />
            {teeth.map((angle) => (
              <rect
                key={angle}
                x="21.8"
                y="6.1"
                width="4.4"
                height="9.2"
                rx="2.2"
                fill="#fff"
                transform={`rotate(${angle} 24 24)`}
              />
            ))}
            <circle cx="24" cy="24" r="3.35" fill="#000" />
          </mask>
        </defs>
        <rect
          x="4"
          y="4"
          width="40"
          height="40"
          fill="#d1d1d1"
          mask={`url(#settingsGear${uid})`}
        />
        <path
          fill="#bdbdbd"
          d="M23.496 23.135a1 1 0 1 1 1 1.733 1 1 0 0 1-1-1.733ZM14.227 34.02a14.1 14.1 0 0 1-2.356-3.019c-3.268-5.661-2.125-12.647 2.352-17.009.924-.9 2.461-.656 3.105.461l4.528 7.842c.61 1.056.61 2.356 0 3.412l-4.53 7.847c-.643 1.114-2.175 1.361-3.099.466ZM37.555 27.484c-.903 3.517-3.165 6.683-6.559 8.642s-7.266 2.336-10.763 1.359c-1.251-.349-1.825-1.804-1.176-2.929l4.191-7.259a4.59 4.59 0 0 1 3.975-2.295h8.383c1.299-.001 2.272 1.223 1.949 2.482ZM37.557 20.551c.313 1.247-.667 2.45-1.953 2.45h-9.06a3.94 3.94 0 0 1-3.955-1.706l-4.528-7.842c-.645-1.117-.087-2.57 1.154-2.919 6.016-1.697 12.637.806 15.906 6.468.657 1.139 1.131 2.333 1.436 3.549Z"
        />
        <circle cx="24" cy="24" r="2.05" fill="#d1d1d1" />
      </svg>
    )
  },
}

export default Icon
