import { useRef } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Download } from 'lucide-react';

/* ──────────────────────────────────────────────
   SVG Logo v5 — Based on v1 extended: outer circle,
   stretched arms + X diagonals, prominent blue 8
   ────────────────────────────────────────────── */

const CX = 20, CY = 20, R = 18.5;

function bpPt(aDeg: number, r: number = R) {
  const rad = (aDeg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

// Connection point positions — inside ring inner edge (~17.9)
const CONN_R = 17.2;
const bpConn0   = bpPt(0, CONN_R), bpConn45  = bpPt(45, CONN_R);
const bpConn135 = bpPt(135, CONN_R), bpConn180 = bpPt(180, CONN_R);
const bpConn225 = bpPt(225, CONN_R), bpConn315 = bpPt(315, CONN_R);
const bpLine0   = bpPt(0, 16.2), bpLine45  = bpPt(45, 16.2);
const bpLine135 = bpPt(135, 16.2), bpLine180 = bpPt(180, 16.2);
const bpLine225 = bpPt(225, 16.2), bpLine315 = bpPt(315, 16.2);

function LogoSVG({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="bp-inner-clip">
          <circle cx="20" cy="20" r="17.9" />
        </clipPath>
      </defs>
      <g clipPath="url(#bp-inner-clip)">
        {/* Central focal point — resonance rings (behind everything) */}
        <circle cx="20" cy="20" r="14" stroke={primaryColor} strokeWidth="0.2" fill="none" opacity="0.025" />
        <circle cx="20" cy="20" r="11.5" stroke={primaryColor} strokeWidth="0.2" fill="none" opacity="0.03" />
        <circle cx="20" cy="20" r="9.5" stroke={primaryColor} strokeWidth="0.25" fill="none" opacity="0.035" />
        <circle cx="20" cy="20" r="8" stroke={primaryColor} strokeWidth="0.25" fill="none" opacity="0.04" />
        <circle cx="20" cy="20" r="6.8" stroke={primaryColor} strokeWidth="0.3" fill="none" opacity="0.05" />
        <circle cx="20" cy="20" r="5.8" stroke={primaryColor} strokeWidth="0.3" fill="none" opacity="0.055" />
        <circle cx="20" cy="20" r="5" stroke={primaryColor} strokeWidth="0.35" fill="none" opacity="0.06" />
        <circle cx="20" cy="20" r="4" stroke={primaryColor} strokeWidth="0.45" fill="none" opacity="0.09" />

        {/* Connector lines */}
        <line x1={bpLine225.x} y1={bpLine225.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine315.x} y1={bpLine315.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine135.x} y1={bpLine135.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine45.x} y1={bpLine45.y} x2="20" y2="20" stroke={mutedColor} strokeWidth="0.7" opacity="0.18" />
        <line x1={bpLine180.x} y1={bpLine180.y} x2="18" y2="20" stroke={mutedColor} strokeWidth="0.9" opacity="0.25" />
        <line x1={bpLine0.x} y1={bpLine0.y} x2="22" y2="20" stroke={mutedColor} strokeWidth="0.9" opacity="0.25" />
        {/* Diagonal connection points */}
        {[bpConn45, bpConn135, bpConn225, bpConn315].map((p, i) => (
          <g key={`dc-${i}`}>
            <circle cx={p.x} cy={p.y} r="1.0" stroke={mutedColor} strokeWidth="0.6" fill="none" opacity="0.25" />
            <circle cx={p.x} cy={p.y} r="0.6" fill={mutedColor} opacity="0.12" />
            <circle cx={p.x} cy={p.y} r="0.35" fill={mutedColor} opacity="0.5" />
          </g>
        ))}
        {/* Horizontal connection points */}
        {[bpConn180, bpConn0].map((p, i) => (
          <g key={`hc-${i}`}>
            <circle cx={p.x} cy={p.y} r="1.3" stroke={mutedColor} strokeWidth="0.7" fill="none" opacity="0.3" />
            <circle cx={p.x} cy={p.y} r="0.8" fill={mutedColor} opacity="0.12" />
            <circle cx={p.x} cy={p.y} r="0.45" fill={mutedColor} opacity="0.55" />
          </g>
        ))}
        {/* Primary elements */}
        <circle cx="20" cy="11.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
        <circle cx="20" cy="28.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
        {/* Central focal point — core */}
        <circle cx="20" cy="20" r="3.2" fill={primaryColor} opacity="0.05" />
        <circle cx="20" cy="20" r="2.5" fill={primaryColor} opacity="0.10" />
        <circle cx="20" cy="20" r="1.8" fill={primaryColor} opacity="0.18" />
        <circle cx="20" cy="20" r="1.3" fill={primaryColor} />
      </g>
      {/* Outer circle — on top */}
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.85" />
    </svg>
  );
}

/* ── v4 logo ── */
function bpArcPath(a1Deg: number, a2Deg: number, r: number): string {
  const a1 = (a1Deg * Math.PI) / 180, a2 = (a2Deg * Math.PI) / 180;
  const x1 = CX + r * Math.cos(a1), y1 = CY + r * Math.sin(a1);
  const x2 = CX + r * Math.cos(a2), y2 = CY + r * Math.sin(a2);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${Math.abs(a2Deg - a1Deg) > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}
function bpFoldPath(ax: number, ay: number, armX: number, armY: number): string {
  return `M ${ax} ${ay} Q ${armX + (ax - armX) * 0.5} ${armY} ${armX} ${armY}`;
}
const bpGAP = 15;
const bpTopArc = bpArcPath(180 + bpGAP, 360 - bpGAP, R);
const bpBotArc = bpArcPath(0 + bpGAP, 180 - bpGAP, R);
const bpTL = bpPt(180 + bpGAP), bpTR = bpPt(360 - bpGAP);
const bpBR = bpPt(0 + bpGAP), bpBL = bpPt(180 - bpGAP);
const bpArmL = { x: CX - R + 1.5, y: CY }, bpArmR = { x: CX + R - 1.5, y: CY };
const bpFTL = bpFoldPath(bpTL.x, bpTL.y, bpArmL.x, bpArmL.y);
const bpFTR = bpFoldPath(bpTR.x, bpTR.y, bpArmR.x, bpArmR.y);
const bpFBR = bpFoldPath(bpBR.x, bpBR.y, bpArmR.x, bpArmR.y);
const bpFBL = bpFoldPath(bpBL.x, bpBL.y, bpArmL.x, bpArmL.y);

function LogoSVGV4({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d={bpTopArc} stroke={mutedColor} strokeWidth="1.2" fill="none" opacity="0.45" strokeLinecap="round" />
      <path d={bpBotArc} stroke={mutedColor} strokeWidth="1.2" fill="none" opacity="0.45" strokeLinecap="round" />
      <path d={bpFTL} stroke={mutedColor} strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
      <path d={bpFTR} stroke={mutedColor} strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
      <path d={bpFBL} stroke={mutedColor} strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
      <path d={bpFBR} stroke={mutedColor} strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
      <line x1={bpArmL.x} y1={CY} x2={CX - 2} y2={CY} stroke={mutedColor} strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
      <line x1={bpArmR.x} y1={CY} x2={CX + 2} y2={CY} stroke={mutedColor} strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
      <line x1={CX} y1={CY - 2} x2={CX} y2={CY - 2.5} stroke={primaryColor} strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />
      <line x1={CX} y1={CY + 2} x2={CX} y2={CY + 2.5} stroke={primaryColor} strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />
      <circle cx={CX} cy={CY - 8.5} r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
      <circle cx={CX} cy={CY + 8.5} r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
      <circle cx={CX} cy={CY} r="2" fill={primaryColor} opacity="0.15" />
      <circle cx={CX} cy={CY} r="1.5" fill={primaryColor} />
    </svg>
  );
}

/* ── v3 logo ── */
function bpPtV3(aDeg: number, r: number = 18.5) {
  const rad = (aDeg * Math.PI) / 180;
  return { x: 20 + r * Math.cos(rad), y: 20 + r * Math.sin(rad) };
}
function LogoSVGV3({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  const cw = [185,200,218,238,258,278,298,318,338,355];
  const ccw = [355,340,322,302,282,262,242,222,205,190];
  const trail = (angles: number[], d: string) => angles.map((a,i) => {
    const p = bpPtV3(a); const t = i/(angles.length-1);
    return <circle key={`${d}-${i}`} cx={p.x} cy={p.y} r={0.35+t*0.35} fill={mutedColor} opacity={0.12+t*0.28} />;
  });
  const chev = (aDeg: number, fDeg: number, op: number) => {
    const p = bpPtV3(aDeg); const rad=(fDeg*Math.PI)/180;
    const a1={x:p.x-1.4*Math.cos(rad)+0.65*Math.sin(rad),y:p.y-1.4*Math.sin(rad)-0.65*Math.cos(rad)};
    const a2={x:p.x-1.4*Math.cos(rad)-0.65*Math.sin(rad),y:p.y-1.4*Math.sin(rad)+0.65*Math.cos(rad)};
    return <polyline key={`c-${aDeg}-${fDeg}`} points={`${a1.x},${a1.y} ${p.x},${p.y} ${a2.x},${a2.y}`} stroke={mutedColor} strokeWidth="0.6" fill="none" opacity={op} strokeLinecap="round" strokeLinejoin="round" />;
  };
  const sDots = (side: 'left'|'right') => {
    const pos = side==='left'?[2.5,5.5,8.5,11.5,14.5,16.5]:[37.5,34.5,31.5,28.5,25.5,23.5];
    return pos.map((x,i)=>{const t=i/(pos.length-1);return <circle key={`s-${side}-${i}`} cx={x} cy={20} r={0.3+t*0.55} fill={mutedColor} opacity={0.15+t*0.35}/>;});
  };
  const sChev = (x: number, side: 'left'|'right', op: number) => {
    const d=side==='left'?1:-1;
    return <polyline key={`sc-${side}-${x}`} points={`${x-d*1.2},${19.2} ${x},${20} ${x-d*1.2},${20.8}`} stroke={mutedColor} strokeWidth="0.6" fill="none" opacity={op} strokeLinecap="round" strokeLinejoin="round" />;
  };
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="0.7" opacity="0.2" strokeDasharray="2 1.5 5 2 3 1 7 2 4 2.5" />
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="0.35" opacity="0.08" />
      {trail(cw,'cw')}{chev(220,310,0.3)}{chev(280,370,0.35)}{chev(340,430,0.4)}
      {trail(ccw,'ccw')}{chev(320,230,0.3)}{chev(260,170,0.35)}{chev(200,110,0.4)}
      <line x1="1.5" y1="20" x2="17.5" y2="20" stroke={mutedColor} strokeWidth="0.6" opacity="0.15" />
      {sDots('left')}{sChev(6,'left',0.2)}{sChev(10,'left',0.3)}{sChev(14,'left',0.4)}
      <line x1="22.5" y1="20" x2="38.5" y2="20" stroke={mutedColor} strokeWidth="0.6" opacity="0.15" />
      {sDots('right')}{sChev(34,'right',0.2)}{sChev(30,'right',0.3)}{sChev(26,'right',0.4)}
      <circle cx="20" cy="20" r="5" stroke={primaryColor} strokeWidth="0.4" opacity="0.06" fill="none" />
      <circle cx="20" cy="20" r="4" stroke={primaryColor} strokeWidth="0.5" opacity="0.1" fill="none" />
      <circle cx="20" cy="20" r="3.5" fill={primaryColor} opacity="0.04" />
      <circle cx="20" cy="20" r="2.8" fill={primaryColor} opacity="0.1" />
      <circle cx="20" cy="20" r="2" fill={primaryColor} opacity="0.2" />
      <circle cx="20" cy="20" r="1.5" fill={primaryColor} />
      <line x1="20" y1="15.5" x2="20" y2="18.2" stroke={primaryColor} strokeWidth="1.3" opacity="0.45" />
      <circle cx="20" cy="16.8" r="0.9" fill={primaryColor} opacity="0.6" />
      <line x1="20" y1="21.8" x2="20" y2="24.5" stroke={primaryColor} strokeWidth="1.3" opacity="0.45" />
      <circle cx="20" cy="23.2" r="0.9" fill={primaryColor} opacity="0.6" />
      <circle cx="20" cy="11.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
      <circle cx="20" cy="28.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
    </svg>
  );
}

/* ── v2 logo ── */
function LogoSVGV2({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  const sa = [15,48,72,105,138,160,200,230,255,290,320,345];
  const ss = [0.5,0.7,0.4,0.6,0.5,0.8,0.4,0.7,0.5,0.6,0.5,0.4];
  const so = [0.2,0.35,0.15,0.3,0.25,0.4,0.18,0.32,0.22,0.28,0.2,0.15];
  const dots = sa.map((a,i)=>{const rad=(a*Math.PI)/180;return <circle key={`s${i}`} cx={20+18.5*Math.cos(rad)} cy={20+18.5*Math.sin(rad)} r={ss[i]} fill={mutedColor} opacity={so[i]}/>;});
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="0.8" opacity="0.25" strokeDasharray="3 2 6 2 2 3 8 2 4 3" />
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="0.4" opacity="0.1" />
      {dots}
      <line x1="17.5" y1="20" x2="2" y2="20" stroke={mutedColor} strokeWidth="1" opacity="0.3" />
      <circle cx="14" cy="20" r="0.7" fill={mutedColor} opacity="0.4" /><circle cx="9" cy="20" r="0.6" fill={mutedColor} opacity="0.3" /><circle cx="5" cy="20" r="0.5" fill={mutedColor} opacity="0.2" />
      <circle cx="1.5" cy="20" r="1.2" stroke={mutedColor} strokeWidth="0.8" fill="none" opacity="0.35" /><circle cx="1.5" cy="20" r="0.4" fill={mutedColor} opacity="0.4" />
      <line x1="22.5" y1="20" x2="38" y2="20" stroke={mutedColor} strokeWidth="1" opacity="0.3" />
      <circle cx="26" cy="20" r="0.7" fill={mutedColor} opacity="0.4" /><circle cx="31" cy="20" r="0.6" fill={mutedColor} opacity="0.3" /><circle cx="35" cy="20" r="0.5" fill={mutedColor} opacity="0.2" />
      <circle cx="38.5" cy="20" r="1.2" stroke={mutedColor} strokeWidth="0.8" fill="none" opacity="0.35" /><circle cx="38.5" cy="20" r="0.4" fill={mutedColor} opacity="0.4" />
      <line x1="20" y1="15" x2="20" y2="18" stroke={primaryColor} strokeWidth="1.5" opacity="0.5" /><circle cx="20" cy="16.5" r="1" fill={primaryColor} opacity="0.6" />
      <line x1="20" y1="22" x2="20" y2="25" stroke={primaryColor} strokeWidth="1.5" opacity="0.5" /><circle cx="20" cy="23.5" r="1" fill={primaryColor} opacity="0.6" />
      <circle cx="20" cy="11.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" /><circle cx="20" cy="28.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
      <circle cx="20" cy="20" r="4" fill={primaryColor} opacity="0.08" /><circle cx="20" cy="20" r="2.5" fill={primaryColor} opacity="0.18" /><circle cx="20" cy="20" r="1.5" fill={primaryColor} />
    </svg>
  );
}

/* ── v1 logo ── */
function LogoSVGV1({ primaryColor = '#6C9EF8', mutedColor = '#8B949E', className = '', style = {} }: { primaryColor?: string; mutedColor?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="20" y1="15" x2="20" y2="18" stroke={primaryColor} strokeWidth="1.5" opacity="0.5" /><circle cx="20" cy="16.5" r="1" fill={primaryColor} opacity="0.6" />
      <line x1="20" y1="22" x2="20" y2="25" stroke={primaryColor} strokeWidth="1.5" opacity="0.5" /><circle cx="20" cy="23.5" r="1" fill={primaryColor} opacity="0.6" />
      <line x1="13" y1="20" x2="17" y2="20" stroke={mutedColor} strokeWidth="1.2" opacity="0.4" /><circle cx="15" cy="20" r="0.8" fill={mutedColor} opacity="0.45" />
      <line x1="23" y1="20" x2="27" y2="20" stroke={mutedColor} strokeWidth="1.2" opacity="0.4" /><circle cx="25" cy="20" r="0.8" fill={mutedColor} opacity="0.45" />
      <circle cx="20" cy="11.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" /><circle cx="20" cy="28.5" r="6" stroke={primaryColor} strokeWidth="1.5" fill="none" />
      <circle cx="10" cy="20" r="3" stroke={mutedColor} strokeWidth="1.2" fill="none" opacity="0.5" /><circle cx="30" cy="20" r="3" stroke={mutedColor} strokeWidth="1.2" fill="none" opacity="0.5" />
      <circle cx="20" cy="20" r="4" fill={primaryColor} opacity="0.08" /><circle cx="20" cy="20" r="2.5" fill={primaryColor} opacity="0.18" /><circle cx="20" cy="20" r="1.5" fill={primaryColor} />
    </svg>
  );
}

/* ──────────────────────────────────────────────
   Logo Variant Renderers
   ────────────────────────────────────────────── */

type VariantKind = 'integrated' | 'wordmark' | 'logomark' | 'lockup-stacked' | 'lockup-tagline' | 'favicon';
type ColorMode = 'color' | 'greyscale';

const PRIMARY_COLOR = '#6C9EF8';
const GREY_PRIMARY = '#A0A0A0';
const GREY_MUTED = '#707070';
const MUTED_COLOR = '#8B949E';

function LogoVariantFinal({ kind, colorMode, containerW, containerH, bg }: {
  kind: VariantKind;
  colorMode: ColorMode;
  containerW: number;
  containerH: number;
  bg: string;
}) {
  const isColor = colorMode === 'color';
  const primary = isColor ? PRIMARY_COLOR : GREY_PRIMARY;
  const muted = isColor ? MUTED_COLOR : GREY_MUTED;
  const textColor = '#E2E8F0';
  const eightColor = isColor ? PRIMARY_COLOR : '#6B6B6B';

  const minDim = Math.min(containerW, containerH);
  const logoSize = Math.max(24, Math.min(minDim * 0.35, 120));
  const fontSize = Math.max(10, Math.min(minDim * 0.08, 36));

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
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: fontSize * 0.35, letterSpacing: '0.12em', color: isColor ? '#8B949E' : '#707070', textTransform: 'uppercase' }}>
            Multi-agent orchestration
          </span>
        </div>
      )}

      {kind === 'favicon' && (
        <LogoSVG primaryColor={primary} mutedColor={muted} className="text-d8-text" style={{ width: minDim * 0.75, height: minDim * 0.75 }} />
      )}
    </div>
  );
}

