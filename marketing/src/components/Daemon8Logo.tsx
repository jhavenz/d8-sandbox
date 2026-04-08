export function Daemon8Icon({ size = 80 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      fill="none"
      width={size}
      height={size}
    >
      <defs>
        <mask id="da-eight-mask">
          <rect width="100%" height="100%" fill="white" />
          <circle cx={100} cy={77} r={12} fill="black" />
          <circle cx={100} cy={123} r={12} fill="black" />
        </mask>
      </defs>
      <g mask="url(#da-eight-mask)">
        <circle cx={100} cy={77} r={26} fill="#1F2937" />
        <circle cx={100} cy={123} r={26} fill="#1F2937" />
      </g>
      <line x1={100} y1={40} x2={100} y2={160} stroke="#7EE787" strokeWidth={1.5} strokeDasharray="4 4" />
      <line x1={20} y1={100} x2={180} y2={100} stroke="#7EE787" strokeWidth={1.5} strokeDasharray="4 4" />
      <circle cx={100} cy={100} r={60} fill="none" stroke="#58A6FF" strokeWidth={1.5} />
    </svg>
  );
}

export function Daemon8Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span
      style={{
        fontFamily: "'Roboto Mono', var(--font-mono), monospace",
        fontWeight: 700,
        fontSize: `${size}px`,
        letterSpacing: '0.08em',
        color: 'var(--da-text)',
        lineHeight: 1,
      }}
    >
      DAEMON<span style={{ color: 'var(--da-blue)' }}>8</span>
    </span>
  );
}

export function Daemon8Lockup({ size = 48 }: { size?: number }) {
  const wordmarkSize = Math.round(size * 0.72);
  const gap = Math.round(size * 0.22);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: `${gap}px` }}>
      <Daemon8Icon size={size} />
      <Daemon8Wordmark size={wordmarkSize} />
    </div>
  );
}
