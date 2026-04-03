// Logo concept: the rotating sweep arc already traces the top lobe of an 8.
// Design makes this explicit: a figure-8 tilted ~18° around the center, with
// blips at the 8's four node positions. The sweep (unchanged from original)
// illuminates one lobe at a time — when frozen on top half it reads as the
// original scanner; the full rotation reveals the 8.

export function Daemon8Icon({ size = 80 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      width={size}
      height={size}
    >
      <defs>
        <linearGradient id="da-sweep-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#58A6FF" stopOpacity={0.4} />
          <stop offset="100%" stopColor="#58A6FF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="da-blip-green">
          <stop offset="0%" stopColor="#7EE787" stopOpacity={0.65} />
          <stop offset="100%" stopColor="#7EE787" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="da-blip-blue">
          <stop offset="0%" stopColor="#58A6FF" stopOpacity={0.6} />
          <stop offset="100%" stopColor="#58A6FF" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Hexagon — stays upright */}
      <path
        d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"
        fill="#0D1117"
        stroke="#58A6FF"
        strokeWidth={2}
      />

      {/* Tilted 8 — rotate 18° around center (50,50).
          Top lobe: center (50,36) r=13. Bottom lobe: center (50,64) r=13.
          Lobes touch at (50,50). Blips at top, right-of-top, left-of-bottom, bottom. */}
      <g transform="rotate(18, 50, 50)">
        {/* Top lobe */}
        <circle cx={50} cy={36} r={13} stroke="#58A6FF" strokeWidth={1} fill="none" opacity={0.48} />
        {/* Bottom lobe */}
        <circle cx={50} cy={64} r={13} stroke="#58A6FF" strokeWidth={1} fill="none" opacity={0.48} />

        {/* Waist tick at the crossing */}
        <line x1={44} y1={50} x2={56} y2={50} stroke="#58A6FF" strokeWidth={0.7} opacity={0.38} />

        {/* Blip — top of 8 */}
        <circle cx={50} cy={23} r={6} fill="url(#da-blip-green)" />
        <circle cx={50} cy={23} r={2.2} fill="#7EE787" />

        {/* Blip — right of top lobe */}
        <circle cx={63} cy={36} r={5.5} fill="url(#da-blip-blue)" />
        <circle cx={63} cy={36} r={2} fill="#58A6FF" />

        {/* Blip — left of bottom lobe */}
        <circle cx={37} cy={64} r={5} fill="url(#da-blip-green)" />
        <circle cx={37} cy={64} r={1.8} fill="#7EE787" />

        {/* Blip — bottom of 8 */}
        <circle cx={50} cy={77} r={5} fill="url(#da-blip-blue)" />
        <circle cx={50} cy={77} r={1.8} fill="#58A6FF" />

        {/* Lines from each blip converging to pinch */}
        <line x1={50} y1={23} x2={50} y2={50} stroke="#7EE787" strokeWidth={0.8} opacity={0.38} />
        <line x1={63} y1={36} x2={50} y2={50} stroke="#58A6FF" strokeWidth={0.8} opacity={0.3} />
        <line x1={37} y1={64} x2={50} y2={50} stroke="#7EE787" strokeWidth={0.8} opacity={0.3} />
        <line x1={50} y1={77} x2={50} y2={50} stroke="#58A6FF" strokeWidth={0.8} opacity={0.38} />
      </g>

      {/* Sweep — same as original, sweeps freely around center.
          Large radius (r≈32) so it washes over each lobe as it passes. */}
      <g style={{ transformOrigin: '50px 50px', animation: 'da-sweep 6s linear infinite' }}>
        <path d="M50,50 L72,28 A32,32 0 0,0 50,18 Z" fill="url(#da-sweep-grad)" />
      </g>

      {/* Center pinch dot */}
      <circle cx={50} cy={50} r={3} fill="#58A6FF" opacity={0.85} />
      <circle cx={50} cy={50} r={1.3} fill="#0D1117" />
    </svg>
  );
}

export function Daemon8Wordmark() {
  return (
    <span
      style={{
        fontFamily: 'var(--font-mono)',
        fontWeight: 700,
        fontSize: '1.75rem',
        letterSpacing: '0.1em',
        color: 'var(--da-text)',
      }}
    >
      DAEMON<span style={{ color: 'var(--da-blue)' }}>8</span>
    </span>
  );
}

export function Daemon8Lockup({ size = 48 }: { size?: number }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}>
      <Daemon8Icon size={size} />
      <Daemon8Wordmark />
    </div>
  );
}