/* ──────────────────────────────────────────────
   Social media size definitions
   ────────────────────────────────────────────── */

interface SocialSize {
  platform: string;
  label: string;
  w: number;
  h: number;
}

const SOCIAL_SIZES: SocialSize[] = [
  // Facebook
  { platform: 'Facebook', label: 'Profile', w: 170, h: 170 },
  { platform: 'Facebook', label: 'Cover', w: 820, h: 312 },
  { platform: 'Facebook', label: 'Post', w: 1200, h: 630 },
  // LinkedIn
  { platform: 'LinkedIn', label: 'Profile', w: 400, h: 400 },
  { platform: 'LinkedIn', label: 'Banner', w: 1584, h: 396 },
  { platform: 'LinkedIn', label: 'Post', w: 1200, h: 627 },
  // X (Twitter)
  { platform: 'X', label: 'Profile', w: 400, h: 400 },
  { platform: 'X', label: 'Header', w: 1500, h: 500 },
  { platform: 'X', label: 'Post', w: 1200, h: 675 },
  // TikTok
  { platform: 'TikTok', label: 'Profile', w: 200, h: 200 },
  { platform: 'TikTok', label: 'Video Cover', w: 1080, h: 1920 },
  // Instagram
  { platform: 'Instagram', label: 'Profile', w: 320, h: 320 },
  { platform: 'Instagram', label: 'Post', w: 1080, h: 1080 },
  { platform: 'Instagram', label: 'Story', w: 1080, h: 1920 },
];

