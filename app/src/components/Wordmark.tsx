import { useId } from 'react'

const rings = [
  { rx: 14.0, ry: 4.33, sw: 0.09, op: 0.05 },
  { rx: 12.5, ry: 3.86, sw: 0.13, op: 0.09 },
  { rx: 11.0, ry: 3.40, sw: 0.18, op: 0.15 },
  { rx:  9.5, ry: 2.94, sw: 0.27, op: 0.23 },
  { rx:  8.5, ry: 2.63, sw: 0.40, op: 0.33 },
  { rx:  7.7, ry: 2.38, sw: 0.62, op: 0.47 },
  { rx:  7.3, ry: 2.26, sw: 0.92, op: 0.63 },
  { rx:  7.0, ry: 2.16, sw: 1.40, op: 0.80 },
]

function D8MarkContent({ clipId, primary = 'var(--d8-primary)', muted = 'currentColor', bg = 'var(--d8-bg, #0B1120)' }: {
  clipId: string
  primary?: string
  muted?: string
  bg?: string
}) {
  return (
    <>
      <defs><clipPath id={clipId}><circle cx="20" cy="20" r="17.9" /></clipPath></defs>
      <line x1="20"   y1="6.2"  x2="20"   y2="-2.0" stroke={primary} strokeWidth="0.40" opacity="0.30" strokeLinecap="round"/>
      <line x1="19.3" y1="6.4"  x2="17.7" y2="-2.0" stroke={primary} strokeWidth="0.13" opacity="0.16" strokeLinecap="round"/>
      <line x1="20.7" y1="6.4"  x2="22.3" y2="-2.0" stroke={primary} strokeWidth="0.13" opacity="0.16" strokeLinecap="round"/>
      <line x1="20"   y1="33.8" x2="20"   y2="42.0" stroke={primary} strokeWidth="0.40" opacity="0.30" strokeLinecap="round"/>
      <line x1="19.3" y1="33.6" x2="17.7" y2="42.0" stroke={primary} strokeWidth="0.13" opacity="0.16" strokeLinecap="round"/>
      <line x1="20.7" y1="33.6" x2="22.3" y2="42.0" stroke={primary} strokeWidth="0.13" opacity="0.16" strokeLinecap="round"/>
      <g clipPath={`url(#${clipId})`}>
        <g transform="rotate(-12, 20, 12.5)">
          {rings.map((r, i) => (
            <ellipse key={`u${i}`} cx="20" cy="12.5" rx={r.rx} ry={r.ry}
              stroke={primary} strokeWidth={r.sw} fill="none" opacity={r.op}/>
          ))}
        </g>
        <circle cx="20" cy="12.5" r="6.5" fill={bg}/>
        <circle cx="20" cy="12.5" r="6.5" stroke={primary} strokeWidth="1.6" fill="none" opacity="0.96"/>
        <circle cx="20" cy="12.5" r="5.9" fill={bg}/>
        <g transform="rotate(12, 20, 27.5)">
          {rings.map((r, i) => (
            <ellipse key={`l${i}`} cx="20" cy="27.5" rx={r.rx} ry={r.ry}
              stroke={primary} strokeWidth={r.sw} fill="none" opacity={r.op}/>
          ))}
        </g>
        <circle cx="20" cy="27.5" r="6.5" fill={bg}/>
        <circle cx="20" cy="27.5" r="6.5" stroke={primary} strokeWidth="1.6" fill="none" opacity="0.96"/>
        <circle cx="20" cy="27.5" r="5.9" fill={bg}/>
        <line x1="20" y1="19.1" x2="20" y2="20.9" stroke={primary} strokeWidth="0.28" opacity="0.18" strokeLinecap="round"/>
      </g>
      <circle cx="20" cy="20" r="18.5" stroke={muted} strokeWidth="0.9" fill="none" opacity="0.35"/>
    </>
  )
}

export function Wordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const uid = useId().replace(/:/g, '')
  const clipId = `wm-clip-${uid}`

  const sizes = {
    sm: 'text-[18px]',
    md: 'text-[24px]',
    lg: 'text-[40px] md:text-[56px]',
  }

  return (
    <span className={`font-mono tracking-[-0.02em] ${sizes[size]} inline-flex items-center leading-none`}>
      <span className="text-d8-text relative z-10" style={{ fontWeight: 400 }}>daemon</span>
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
          className="absolute inset-0 w-full h-full z-0"
          fill="none"
          overflow="visible"
          xmlns="http://www.w3.org/2000/svg"
        >
          <D8MarkContent clipId={clipId} />
        </svg>
      </span>
    </span>
  )
}

export function LogoMark({ className = '', primary, muted, bg }: {
  className?: string
  primary?: string
  muted?: string
  bg?: string
}) {
  const uid = useId().replace(/:/g, '')
  const clipId = `lm-clip-${uid}`

  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <D8MarkContent clipId={clipId} primary={primary} muted={muted} bg={bg} />
    </svg>
  )
}
