import { useRef } from 'react';
import { gsap, useGSAP } from '#/lib/gsap';

/* ─── Layout ─────────────────────────────────────────────── */

const W = 900, H = 500;
const DCX = 450, DCY = 220;          // daemon center
const DB_CX = 450, DB_CY = 382;      // db cylinder center

const SOURCES = [
  { id: 'myapp',   x: 85,  y: 90,  label: 'MY APP'  },
  { id: 'chrome',  x: 85,  y: 190, label: 'CHROME'  },
  { id: 'android', x: 85,  y: 290, label: 'ANDROID' },
  { id: 'firetv',  x: 85,  y: 390, label: 'FIRE TV' },
] as const;

const AGENTS = [
  { id: 'claude', x: 820, y: 165, label: 'CLAUDE' },
  { id: 'cursor', x: 820, y: 295, label: 'CURSOR' },
] as const;

const GREEN      = '#7EE787';
const BLUE       = '#58A6FF';
const LIGHT_BLUE = '#a5d8ff';
const AMBER      = '#F59E0B';

/* ─── Hex helper ─────────────────────────────────────────── */

function hexPts(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

// Daemon hex (pointy-top, r=50, center 450,220):
//   top (450,170), top-right (493,195), bottom-right (493,245),
//   bottom (450,270), bottom-left (407,245), top-left (407,195)

/* ─── Path data ──────────────────────────────────────────── */
// Every path string represents one particle route.
// Endpoints are snapped to hex edges, db ellipse edges, agent circle edges.

const PD = {
  // Source → Daemon (arrive at left hex edge ~407,195–245)
  myapp_d:    'M 85,90  C 240,90  360,190 407,200',
  chrome_d:   'M 85,190 C 240,190 360,210 407,215',
  android_d:  'M 85,290 C 240,290 360,228 407,228',
  firetv_d:   'M 85,390 C 240,390 360,244 407,242',

  // Daemon → DB (straight down: bottom of hex to top of cylinder)
  daemon_db:  'M 450,270 L 450,355',

  // Agent → DB (query arc, arrive at db right edge ~494,362–390)
  claude_db:  'M 820,165 C 720,250 620,370 494,372',
  cursor_db:  'M 820,295 C 720,350 620,405 494,390',

  // DB → Agent (response, depart from db right edge)
  db_claude:  'M 494,360 C 620,325 720,200 820,155',
  db_cursor:  'M 494,378 C 620,420 720,315 820,285',

  // Agent → Daemon (command, arrive at right hex edge ~493,195–245)
  claude_d_cmd: 'M 820,155 C 730,145 580,185 493,200',
  cursor_d_cmd: 'M 820,295 C 730,275 580,240 493,238',

  // Daemon → Source (command execute, depart from left hex edge)
  d_myapp:   'M 407,200 C 360,190 240,90  85,90',
  d_chrome:  'M 407,215 C 360,210 240,190 85,190',
  d_android: 'M 407,228 C 360,228 240,290 85,290',
  d_firetv:  'M 407,242 C 360,244 240,390 85,390',
} as const;

/* ─── Component ──────────────────────────────────────────── */

export function EventStreamVisualization() {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(() => {
    const svg = ref.current!;

    // Particle pool — 30 pre-created circles, each assigned one trip per loop.
    const P = gsap.utils.toArray<SVGCircleElement>('.efv-p', svg);

    // Accumulation dots — 6 inside DB body.
    const dots = gsap.utils.toArray<SVGCircleElement>('.efv-db-dot', svg);
    let dotIdx = 0;

    /* ── helpers ── */

    // Animate particle p along pathD, with opacity in/out.
    function trip(
      p: SVGCircleElement,
      pathD: string,
      fill: string,
      r: number,
      at: number,
      dur: number,
      tl: gsap.core.Timeline,
    ) {
      tl.set(p, { x: 0, y: 0, opacity: 0, attr: { r, fill } }, at);
      tl.to(p, { motionPath: { path: pathD, autoRotate: false }, duration: dur, ease: 'none' }, at);
      tl.to(p, { opacity: 1, duration: 0.1, ease: 'none' }, at);
      tl.to(p, { opacity: 0, duration: 0.1, ease: 'none' }, at + dur - 0.1);
    }

    // Expand-and-fade pulse ring on the daemon hex.
    function daemonPulse(
      cls: string,
      at: number,
      color: string,
      tl: gsap.core.Timeline,
    ) {
      tl.fromTo(cls,
        { scale: 1, opacity: 0.82, stroke: color, transformOrigin: `${DCX}px ${DCY}px` },
        { scale: 1.95, opacity: 0, duration: 0.65, ease: 'power2.out', transformOrigin: `${DCX}px ${DCY}px` },
        at,
      );
    }

    // Radial flash on a source node after a command hits it.
    function srcFlash(id: string, at: number, tl: gsap.core.Timeline) {
      const s = SOURCES.find(s => s.id === id)!;
      tl.fromTo(`.efv-src-flash-${id}`,
        { scale: 1, opacity: 0.9, transformOrigin: `${s.x}px ${s.y}px` },
        { scale: 2.6, opacity: 0, duration: 0.45, ease: 'power2.out', transformOrigin: `${s.x}px ${s.y}px` },
        at,
      );
    }

    // Radial pulse on an agent node when it initiates a query.
    function agentPulse(id: string, at: number, tl: gsap.core.Timeline) {
      const a = AGENTS.find(a => a.id === id)!;
      tl.fromTo(`.efv-agent-ring-${id}`,
        { scale: 1, opacity: 0.75, transformOrigin: `${a.x}px ${a.y}px` },
        { scale: 1.85, opacity: 0, duration: 0.6, ease: 'power2.out', transformOrigin: `${a.x}px ${a.y}px` },
        at,
      );
    }

    // DB glow flash on write (green) or read (blue).
    function dbGlow(at: number, color: string, tl: gsap.core.Timeline) {
      tl.fromTo('.efv-db-glow',
        { opacity: 0.55, attr: { fill: color } },
        { opacity: 0, duration: 0.55, ease: 'power2.out' },
        at,
      );
    }

    // Pop in the next accumulation dot inside the DB.
    function dbDot(at: number, tl: gsap.core.Timeline) {
      const d = dots[dotIdx++ % dots.length];
      tl.set(d, { opacity: 0 }, at);
      tl.to(d, { opacity: 0.65, duration: 0.25, ease: 'power1.out' }, at);
    }

    /* ── master loop timeline ── */
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });

    // Reset all dots at the top of every loop.
    tl.set('.efv-db-dot', { opacity: 0 }, 0);
    dotIdx = 0;

    // ── Cycle events (green = observe, blue = query, amber = command) ──
    //
    // t=0.0  My App event → Daemon → DB
    trip(P[0], PD.myapp_d,   GREEN, 4, 0.0,  0.72, tl);
    daemonPulse('.efv-ring-a', 0.72, GREEN, tl);
    trip(P[1], PD.daemon_db, GREEN, 3, 0.72, 0.38, tl);
    dbGlow(1.10, GREEN, tl);  dbDot(1.10, tl);

    // t=0.8  Chrome event → Daemon → DB
    trip(P[2], PD.chrome_d,  GREEN, 4, 0.8,  0.72, tl);
    daemonPulse('.efv-ring-b', 1.52, GREEN, tl);
    trip(P[3], PD.daemon_db, GREEN, 3, 1.52, 0.38, tl);
    dbGlow(1.90, GREEN, tl);  dbDot(1.90, tl);

    // t=1.5  Android event → Daemon → DB
    trip(P[4], PD.android_d, GREEN, 4, 1.5,  0.82, tl);
    daemonPulse('.efv-ring-a', 2.32, GREEN, tl);
    trip(P[5], PD.daemon_db, GREEN, 3, 2.32, 0.38, tl);
    dbGlow(2.70, GREEN, tl);  dbDot(2.70, tl);

    // t=2.5  Claude query → DB → response
    agentPulse('claude', 2.5, tl);
    trip(P[6], PD.claude_db, BLUE,       3.5, 2.5,  0.9,  tl);
    dbGlow(3.40, BLUE, tl);
    trip(P[7], PD.db_claude, LIGHT_BLUE, 3.5, 3.40, 0.82, tl);

    // t=3.0  Fire TV event → Daemon → DB
    trip(P[8], PD.firetv_d,  GREEN, 4, 3.0,  0.92, tl);
    daemonPulse('.efv-ring-b', 3.92, GREEN, tl);
    trip(P[9], PD.daemon_db, GREEN, 3, 3.92, 0.38, tl);
    dbGlow(4.30, GREEN, tl);  dbDot(4.30, tl);

    // t=4.5  Cursor command → Daemon → Chrome  (Chrome fires response event)
    trip(P[10], PD.cursor_d_cmd, AMBER, 3.5, 4.5,  0.65, tl);
    daemonPulse('.efv-ring-amber', 5.15, AMBER, tl);
    trip(P[11], PD.d_chrome,     AMBER, 3.5, 5.15, 0.62, tl);
    srcFlash('chrome', 5.77, tl);
    trip(P[12], PD.chrome_d,     GREEN, 4,   6.0,  0.72, tl);   // Chrome response event
    daemonPulse('.efv-ring-c', 6.72, GREEN, tl);
    trip(P[13], PD.daemon_db,    GREEN, 3,   6.72, 0.38, tl);
    dbGlow(7.10, GREEN, tl);  dbDot(7.10, tl);

    // t=5.5  My App event #2 → Daemon → DB
    trip(P[14], PD.myapp_d,   GREEN, 4, 5.5,  0.72, tl);
    daemonPulse('.efv-ring-b', 6.22, GREEN, tl);
    trip(P[15], PD.daemon_db, GREEN, 3, 6.22, 0.38, tl);
    dbGlow(6.60, GREEN, tl);  dbDot(6.60, tl);

    // t=6.5  Cursor query → DB → response
    agentPulse('cursor', 6.5, tl);
    trip(P[16], PD.cursor_db, BLUE,       3.5, 6.5,  0.9,  tl);
    dbGlow(7.40, BLUE, tl);
    trip(P[17], PD.db_cursor, LIGHT_BLUE, 3.5, 7.40, 0.82, tl);

    // t=7.2  Android event #2 → Daemon → DB
    trip(P[18], PD.android_d, GREEN, 4, 7.2,  0.82, tl);
    daemonPulse('.efv-ring-a', 8.02, GREEN, tl);
    trip(P[19], PD.daemon_db, GREEN, 3, 8.02, 0.38, tl);
    dbGlow(8.40, GREEN, tl);  dbDot(8.40, tl);

    // t=8.5  Claude command → Daemon → My App  (My App fires response event)
    trip(P[20], PD.claude_d_cmd, AMBER, 3.5, 8.5,  0.65, tl);
    daemonPulse('.efv-ring-amber', 9.15, AMBER, tl);
    trip(P[21], PD.d_myapp,      AMBER, 3.5, 9.15, 0.68, tl);
    srcFlash('myapp', 9.83, tl);
    trip(P[22], PD.myapp_d,      GREEN, 4,   10.1, 0.72, tl);  // My App response event
    daemonPulse('.efv-ring-b', 10.82, GREEN, tl);
    trip(P[23], PD.daemon_db,    GREEN, 3,   10.82, 0.38, tl);
    dbGlow(11.20, GREEN, tl);  dbDot(11.20, tl);

    // t=9.5  Chrome event #2 → Daemon → DB
    trip(P[24], PD.chrome_d,   GREEN, 4, 9.5,  0.72, tl);
    daemonPulse('.efv-ring-c', 10.22, GREEN, tl);
    trip(P[25], PD.daemon_db, GREEN, 3, 10.22, 0.38, tl);
    dbGlow(10.60, GREEN, tl);  dbDot(10.60, tl);

    // t=10.5  Fire TV event #2 → Daemon → DB
    trip(P[26], PD.firetv_d,  GREEN, 4, 10.5,  0.92, tl);
    daemonPulse('.efv-ring-a', 11.42, GREEN, tl);
    trip(P[27], PD.daemon_db, GREEN, 3, 11.42, 0.38, tl);
    dbGlow(11.80, GREEN, tl);  dbDot(11.80, tl);

    // t=11.5  Claude query #2 → DB → response
    agentPulse('claude', 11.5, tl);
    trip(P[28], PD.claude_db, BLUE,       3.5, 11.5,  0.9,  tl);
    dbGlow(12.40, BLUE, tl);
    trip(P[29], PD.db_claude, LIGHT_BLUE, 3.5, 12.40, 0.82, tl);

    // Fix loop duration.
    tl.set({}, {}, 13.8);

    // ── Daemon hex border drift (separate, infinite standalone) ──
    gsap.to('.efv-daemon-hex', {
      strokeDashoffset: '-=10',
      duration: 2.5,
      repeat: -1,
      ease: 'none',
    });

  }, { scope: ref });

  /* ─── SVG ─────────────────────────────────────────────── */

  const HEX_PTS  = hexPts(DCX, DCY, 50);
  const RING_PTS = hexPts(DCX, DCY, 50);

  return (
    <svg
      ref={ref}
      className="efv-svg"
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
    >
      {/* Guide rails — very subtle, give visual context between particles */}
      {/* Inbound: source → daemon */}
      {([PD.myapp_d, PD.chrome_d, PD.android_d, PD.firetv_d] as string[]).map((d, i) => (
        <path key={i} d={d} className="efv-guide" />
      ))}
      {/* Daemon → DB */}
      <path d={PD.daemon_db} className="efv-guide" />
      {/* Query: agent → DB */}
      <path d={PD.claude_db} className="efv-guide efv-guide--blue efv-guide--dashed" />
      <path d={PD.cursor_db} className="efv-guide efv-guide--blue efv-guide--dashed" />
      {/* Response: DB → agent */}
      <path d={PD.db_claude} className="efv-guide efv-guide--blue" />
      <path d={PD.db_cursor} className="efv-guide efv-guide--blue" />
      {/* Command: agent → daemon */}
      <path d={PD.claude_d_cmd} className="efv-guide efv-guide--amber efv-guide--dashed" />
      <path d={PD.cursor_d_cmd} className="efv-guide efv-guide--amber efv-guide--dashed" />
      {/* Command execute: daemon → source */}
      {([PD.d_myapp, PD.d_chrome, PD.d_android, PD.d_firetv] as string[]).map((d, i) => (
        <path key={i} d={d} className="efv-guide efv-guide--amber efv-guide--dashed" />
      ))}

      {/* ── DB cylinder ── */}
      <g className="efv-db">
        {/* Body */}
        <rect x={DB_CX - 44} y={DB_CY - 22} width={88} height={44} className="efv-db-body" />
        {/* Bottom cap */}
        <ellipse cx={DB_CX} cy={DB_CY + 22} rx={44} ry={11} className="efv-db-body" />
        {/* Top cap */}
        <ellipse cx={DB_CX} cy={DB_CY - 22} rx={44} ry={11} className="efv-db-cap" />
        {/* Glow overlay (pulsed by GSAP on reads/writes) */}
        <ellipse cx={DB_CX} cy={DB_CY} rx={52} ry={40} className="efv-db-glow" opacity={0} />
        {/* Accumulation dots */}
        {([
          [437, 373], [450, 373], [463, 373],
          [437, 386], [450, 386], [463, 386],
        ] as [number, number][]).map(([cx, cy], i) => (
          <circle key={i} className="efv-db-dot" cx={cx} cy={cy} r={3} fill={GREEN} opacity={0} />
        ))}
        <text x={DB_CX} y={DB_CY + 42} textAnchor="middle" className="efv-label efv-label--db">
          LOCAL DB
        </text>
      </g>

      {/* ── Daemon hexagon ── */}
      <g className="efv-daemon">
        <polygon points={HEX_PTS} className="efv-daemon-hex" />
        {/* 3 green pulse rings + 1 amber */}
        <polygon points={RING_PTS} className="efv-ring efv-ring-a"     fill="none" opacity={0} />
        <polygon points={RING_PTS} className="efv-ring efv-ring-b"     fill="none" opacity={0} />
        <polygon points={RING_PTS} className="efv-ring efv-ring-c"     fill="none" opacity={0} />
        <polygon points={RING_PTS} className="efv-ring efv-ring-amber" fill="none" opacity={0} />
        <text x={DCX} y={DCY + 5} textAnchor="middle" className="efv-label efv-label--daemon">
          DAEMON
        </text>
      </g>

      {/* ── Source nodes ── */}
      {SOURCES.map(s => (
        <g key={s.id}>
          <circle cx={s.x} cy={s.y} r={20} className="efv-src-glow" />
          <circle cx={s.x} cy={s.y} r={6}  className="efv-src-core" />
          <circle
            cx={s.x} cy={s.y} r={14}
            className={`efv-src-flash efv-src-flash-${s.id}`}
            fill="none" stroke={AMBER} strokeWidth={2} opacity={0}
          />
          <text x={s.x} y={s.y + 26} textAnchor="middle" className="efv-label efv-label--src">
            {s.label}
          </text>
        </g>
      ))}

      {/* ── Agent nodes ── */}
      {AGENTS.map(a => (
        <g key={a.id}>
          <circle cx={a.x} cy={a.y} r={20} className="efv-agent-glow" />
          <circle cx={a.x} cy={a.y} r={6}  className="efv-agent-core" />
          <circle
            cx={a.x} cy={a.y} r={15}
            className={`efv-agent-ring efv-agent-ring-${a.id}`}
            fill="none" stroke={BLUE} strokeWidth={2} opacity={0}
          />
          <text x={a.x} y={a.y + 26} textAnchor="middle" className="efv-label efv-label--agent">
            {a.label}
          </text>
        </g>
      ))}

      {/* ── Section labels ── */}
      <text x={85}  y={46}  textAnchor="middle" className="efv-section-label efv-section-label--src">
        SOURCES
      </text>
      <text x={820} y={118} textAnchor="middle" className="efv-section-label efv-section-label--agent">
        AI AGENTS
      </text>

      {/* ── Legend ── */}
      <g className="efv-legend">
        <circle cx={556} cy={452} r={4} fill={GREEN} />
        <text x={566} y={456} className="efv-legend-text">observe</text>
        <circle cx={636} cy={452} r={4} fill={BLUE} />
        <text x={646} y={456} className="efv-legend-text efv-legend-text--blue">query</text>
        <circle cx={710} cy={452} r={4} fill={AMBER} />
        <text x={720} y={456} className="efv-legend-text efv-legend-text--amber">command</text>
      </g>

      {/* ── Particle pool ── */}
      <g>
        {Array.from({ length: 30 }).map((_, i) => (
          <circle key={i} className="efv-p" cx={0} cy={0} r={4} opacity={0} />
        ))}
      </g>
    </svg>
  );
}
