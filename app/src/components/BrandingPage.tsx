import { useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Download } from 'lucide-react'

const CX = 20, CY = 20, R = 18.5

function bpPt(aDeg: number, r: number = R) {
  const rad = (aDeg * Math.PI) / 180
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) }
}

const CONN_R = 17.2
const bpConn0 = bpPt(0, CONN_R), bpConn45 = bpPt(45, CONN_R)
const bpConn135 = bpPt(135, CONN_R), bpConn180 = bpPt(180, CONN_R)
const bpConn225 = bpPt(225, CONN_R), bpConn315 = bpPt(315, CONN_R)
const bpLine0 = bpPt(0, 16.2), bpLine45 = bpPt(45, 16.2)
const bpLine135 = bpPt(135, 16.2), bpLine180 = bpPt(180, 16.2)
const bpLine225 = bpPt(225, 16.2), bpLine315 = bpPt(315, 16.2)

function LogoSVG({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="bp-inner-clip">
          <circle cx="20" cy="20" r="17.9" />
        </clipPath>
      </defs>
      <g clipPath="url(#bp-inner-clip)">
        <circle cx="20" cy="20" r="14" stroke={primaryColor} strokeWidth="0.2" fill="none" opacity="0.025" />
        <circle cx="20" cy="20" r="11.5" stroke={primaryColor} strokeWidth="0.2" fill="none" opacity="0.03" />
        <circle cx="20" cy="20" r="9.5" stroke={primaryColor} strokeWidth="0.25" fill="none" opacity="0.035" />
        <circle cx="20" cy="20" r="8" stroke={primaryColor} strokeWidth="0.25" fill="none" opacity="0.04" />
        <circle cx="20" cy="20" r="6.8" stroke={primaryColor} strokeWidth="0.3" fill="none" opacity="0.05" />
        <circle cx="20" cy="20" r="5.8" stroke={primaryColor} strokeWidth="0.3" fill="none" opacity="0.055" />
        <circle cx="20" cy="20" r="5" stroke={primaryColor} strokeWidth="0.35" fill="none" opacity="0.06" />
        <circle cx="20" cy="20" r="4" stroke={primaryColor} strokeWidth="0.45" fill="none" opacity="0.09" />
        <line x1={bpLine225.x} y1={bpLine225.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine315.x} y1={bpLine315.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine135.x} y1={bpLine135.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine45.x} y1={bpLine45.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine180.x} y1={bpLine180.y} x2="18" y2="20" stroke={mutedColor} strokeWidth="0.9" opacity="0.25" />
        <line x1={bpLine0.x} y1={bpLine0.y} x2="22" y2="20" stroke={mutedColor} strokeWidth="0.9" opacity="0.25" />
        {[bpConn45, bpConn135, bpConn225, bpConn315].map((p, i) => (
          <g key={`dc-${i}`}>
            <circle cx={p.x} cy={p.y} r="1.0" stroke={mutedColor} strokeWidth="0.6" fill="none" opacity="0.25" />
            <circle cx={p.x} cy={p.y} r="0.6" fill={mutedColor} opacity="0.12" />
            <circle cx={p.x} cy={p.y} r="0.35" fill={mutedColor} opacity="0.5" />
          </g>
        ))}
        {[bpConn180, bpConn0].map((p, i) => (
          <g key={`hc-${i}`}>
            <circle cx={p.x} cy={p.y} r="1.3" stroke={mutedColor} strokeWidth="0.7" fill="none" opacity="0.3" />
            <circle cx={p.x} cy={p.y} r="0.8" fill={mutedColor} opacity="0.12" />
            <circle cx={p.x} cy={p.y} r="0.45" fill={mutedColor} opacity="0.55" />
          </g>
        ))}
        <circle cx="20" cy="11.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
        <circle cx="20" cy="28.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
        <circle cx="20" cy="20" r="3.2" fill={primaryColor} opacity="0.05" />
        <circle cx="20" cy="20" r="2.5" fill={primaryColor} opacity="0.10" />
        <circle cx="20" cy="20" r="1.8" fill={primaryColor} opacity="0.18" />
        <circle cx="20" cy="20" r="1.3" fill={primaryColor} />
      </g>
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.85" />
    </svg>
  )
}

type VariantKind = 'integrated' | 'wordmark' | 'logomark' | 'lockup-stacked' | 'lockup-tagline' | 'favicon'
type ColorMode = 'color' | 'greyscale'

const PRIMARY_COLOR = '#6C9EF8'
const GREY_PRIMARY = '#A0A0A0'
const GREY_MUTED = '#707070'
const MUTED_COLOR = '#8B949E'

