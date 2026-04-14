function ptOnCircle(angleDeg: number, r: number = 18.5) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: 20 + r * Math.cos(rad), y: 20 + r * Math.sin(rad) }
}

const CONN_R = 17.2
const conn0 = ptOnCircle(0, CONN_R)
const conn45 = ptOnCircle(45, CONN_R)
const conn135 = ptOnCircle(135, CONN_R)
const conn180 = ptOnCircle(180, CONN_R)
const conn225 = ptOnCircle(225, CONN_R)
const conn315 = ptOnCircle(315, CONN_R)

const LINE_R = 16.2
const line0 = ptOnCircle(0, LINE_R)
const line45 = ptOnCircle(45, LINE_R)
const line135 = ptOnCircle(135, LINE_R)
const line180 = ptOnCircle(180, LINE_R)
const line225 = ptOnCircle(225, LINE_R)
const line315 = ptOnCircle(315, LINE_R)

const svgContent = (
  <>
    <defs>
      <clipPath id="d8-inner-clip">
        <circle cx="20" cy="20" r="17.9" />
      </clipPath>
    </defs>

    <g clipPath="url(#d8-inner-clip)">
      <circle cx="20" cy="20" r="14" stroke="var(--d8-primary)" strokeWidth="0.2" fill="none" opacity="0.025" />
      <circle cx="20" cy="20" r="11.5" stroke="var(--d8-primary)" strokeWidth="0.2" fill="none" opacity="0.03" />
      <circle cx="20" cy="20" r="9.5" stroke="var(--d8-primary)" strokeWidth="0.25" fill="none" opacity="0.035" />
      <circle cx="20" cy="20" r="8" stroke="var(--d8-primary)" strokeWidth="0.25" fill="none" opacity="0.04" />
      <circle cx="20" cy="20" r="6.8" stroke="var(--d8-primary)" strokeWidth="0.3" fill="none" opacity="0.05" />
      <circle cx="20" cy="20" r="5.8" stroke="var(--d8-primary)" strokeWidth="0.3" fill="none" opacity="0.055" />
      <circle cx="20" cy="20" r="5" stroke="var(--d8-primary)" strokeWidth="0.35" fill="none" opacity="0.06" />
      <circle cx="20" cy="20" r="4" stroke="var(--d8-primary)" strokeWidth="0.45" fill="none" opacity="0.09" />

      <line x1={line225.x} y1={line225.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line315.x} y1={line315.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line135.x} y1={line135.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line45.x} y1={line45.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line180.x} y1={line180.y} x2="18" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.9" opacity="0.25" />
      <line x1={line0.x} y1={line0.y} x2="22" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.9" opacity="0.25" />

      {[conn45, conn135, conn225, conn315].map((p, i) => (
        <g key={`dc-${i}`}>
          <circle cx={p.x} cy={p.y} r="1.0" stroke="var(--muted-foreground)" strokeWidth="0.6" fill="none" opacity="0.25" />
          <circle cx={p.x} cy={p.y} r="0.6" fill="var(--muted-foreground)" opacity="0.12" />
          <circle cx={p.x} cy={p.y} r="0.35" fill="var(--muted-foreground)" opacity="0.5" />
        </g>
      ))}
      {[conn180, conn0].map((p, i) => (
        <g key={`hc-${i}`}>
          <circle cx={p.x} cy={p.y} r="1.3" stroke="var(--muted-foreground)" strokeWidth="0.7" fill="none" opacity="0.3" />
          <circle cx={p.x} cy={p.y} r="0.8" fill="var(--muted-foreground)" opacity="0.12" />
          <circle cx={p.x} cy={p.y} r="0.45" fill="var(--muted-foreground)" opacity="0.55" />
        </g>
      ))}

      <circle cx="20" cy="11.5" r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />
      <circle cx="20" cy="28.5" r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />

      <circle cx="20" cy="20" r="3.2" fill="var(--d8-primary)" opacity="0.05" />
      <circle cx="20" cy="20" r="2.5" fill="var(--d8-primary)" opacity="0.10" />
      <circle cx="20" cy="20" r="1.8" fill="var(--d8-primary)" opacity="0.18" />
      <circle cx="20" cy="20" r="1.3" fill="var(--d8-primary)" />
    </g>

    <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.85" />
  </>
)

export function Wordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'text-[18px]',
    md: 'text-[24px]',
    lg: 'text-[40px] md:text-[56px]',
  }

  return (
    <span className={`font-mono tracking-[-0.02em] ${sizes[size]} inline-flex items-center leading-none`}>
      <span className="text-d8-text relative z-10" style={{ fontWeight: 400 }}>DAEMON</span>
      <span
        className="relative inline-flex items-center justify-center"
        style={{
          width: '1.75em',
          height: '1.75em',
          marginLeft: '-0.01em',
        }}
      >
        <svg
          viewBox="0 0 40 40"
          className="absolute inset-0 w-full h-full z-0 text-d8-text"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {svgContent}
        </svg>
      </span>
    </span>
  )
}

export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContent}
    </svg>
  )
}
