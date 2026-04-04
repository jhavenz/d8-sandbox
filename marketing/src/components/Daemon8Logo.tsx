export function Daemon8Icon({ size = 80 }: { size?: number }) {
  const lemniscate = 'M50,50 C72,38 72,20 50,20 C28,20 28,38 50,50 C28,62 28,80 50,80 C72,80 72,62 50,50';
  const topLobe = 'M50,50 C72,38 72,20 50,20 C28,20 28,38 50,50';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      width={size}
      height={size}
    >
      <defs>
        <filter id="da-glow">
          <feGaussianBlur stdDeviation={2.5} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="da-blip-green">
          <stop offset="0%" stopColor="#7EE787" stopOpacity={0.6} />
          <stop offset="100%" stopColor="#7EE787" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="da-blip-blue">
          <stop offset="0%" stopColor="#58A6FF" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#58A6FF" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Hex border */}
      <path
        d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"
        fill="#0D1117"
        stroke="#58A6FF"
        strokeWidth={2}
      />

      {/* Full lemniscate -- dim base trace */}
      <path d={lemniscate} stroke="#58A6FF" strokeWidth={1} fill="none" opacity={0.18} />

      {/* Top lobe -- radar flare (brighter, glowing) */}
      <path d={topLobe} stroke="#58A6FF" strokeWidth={1.5} fill="none" opacity={0.6} filter="url(#da-glow)" />

      {/* Blip on top lobe apex */}
      <circle cx={50} cy={20} r={5} fill="url(#da-blip-green)" />
      <circle cx={50} cy={20} r={1.8} fill="#7EE787" />

      {/* Blip on bottom lobe, offset right */}
      <circle cx={64} cy={68} r={4.5} fill="url(#da-blip-blue)" />
      <circle cx={64} cy={68} r={1.6} fill="#58A6FF" />

      {/* Blip on top lobe, offset left */}
      <circle cx={33} cy={34} r={4} fill="url(#da-blip-green)" />
      <circle cx={33} cy={34} r={1.5} fill="#7EE787" />

      {/* Data trace from top apex to crossing */}
      <line x1={50} y1={20} x2={50} y2={50} stroke="#7EE787" strokeWidth={0.6} opacity={0.2} />

      {/* Center crossing dot */}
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