function LogoVariantFinal({ kind, colorMode, containerW, containerH, bg }: {
  kind: VariantKind
  colorMode: ColorMode
  containerW: number
  containerH: number
  bg: string
}) {
  const isColor = colorMode === 'color'
  const primary = isColor ? PRIMARY_COLOR : GREY_PRIMARY
  const muted = isColor ? MUTED_COLOR : GREY_MUTED
  const textColor = '#E2E8F0'
  const eightColor = isColor ? PRIMARY_COLOR : '#6B6B6B'

  const minDim = Math.min(containerW, containerH)
  const logoSize = Math.max(24, Math.min(minDim * 0.35, 120))
  const fontSize = Math.max(10, Math.min(minDim * 0.08, 36))

  return (
    <div
      className="flex items-center justify-center overflow-hidden shrink-0"
      style={{ width: containerW, height: containerH, backgroundColor: bg, borderRadius: 4 }}
    >
      {kind === 'logomark' && (
        <LogoSVG primaryColor={primary} mutedColor={muted} className="text-d8-text" style={{ width: logoSize * 1.5, height: logoSize * 1.5 }} />
      )}
      {kind === 'wordmark' && (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize, letterSpacing: '-0.02em', color: textColor }}>
          DAEMON<span style={{ color: eightColor }}>8</span>
        </span>
      )}
      {kind === 'integrated' && (
        <span className="inline-flex items-center" style={{ fontFamily: 'var(--font-mono)', fontSize, letterSpacing: '-0.02em', color: textColor }}>
          DAEMON
          <span className="relative inline-flex items-center justify-center" style={{ width: fontSize * 1.75, height: fontSize * 1.75, marginLeft: '-0.01em' }}>
            <LogoSVG primaryColor={primary} mutedColor={muted} className="absolute inset-0 w-full h-full text-d8-text" />
          </span>
        </span>
      )}
      {kind === 'lockup-stacked' && (
        <div className="flex flex-col items-center" style={{ gap: fontSize * 0.3 }}>
          <LogoSVG primaryColor={primary} mutedColor={muted} className="text-d8-text" style={{ width: logoSize, height: logoSize }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: fontSize * 0.7, letterSpacing: '-0.02em', color: textColor }}>
            DAEMON<span style={{ color: eightColor }}>8</span>
          </span>
        </div>
      )}
      {kind === 'lockup-tagline' && (
        <div className="flex flex-col items-center" style={{ gap: fontSize * 0.15 }}>
          <span className="inline-flex items-center" style={{ fontFamily: 'var(--font-mono)', fontSize, letterSpacing: '-0.02em', color: textColor }}>
            DAEMON
            <span className="relative inline-flex items-center justify-center" style={{ width: fontSize * 1.75, height: fontSize * 1.75, marginLeft: '-0.01em' }}>
              <LogoSVG primaryColor={primary} mutedColor={muted} className="absolute inset-0 w-full h-full text-d8-text" />
            </span>
          </span>
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: fontSize * 0.35, letterSpacing: '0.12em', color: isColor ? '#8B949E' : '#707070', textTransform: 'uppercase' as const }}>
            Multi-agent orchestration
          </span>
        </div>
      )}
      {kind === 'favicon' && (
        <LogoSVG primaryColor={primary} mutedColor={muted} className="text-d8-text" style={{ width: minDim * 0.75, height: minDim * 0.75 }} />
      )}
    </div>
  )
}

interface SocialSize {
  platform: string
  label: string
  w: number
  h: number
}

const SOCIAL_SIZES: SocialSize[] = [
  { platform: 'Facebook', label: 'Profile', w: 170, h: 170 },
  { platform: 'Facebook', label: 'Cover', w: 820, h: 312 },
  { platform: 'Facebook', label: 'Post', w: 1200, h: 630 },
  { platform: 'LinkedIn', label: 'Profile', w: 400, h: 400 },
  { platform: 'LinkedIn', label: 'Banner', w: 1584, h: 396 },
  { platform: 'LinkedIn', label: 'Post', w: 1200, h: 627 },
  { platform: 'X', label: 'Profile', w: 400, h: 400 },
  { platform: 'X', label: 'Header', w: 1500, h: 500 },
  { platform: 'X', label: 'Post', w: 1200, h: 675 },
  { platform: 'TikTok', label: 'Profile', w: 200, h: 200 },
  { platform: 'TikTok', label: 'Video Cover', w: 1080, h: 1920 },
  { platform: 'Instagram', label: 'Profile', w: 320, h: 320 },
  { platform: 'Instagram', label: 'Post', w: 1080, h: 1080 },
  { platform: 'Instagram', label: 'Story', w: 1080, h: 1920 },
]

