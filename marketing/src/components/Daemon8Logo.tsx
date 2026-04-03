// Icon concept: figure-8 formed by two lobe circles touching at center pinch (50,50).
// Top lobe: center (50,35) r=15. Bottom lobe: center (50,65) r=15.
// Scanner sweep rotates from the pinch. Blips at cardinal points of the 8.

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
        <linearGradient id="da-sweep-grad" x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#58A6FF" stopOpacity={0.55} />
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

      {/* Hexagon border */}
      <path
        d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"
        fill="#0D1117"
        stroke="#58A6FF"
        strokeWidth={2}
      />

      {/* Figure-8: top lobe (center 50,35 r=15) */}
      <circle cx={50} cy={35} r={15} stroke="#58A6FF" strokeWidth={1} fill="none" opacity={0.5} />
      {/* Figure-8: bottom lobe (center 50,65 r=15) — touches top lobe at y=50 */}
      <circle cx={50} cy={65} r={15} stroke="#58A6FF" strokeWidth={1} fill="none" opacity={0.5} />

      {/* Waist tick — marks the pinch where the 8 crosses */}
      <line x1={43} y1={50} x2={57} y2={50} stroke="#58A6FF" strokeWidth={0.8} opacity={0.35} />

      {/* Sweep: rotates from pinch center (50,50), r=17, ~40° arc into top lobe */}
      <g style={{ transformOrigin: '50px 50px', animation: 'da-sweep 6s linear infinite' }}>
        <path d="M50,50 L50,33 A17,17 0 0,1 60.9,36.5 Z" fill="url(#da-sweep-grad)" />
      </g>

      {/* Pinch center dot */}
      <circle cx={50} cy={50} r={2.8} fill="#58A6FF" opacity={0.9} />
      <circle cx={50} cy={50} r={1.2} fill="#0D1117" />

      {/* Blip — top of 8 (green) */}
      <circle cx={50} cy={20} r={6} fill="url(#da-blip-green)" />
      <circle cx={50} cy={20} r={2.2} fill="#7EE787" />

      {/* Blip — right of top lobe (blue) */}
      <circle cx={65} cy={35} r={6} fill="url(#da-blip-blue)" />
      <circle cx={65} cy={35} r={2.2} fill="#58A6FF" />

      {/* Blip — left of bottom lobe (green) */}
      <circle cx={35} cy={65} r={5} fill="url(#da-blip-green)" />
      <circle cx={35} cy={65} r={1.8} fill="#7EE787" />

      {/* Blip — bottom of 8 (blue) */}
      <circle cx={50} cy={80} r={5} fill="url(#da-blip-blue)" />
      <circle cx={50} cy={80} r={1.8} fill="#58A6FF" />

      {/* Connection lines from each blip to pinch center */}
      <line x1={50} y1={20} x2={50} y2={50} stroke="#7EE787" strokeWidth={0.8} opacity={0.35} />
      <line x1={65} y1={35} x2={50} y2={50} stroke="#58A6FF" strokeWidth={0.8} opacity={0.3} />
      <line x1={35} y1={65} x2={50} y2={50} stroke="#7EE787" strokeWidth={0.8} opacity={0.3} />
      <line x1={50} y1={80} x2={50} y2={50} stroke="#58A6FF" strokeWidth={0.8} opacity={0.35} />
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