const VARIANT_LABELS: Record<VariantKind, string> = {
  integrated: 'DAEMON + Watermark',
  wordmark: 'DAEMON8 (Text Only)',
  logomark: 'Watermark Only',
  'lockup-stacked': 'Stacked Lockup',
  'lockup-tagline': 'Integrated + Tagline',
  favicon: 'Favicon / App Icon',
};

const ALL_VARIANTS: VariantKind[] = ['integrated', 'wordmark', 'logomark', 'lockup-stacked', 'lockup-tagline', 'favicon'];

const BG_DARK = '#0B1120';
const BG_LIGHT = '#FFFFFF';

/* ──────────────────────────────────────────────
   Download helper (renders to canvas → PNG)
   ────────────────────────────────────────────── */

function downloadAsset(ref: HTMLDivElement | null, filename: string, w: number, h: number) {
  if (!ref) return;
  // Use html2canvas-like approach: serialize to SVG foreignObject, draw to canvas
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml">${ref.innerHTML}</div>
      </foreignObject>
    </svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename + '.svg';
  a.click();
  URL.revokeObjectURL(url);
}

/* ──────────────────────────────────────────────
   Scaled preview card for a single asset
   ────────────────────────────────────────────── */

const MAX_PREVIEW_W = 320;

function AssetCard({ kind, colorMode, size, bg }: {
  kind: VariantKind;
  colorMode: ColorMode;
  size: SocialSize;
  bg: string;
}) {
  const scale = Math.min(MAX_PREVIEW_W / size.w, 160 / size.h, 1);
  const displayW = size.w * scale;
  const displayH = size.h * scale;
  const ref = useRef<HTMLDivElement>(null);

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
          {size.w}×{size.h}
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
  );
}