const VARIANT_LABELS: Record<VariantKind, string> = {
  integrated: 'DAEMON + Watermark',
  wordmark: 'DAEMON8 (Text Only)',
  logomark: 'Watermark Only',
  'lockup-stacked': 'Stacked Lockup',
  'lockup-tagline': 'Integrated + Tagline',
  favicon: 'Favicon / App Icon',
}

const ALL_VARIANTS: VariantKind[] = ['integrated', 'wordmark', 'logomark', 'lockup-stacked', 'lockup-tagline', 'favicon']

const BG_DARK = '#0B1120'
const BG_LIGHT = '#FFFFFF'

function downloadAsset(ref: HTMLDivElement | null, filename: string, _w: number, _h: number) {
  if (!ref) return
  const svg = ref.querySelector('svg')
  if (!svg) return
  const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename + '.svg'
  a.click()
  URL.revokeObjectURL(url)
}

const MAX_PREVIEW_W = 320

function AssetCard({ kind, colorMode, size, bg }: {
  kind: VariantKind
  colorMode: ColorMode
  size: SocialSize
  bg: string
}) {
  const scale = Math.min(MAX_PREVIEW_W / size.w, 160 / size.h, 1)
  const displayW = size.w * scale
  const displayH = size.h * scale
  const ref = useRef<HTMLDivElement>(null)

  return (
    <div className="flex flex-col gap-2">
      <div
        className="border border-d8-border rounded overflow-hidden"
        style={{ width: displayW, height: displayH }}
      >
        <div ref={ref} style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: size.w, height: size.h }}>
          <LogoVariantFinal kind={kind} colorMode={colorMode} containerW={size.w} containerH={size.h} bg={bg} />
        </div>
      </div>
      <div className="flex items-center justify-between" style={{ width: displayW }}>
        <span className="text-[11px] text-d8-text-muted" style={{ fontFamily: 'var(--font-mono)' }}>
          {size.w}x{size.h}
        </span>
        <button
          onClick={() => downloadAsset(ref.current, `daemon8-${kind}-${colorMode}-${size.platform.toLowerCase()}-${size.label.toLowerCase().replace(/\s/g, '-')}`, size.w, size.h)}
          className="text-d8-text-muted hover:text-d8-primary transition-colors"
          title="Download SVG"
        >
          <Download size={12} />
        </button>
      </div>
    </div>
  )
}

