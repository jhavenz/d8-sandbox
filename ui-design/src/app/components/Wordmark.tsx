/* ──────────────────────────────────────────────
   v4 — Hemisphere arcs with fold-in curves
   ────────────────────────────────────────────── */

// Outer ring radius
const R = 18.5;
// Center
const CX = 20, CY = 20;

function ptOnCircle(angleDeg: number, r: number = 18.5) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: 20 + r * Math.cos(rad), y: 20 + r * Math.sin(rad) };
}

// Arc helper: SVG arc path from angle a1 to a2 (degrees), going clockwise
function arcPath(a1Deg: number, a2Deg: number, r: number): string {
  const a1 = (a1Deg * Math.PI) / 180;
  const a2 = (a2Deg * Math.PI) / 180;
  const x1 = CX + r * Math.cos(a1);
  const y1 = CY + r * Math.sin(a1);
  const x2 = CX + r * Math.cos(a2);
  const y2 = CY + r * Math.sin(a2);
  const sweep = a2Deg - a1Deg;
  const largeArc = Math.abs(sweep) > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

function foldPath(arcEndX: number, arcEndY: number, armX: number, armY: number): string {
  const cpX = armX + (arcEndX - armX) * 0.5;
  const cpY = armY;
  return `M ${arcEndX} ${arcEndY} Q ${cpX} ${cpY} ${armX} ${armY}`;
}

const GAP = 15;
const topArcD = arcPath(180 + GAP, 360 - GAP, R);
const botArcD = arcPath(0 + GAP, 180 - GAP, R);
const topLeft = ptOnCircle(180 + GAP, R);
const topRight = ptOnCircle(360 - GAP, R);
const botRight = ptOnCircle(0 + GAP, R);
const botLeft = ptOnCircle(180 - GAP, R);
const armLeft = { x: CX - R + 1.5, y: CY };
const armRight = { x: CX + R - 1.5, y: CY };
const foldTopLeftD = foldPath(topLeft.x, topLeft.y, armLeft.x, armLeft.y);
const foldTopRightD = foldPath(topRight.x, topRight.y, armRight.x, armRight.y);
const foldBotRightD = foldPath(botRight.x, botRight.y, armRight.x, armRight.y);
const foldBotLeftD = foldPath(botLeft.x, botLeft.y, armLeft.x, armLeft.y);

const svgContentV4 = (
  <>
    <path d={topArcD} stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.45" strokeLinecap="round" />
    <path d={botArcD} stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.45" strokeLinecap="round" />
    <path d={foldTopLeftD} stroke="currentColor" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
    <path d={foldTopRightD} stroke="currentColor" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
    <path d={foldBotLeftD} stroke="currentColor" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
    <path d={foldBotRightD} stroke="currentColor" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
    <line x1={armLeft.x} y1={CY} x2={CX - 2} y2={CY} stroke="currentColor" strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
    <line x1={armRight.x} y1={CY} x2={CX + 2} y2={CY} stroke="currentColor" strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
    <line x1={CX} y1={CY - 2} x2={CX} y2={CY - 8.5 + 6} stroke="var(--d8-primary)" strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />
    <line x1={CX} y1={CY + 2} x2={CX} y2={CY + 8.5 - 6} stroke="var(--d8-primary)" strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />
    <circle cx={CX} cy={CY - 8.5} r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />
    <circle cx={CX} cy={CY + 8.5} r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />
    <circle cx={CX} cy={CY} r="2" fill="var(--d8-primary)" opacity="0.15" />
    <circle cx={CX} cy={CY} r="1.5" fill="var(--d8-primary)" />
  </>
);

/* ──────────────────────────────────────────────
   v5 — Current / Active

   Based on v1, extended:
   • Outer circle (solid)
   • Horizontal arms stretched from hub to outer circle
     with small circles at the ring intersection
   • X-shaped diagonal arms from hub to outer circle
     with small circles at each corner
   • All connectors are secondary (muted, lighter weight)
   • Blue "8" circles remain the dominant visual element
   • Vertical connectors + central focal point
   ────────────────────────────────────────────── */

// Connection point positions — centers at r=17.2 (inside ring inner edge ~17.9)
const CONN_R = 17.2;
const conn0   = ptOnCircle(0, CONN_R);    // right
const conn45  = ptOnCircle(45, CONN_R);
const conn135 = ptOnCircle(135, CONN_R);
const conn180 = ptOnCircle(180, CONN_R);  // left
const conn225 = ptOnCircle(225, CONN_R);
const conn315 = ptOnCircle(315, CONN_R);

// Line endpoints — stop at the connection ring edge (r=CONN_R - 1.0)
const LINE_R = 16.2;
const line0   = ptOnCircle(0, LINE_R);
const line45  = ptOnCircle(45, LINE_R);
const line135 = ptOnCircle(135, LINE_R);
const line180 = ptOnCircle(180, LINE_R);
const line225 = ptOnCircle(225, LINE_R);
const line315 = ptOnCircle(315, LINE_R);

const svgContent = (
  <>
    {/* ─── ClipPath: nothing renders outside the outer ring's inner edge ─── */}
    <defs>
      <clipPath id="d8-inner-clip">
        <circle cx="20" cy="20" r="17.9" />
      </clipPath>
    </defs>

    {/* ─── Layer 1: All interior elements, clipped to inner ring ─── */}
    <g clipPath="url(#d8-inner-clip)">

      {/* Central focal point — resonance rings (behind everything) */}
      <circle cx="20" cy="20" r="14" stroke="var(--d8-primary)" strokeWidth="0.2" fill="none" opacity="0.025" />
      <circle cx="20" cy="20" r="11.5" stroke="var(--d8-primary)" strokeWidth="0.2" fill="none" opacity="0.03" />
      <circle cx="20" cy="20" r="9.5" stroke="var(--d8-primary)" strokeWidth="0.25" fill="none" opacity="0.035" />
      <circle cx="20" cy="20" r="8" stroke="var(--d8-primary)" strokeWidth="0.25" fill="none" opacity="0.04" />
      <circle cx="20" cy="20" r="6.8" stroke="var(--d8-primary)" strokeWidth="0.3" fill="none" opacity="0.05" />
      <circle cx="20" cy="20" r="5.8" stroke="var(--d8-primary)" strokeWidth="0.3" fill="none" opacity="0.055" />
      <circle cx="20" cy="20" r="5" stroke="var(--d8-primary)" strokeWidth="0.35" fill="none" opacity="0.06" />
      <circle cx="20" cy="20" r="4" stroke="var(--d8-primary)" strokeWidth="0.45" fill="none" opacity="0.09" />

      {/* Connector lines — muted, secondary */}
      <line x1={line225.x} y1={line225.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line315.x} y1={line315.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line135.x} y1={line135.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line45.x} y1={line45.y} x2="20" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.18" />
      <line x1={line180.x} y1={line180.y} x2="18" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.9" opacity="0.25" />
      <line x1={line0.x} y1={line0.y} x2="22" y2="20" stroke="var(--muted-foreground)" strokeWidth="0.9" opacity="0.25" />

      {/* Connection points — mini focal points at each plug-in site */}
      {/* Diagonal connections */}
      {[conn45, conn135, conn225, conn315].map((p, i) => (
        <g key={`dc-${i}`}>
          <circle cx={p.x} cy={p.y} r="1.0" stroke="var(--muted-foreground)" strokeWidth="0.6" fill="none" opacity="0.25" />
          <circle cx={p.x} cy={p.y} r="0.6" fill="var(--muted-foreground)" opacity="0.12" />
          <circle cx={p.x} cy={p.y} r="0.35" fill="var(--muted-foreground)" opacity="0.5" />
        </g>
      ))}
      {/* Horizontal connections (slightly larger) */}
      {[conn180, conn0].map((p, i) => (
        <g key={`hc-${i}`}>
          <circle cx={p.x} cy={p.y} r="1.3" stroke="var(--muted-foreground)" strokeWidth="0.7" fill="none" opacity="0.3" />
          <circle cx={p.x} cy={p.y} r="0.8" fill="var(--muted-foreground)" opacity="0.12" />
          <circle cx={p.x} cy={p.y} r="0.45" fill="var(--muted-foreground)" opacity="0.55" />
        </g>
      ))}

      {/* ─── Primary elements ─── */}

      {/* The "8" — prominent blue circles */}
      <circle cx="20" cy="11.5" r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />
      <circle cx="20" cy="28.5" r="6" stroke="var(--d8-primary)" strokeWidth="1.5" fill="none" />

      {/* Central focal point — core */}
      <circle cx="20" cy="20" r="3.2" fill="var(--d8-primary)" opacity="0.05" />
      <circle cx="20" cy="20" r="2.5" fill="var(--d8-primary)" opacity="0.10" />
      <circle cx="20" cy="20" r="1.8" fill="var(--d8-primary)" opacity="0.18" />
      <circle cx="20" cy="20" r="1.3" fill="var(--d8-primary)" />
    </g>

    {/* ─── Layer 2: Outer circle — on top, fully opaque ring ─── */}
    <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.85" />
  </>
);

export function Wordmark({ size = 'md', integrated = false }: { size?: 'sm' | 'md' | 'lg'; integrated?: boolean }) {
  const sizes = {
    sm: 'text-[18px]',
    md: 'text-[24px]',
    lg: 'text-[40px] md:text-[56px]',
  };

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
  );
}

export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${className}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContent}
    </svg>
  );
}

export function LogoMarkV4({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${className}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContentV4}
    </svg>
  );
}

export function LogoMarkV3({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${className}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContentV3}
    </svg>
  );
}

export function LogoMarkV2({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${className}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContentV2}
    </svg>
  );
}

export function LogoMarkV1({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${className}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {svgContentV1}
    </svg>
  );
}