/* ──────────────────────────────────────────────
   Branding Kit Page
   ────────────────────────────────────────────── */

export function BrandingPage() {
  const platforms = ['Facebook', 'LinkedIn', 'X', 'TikTok', 'Instagram'] as const;

  return (
    <div className="min-h-screen text-d8-text" style={{ minWidth: 1200 }}>
      {/* Header */}
      <div className="border-b border-d8-border px-8 py-5 flex items-center gap-4">
        <Link to="/" className="text-d8-text-muted hover:text-d8-text transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h2 className="text-[22px]">Daemon8 Branding Kit</h2>
          <p className="text-[13px] text-d8-text-muted mt-0.5">Logo variations across all social media platforms — color &amp; greyscale, dark &amp; light backgrounds</p>
        </div>
      </div>

      <div className="px-8 py-10 space-y-16">

        {/* ── Color Palette Reference ── */}
        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Color Palette</h3>
          <div className="flex gap-4 flex-wrap">
            {[
              { name: 'Brand Blue', hex: '#6C9EF8', var: '--d8-primary' },
              { name: 'Background', hex: '#0B1120', var: '--d8-bg' },
              { name: 'Text', hex: '#E2E8F0', var: '--d8-text' },
              { name: 'Muted', hex: '#8B949E', var: '--d8-text-muted' },
              { name: 'Surface 1', hex: '#111827', var: '--d8-surface-1' },
              { name: 'Surface 2', hex: '#1A2332', var: '--d8-surface-2' },
            ].map(c => (
              <div key={c.var} className="flex items-center gap-3 px-4 py-3 border border-d8-border rounded-[4px] bg-d8-surface-1 min-w-[180px]">
                <div className="w-8 h-8 rounded-[3px] shrink-0" style={{ backgroundColor: c.hex }} />
                <div>
                  <div className="text-[13px] text-d8-text">{c.name}</div>
                  <div className="text-[11px] text-d8-text-muted" style={{ fontFamily: 'var(--font-mono)' }}>{c.hex}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Typography Reference ── */}
        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Typography</h3>
          <div className="flex gap-8">
            {[
              { name: 'Headlines', family: 'var(--font-serif)', sample: 'Cormorant Garamond' },
              { name: 'Body', family: 'var(--font-sans)', sample: 'DM Sans' },
              { name: 'Code / Logo', family: 'var(--font-mono)', sample: 'Inconsolata' },
            ].map(t => (
              <div key={t.name} className="px-5 py-4 border border-d8-border rounded-[4px] bg-d8-surface-1 min-w-[200px]">
                <div className="text-[11px] text-d8-text-muted tracking-[0.08em] uppercase mb-2" style={{ fontFamily: 'var(--font-mono)' }}>{t.name}</div>
                <div className="text-[20px] text-d8-text" style={{ fontFamily: t.family }}>{t.sample}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Master Logo Variants (full-size previews) ── */}
        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Logo Variants</h3>
          <div className="grid grid-cols-3 gap-6">
            {ALL_VARIANTS.map(kind => (
              <div key={kind} className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-d8-border">
                  <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>{VARIANT_LABELS[kind]}</span>
                </div>
                <div className="grid grid-cols-2 gap-px bg-d8-border">
                  {/* Color on dark */}
                  <div className="bg-d8-surface-1 p-2 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-d8-text-muted/60" style={{ fontFamily: 'var(--font-mono)' }}>Color / Dark</span>
                    <LogoVariantFinal kind={kind} colorMode="color" containerW={200} containerH={100} bg={BG_DARK} />
                  </div>
                  {/* Color on light */}
                  <div className="bg-d8-surface-1 p-2 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-d8-text-muted/60" style={{ fontFamily: 'var(--font-mono)' }}>Color / Light</span>
                    <LogoVariantFinal kind={kind} colorMode="color" containerW={200} containerH={100} bg={BG_LIGHT} />
                  </div>
                  {/* Grey on dark */}
                  <div className="bg-d8-surface-1 p-2 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-d8-text-muted/60" style={{ fontFamily: 'var(--font-mono)' }}>Greyscale / Dark</span>
                    <LogoVariantFinal kind={kind} colorMode="greyscale" containerW={200} containerH={100} bg={BG_DARK} />
                  </div>
                  {/* Grey on light */}
                  <div className="bg-d8-surface-1 p-2 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-d8-text-muted/60" style={{ fontFamily: 'var(--font-mono)' }}>Greyscale / Light</span>
                    <LogoVariantFinal kind={kind} colorMode="greyscale" containerW={200} containerH={100} bg={BG_LIGHT} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Legacy vs Current comparison ── */}
        <section>
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-5" style={{ fontFamily: 'var(--font-mono)' }}>Version History</h3>
          <div className="grid grid-cols-3 gap-6 max-w-[1000px]">
            {/* v5 — Current */}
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
            {/* v4 */}
            <div className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
                <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>v4</span>
                <span className="text-[10px] text-d8-text-muted/50 border border-d8-border rounded px-1.5 py-0.5" style={{ fontFamily: 'var(--font-mono)' }}>Backup</span>
              </div>
              <div className="p-6 flex flex-col items-center gap-4">
                <LogoSVGV4 className="text-d8-text" style={{ width: 120, height: 120 }} />
                <p className="text-[11px] text-d8-text-muted/70 text-center max-w-[240px]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Hemisphere arcs with fold-in curves at the equator. Clean lines optimized for scalability.
                </p>
              </div>
            </div>
            {/* v3 */}
            <div className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
                <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>v3</span>
                <span className="text-[10px] text-d8-text-muted/50 border border-d8-border rounded px-1.5 py-0.5" style={{ fontFamily: 'var(--font-mono)' }}>Backup</span>
              </div>
              <div className="p-6 flex flex-col items-center gap-4">
                <LogoSVGV3 className="text-d8-text" style={{ width: 120, height: 120 }} />
                <p className="text-[11px] text-d8-text-muted/70 text-center max-w-[240px]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Bidirectional data streams orbit the outer ring. Directional intake arms funnel inward with chevrons. Gravitational focal point with concentric pull rings. Connectors attach the structured "8" output.
                </p>
              </div>
            </div>
            {/* v2 */}
            <div className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
                <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>v2</span>
                <span className="text-[10px] text-d8-text-muted/50 border border-d8-border rounded px-1.5 py-0.5" style={{ fontFamily: 'var(--font-mono)' }}>Backup</span>
              </div>
              <div className="p-6 flex flex-col items-center gap-4">
                <LogoSVGV2 className="text-d8-text" style={{ width: 120, height: 120 }} />
                <p className="text-[11px] text-d8-text-muted/70 text-center max-w-[240px]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Extended arms with scatter dots on a dashed outer ring. First iteration connecting the hub to the chaotic log world.
                </p>
              </div>
            </div>
            {/* v1 */}
            <div className="border border-d8-border rounded-[6px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
                <span className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontFamily: 'var(--font-mono)' }}>v1 — Original</span>
                <span className="text-[10px] text-d8-text-muted/50 border border-d8-border rounded px-1.5 py-0.5" style={{ fontFamily: 'var(--font-mono)' }}>Legacy</span>
              </div>
              <div className="p-6 flex flex-col items-center gap-4">
                <LogoSVGV1 className="text-d8-text" style={{ width: 120, height: 120 }} />
                <p className="text-[11px] text-d8-text-muted/70 text-center max-w-[240px]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Original design with short arms, small side circles, and solid outer ring.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Social Media Sizes ── */}
        {platforms.map(platform => {
          const sizes = SOCIAL_SIZES.filter(s => s.platform === platform);
          return (
            <section key={platform}>
              <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-2" style={{ fontFamily: 'var(--font-mono)' }}>{platform}</h3>
              <p className="text-[13px] text-d8-text-muted/60 mb-5">
                {sizes.map(s => `${s.label} (${s.w}×${s.h})`).join(' · ')}
              </p>

              {/* For each variant × colorMode combo, show all sizes */}
              {ALL_VARIANTS.map(kind => (
                <div key={kind} className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-[12px] text-d8-text tracking-[0.04em]" style={{ fontFamily: 'var(--font-mono)' }}>
                      {VARIANT_LABELS[kind]}
                    </span>
                  </div>

                  {/* Color row */}
                  <div className="mb-1">
                    <span className="text-[10px] text-d8-text-muted/60 tracking-[0.06em] uppercase" style={{ fontFamily: 'var(--font-mono)' }}>Color</span>
                  </div>
                  <div className="flex gap-4 items-end flex-wrap mb-4">
                    {sizes.map(size => (
                      <AssetCard key={`${size.label}-color`} kind={kind} colorMode="color" size={size} bg={BG_DARK} />
                    ))}
                  </div>

                  {/* Greyscale row */}
                  <div className="mb-1">
                    <span className="text-[10px] text-d8-text-muted/60 tracking-[0.06em] uppercase" style={{ fontFamily: 'var(--font-mono)' }}>Greyscale</span>
                  </div>
                  <div className="flex gap-4 items-end flex-wrap mb-4">
                    {sizes.map(size => (
                      <AssetCard key={`${size.label}-grey`} kind={kind} colorMode="greyscale" size={size} bg={BG_DARK} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}

        {/* ── Usage Guidelines ── */}
        <section className="border border-d8-border rounded-[6px] bg-d8-surface-1 p-6 max-w-[800px]">
          <h3 className="text-[16px] text-d8-text-muted tracking-[0.08em] uppercase mb-4" style={{ fontFamily: 'var(--font-mono)' }}>Usage Guidelines</h3>
          <div className="space-y-3 text-[14px] text-d8-text/80" style={{ fontFamily: 'var(--font-sans)' }}>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">01</span>
              <span>Always maintain clear space around the logo equal to the height of the "D" in DAEMON.</span>
            </div>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">02</span>
              <span>Use the color variant on dark backgrounds (#0B1120 or darker). On light backgrounds, the text color should be inverted to dark.</span>
            </div>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">03</span>
              <span>The greyscale variant should be used in contexts where color is unavailable or in co-branding scenarios.</span>
            </div>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">04</span>
              <span>Do not rotate, skew, add drop shadows, or apply gradients to the logo.</span>
            </div>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">05</span>
              <span>The "DAEMON + Watermark" integrated form is the primary brand mark. Use "DAEMON8" text-only where the watermark is too small to render clearly.</span>
            </div>
            <div className="flex gap-3">
              <span className="text-d8-primary shrink-0">06</span>
              <span>For profile pictures / avatars, prefer the "Watermark Only" or "Favicon" variants.</span>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}