export function BrandingPage() {
  const platforms = ['Facebook', 'LinkedIn', 'X', 'TikTok', 'Instagram'] as const

  return (
    <div className="min-h-screen text-d8-text" style={{ minWidth: 1200 }}>
      <div className="border-b border-d8-border px-8 py-5 flex items-center gap-4">
        <Link to="/" className="text-d8-text-muted hover:text-d8-text transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h2 className="text-[22px]">Daemon8 Branding Kit</h2>
          <p className="text-[13px] text-d8-text-muted mt-0.5">
            Logo variations across all social media platforms — color &amp; greyscale, dark &amp; light backgrounds
          </p>
        </div>
      </div>

      <div className="px-8 py-10 space-y-16">
        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Color Palette</h3>
          <div className="flex gap-4 flex-wrap">
            {[
              { name: 'Brand Blue', hex: '#6C9EF8', cssVar: '--d8-primary' },
              { name: 'Background', hex: '#0B1120', cssVar: '--d8-bg' },
              { name: 'Text', hex: '#E2E8F0', cssVar: '--d8-text' },
              { name: 'Muted', hex: '#8B949E', cssVar: '--d8-text-muted' },
              { name: 'Surface 1', hex: '#111827', cssVar: '--d8-surface-1' },
              { name: 'Surface 2', hex: '#1A2332', cssVar: '--d8-surface-2' },
            ].map((c) => (
              <div key={c.cssVar} className="flex items-center gap-3 px-4 py-3 border border-d8-border rounded-[4px] bg-d8-surface-1 min-w-[180px]">
                <div className="w-8 h-8 rounded-[3px] shrink-0" style={{ backgroundColor: c.hex }} />
                <div>
                  <div className="text-[13px] text-d8-text">{c.name}</div>
                  <div className="text-[11px] text-d8-text-muted" style={{ fontFamily: 'var(--font-mono)' }}>{c.hex}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Typography</h3>
          <div className="flex gap-8">
            {[
              { name: 'Headlines', family: 'var(--font-serif)', sample: 'Cormorant Garamond' },
              { name: 'Body', family: 'var(--font-sans)', sample: 'DM Sans' },
              { name: 'Code / Logo', family: 'var(--font-mono)', sample: 'Inconsolata' },
            ].map((t) => (
              <div key={t.name} className="px-5 py-4 border border-d8-border rounded-[4px] bg-d8-surface-1 min-w-[200px]">
                <div className="text-[11px] text-d8-text-muted tracking-[0.08em] uppercase mb-2" style={{ fontFamily: 'var(--font-mono)' }}>{t.name}</div>
                <div className="text-[20px] text-d8-text" style={{ fontFamily: t.family }}>{t.sample}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Logo Variants</h3>
          <div className="grid grid-cols-3 gap-6">
            {ALL_VARIANTS.map((kind) => (
              <div key={kind} className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-d8-border">
                  <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>
                    {VARIANT_LABELS[kind]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-px bg-d8-border">
                  {(['Color / Dark', 'Color / Light', 'Greyscale / Dark', 'Greyscale / Light'] as const).map((label, i) => {
                    const colorMode: ColorMode = i < 2 ? 'color' : 'greyscale'
                    const bg = i % 2 === 0 ? BG_DARK : BG_LIGHT
                    return (
                      <div key={label} className="bg-d8-surface-1 p-2 flex flex-col items-center gap-1">
                        <span className="text-[10px] text-d8-text-muted/60" style={{ fontFamily: 'var(--font-mono)' }}>{label}</span>
                        <LogoVariantFinal kind={kind} colorMode={colorMode} containerW={200} containerH={100} bg={bg} />
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Version History</h3>
          <div className="grid grid-cols-3 gap-6 max-w-[1000px]">
            <div className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
                <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>v5 — Current</span>
                <span className="text-[10px] text-d8-primary border border-d8-primary/30 rounded px-1.5 py-0.5" style={{ fontFamily: 'var(--font-mono)' }}>Active</span>
              </div>
              <div className="p-6 flex flex-col items-center gap-4">
                <LogoSVG className="text-d8-text" style={{ width: 120, height: 120 }} />
                <p className="text-[11px] text-d8-text-muted/70 text-center max-w-[240px]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Extended from v1. Horizontal arms and X-shaped diagonals reach from hub to outer circle with secondary muted styling. Blue "8" circles remain prominent.
                </p>
              </div>
            </div>
          </div>
        </section>

        {platforms.map((platform) => {
          const sizes = SOCIAL_SIZES.filter((s) => s.platform === platform)
          return (
            <section key={platform}>
              <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-2" style={{ fontFamily: 'var(--font-mono)' }}>{platform}</h3>
              <p className="text-[13px] text-d8-text-muted/60 mb-5">
                {sizes.map((s) => `${s.label} (${s.w}x${s.h})`).join(' \u00b7 ')}
              </p>
              {ALL_VARIANTS.map((kind) => (
                <div key={kind} className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-[12px] text-d8-text tracking-[0.04em]" style={{ fontFamily: 'var(--font-mono)' }}>
                      {VARIANT_LABELS[kind]}
                    </span>
                  </div>
                  <div className="mb-1">
                    <span className="text-[10px] text-d8-text-muted/60 tracking-[0.06em] uppercase" style={{ fontFamily: 'var(--font-mono)' }}>Color</span>
                  </div>
                  <div className="flex gap-4 items-end flex-wrap mb-4">
                    {sizes.map((size) => (
                      <AssetCard key={`${size.label}-color`} kind={kind} colorMode="color" size={size} bg={BG_DARK} />
                    ))}
                  </div>
                  <div className="mb-1">
                    <span className="text-[10px] text-d8-text-muted/60 tracking-[0.06em] uppercase" style={{ fontFamily: 'var(--font-mono)' }}>Greyscale</span>
                  </div>
                  <div className="flex gap-4 items-end flex-wrap mb-4">
                    {sizes.map((size) => (
                      <AssetCard key={`${size.label}-grey`} kind={kind} colorMode="greyscale" size={size} bg={BG_DARK} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )
        })}

        <section className="border border-d8-border rounded-[6px] bg-d8-surface-1 p-6 max-w-[800px]">
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-4" style={{ fontFamily: 'var(--font-mono)' }}>Usage Guidelines</h3>
          <div className="space-y-3 text-[14px] text-d8-text/80" style={{ fontFamily: 'var(--font-sans)' }}>
            {[
              'Always maintain clear space around the logo equal to the height of the "D" in DAEMON.',
              'Use the color variant on dark backgrounds (#0B1120 or darker). On light backgrounds, the text color should be inverted to dark.',
              'The greyscale variant should be used in contexts where color is unavailable or in co-branding scenarios.',
              'Do not rotate, skew, add drop shadows, or apply gradients to the logo.',
              'The "DAEMON + Watermark" integrated form is the primary brand mark. Use "DAEMON8" text-only where the watermark is too small to render clearly.',
              'For profile pictures / avatars, prefer the "Watermark Only" or "Favicon" variants.',
            ].map((text, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-d8-primary shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
