import React from 'react';

// --- 2D FLATTENED: Primary Logo (Color) ---
const PrimaryFlatColor = () => (
  <svg viewBox="0 0 280 140" className="w-full h-auto">
    <defs>
      <mask id="flat-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="140" cy="47" r="12" fill="black" />
        <circle cx="140" cy="93" r="12" fill="black" />
      </mask>
    </defs>
    
    <g mask="url(#flat-eight-mask)">
      <circle cx="140" cy="47" r="26" fill="#1F2937" />
      <circle cx="140" cy="93" r="26" fill="#1F2937" />
    </g>
    
    <line x1="140" y1="10" x2="140" y2="130" stroke="#7EE787" strokeWidth="1" strokeDasharray="4 4" />
    <line x1="48" y1="70" x2="232" y2="70" stroke="#7EE787" strokeWidth="1" strokeDasharray="4 4" />
    <circle cx="140" cy="70" r="60" fill="none" stroke="#58A6FF" strokeWidth="1.5" />

    <text y="70" textAnchor="middle" dominantBaseline="central" fill="#E6EDF3" fontSize="40" fontWeight="700" style={{ fontFamily: '"Roboto Mono", monospace' }}>
      <tspan x="80">D</tspan><tspan x="104">A</tspan><tspan x="128">E</tspan><tspan x="152">M</tspan><tspan x="176">O</tspan><tspan x="200">N</tspan>
    </text>
  </svg>
);

// --- 2D FLATTENED: Primary Logo (Greyscale) ---
const PrimaryFlatGreyscale = () => (
  <svg viewBox="0 0 280 140" className="w-full h-auto">
    <defs>
      <mask id="flat-gs-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="140" cy="47" r="12" fill="black" />
        <circle cx="140" cy="93" r="12" fill="black" />
      </mask>
    </defs>
    
    <g mask="url(#flat-gs-eight-mask)">
      <circle cx="140" cy="47" r="26" fill="#1F2937" />
      <circle cx="140" cy="93" r="26" fill="#1F2937" />
    </g>
    
    <line x1="140" y1="10" x2="140" y2="130" stroke="#9CA3AF" strokeWidth="1" strokeDasharray="4 4" />
    <line x1="48" y1="70" x2="232" y2="70" stroke="#9CA3AF" strokeWidth="1" strokeDasharray="4 4" />
    <circle cx="140" cy="70" r="60" fill="none" stroke="#6B7280" strokeWidth="1.5" />

    <text y="70" textAnchor="middle" dominantBaseline="central" fill="#E5E7EB" fontSize="40" fontWeight="700" style={{ fontFamily: '"Roboto Mono", monospace' }}>
      <tspan x="80">D</tspan><tspan x="104">A</tspan><tspan x="128">E</tspan><tspan x="152">M</tspan><tspan x="176">O</tspan><tspan x="200">N</tspan>
    </text>
  </svg>
);

// --- 2D FLATTENED: Horizontal Logo (Color) ---
const HorizontalFlatColor = () => (
  <svg viewBox="0 0 320 140" className="w-full h-auto">
    <defs>
      <mask id="horiz-flat-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="90" cy="55" r="7" fill="black" />
        <circle cx="90" cy="85" r="7" fill="black" />
      </mask>
    </defs>
    
    <g mask="url(#horiz-flat-eight-mask)">
      <circle cx="90" cy="55" r="16" fill="#1F2937" />
      <circle cx="90" cy="85" r="16" fill="#1F2937" />
    </g>
    
    <line x1="90" y1="20" x2="90" y2="120" stroke="#7EE787" strokeWidth="1.5" strokeDasharray="4 4" />
    <line x1="40" y1="70" x2="140" y2="70" stroke="#7EE787" strokeWidth="1.5" strokeDasharray="4 4" />
    
    <circle cx="90" cy="70" r="36" fill="none" stroke="#58A6FF" strokeWidth="1.5" />

    <text y="70" textAnchor="start" dominantBaseline="central" fill="#E6EDF3" fontSize="48" fontWeight="700" style={{ fontFamily: '"Roboto Mono", monospace' }}>
      <tspan x="84">D</tspan><tspan x="114">A</tspan><tspan x="144">E</tspan><tspan x="174">M</tspan><tspan x="204">O</tspan><tspan x="234">N</tspan>
    </text>
  </svg>
);

// --- 2D FLATTENED: Horizontal Logo (Greyscale) ---
const HorizontalFlatGreyscale = () => (
  <svg viewBox="0 0 320 140" className="w-full h-auto">
    <defs>
      <mask id="horiz-flat-gs-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="90" cy="55" r="7" fill="black" />
        <circle cx="90" cy="85" r="7" fill="black" />
      </mask>
    </defs>
    
    <g mask="url(#horiz-flat-gs-eight-mask)">
      <circle cx="90" cy="55" r="16" fill="#1F2937" />
      <circle cx="90" cy="85" r="16" fill="#1F2937" />
    </g>
    
    <line x1="90" y1="20" x2="90" y2="120" stroke="#9CA3AF" strokeWidth="1.5" strokeDasharray="4 4" />
    <line x1="40" y1="70" x2="140" y2="70" stroke="#9CA3AF" strokeWidth="1.5" strokeDasharray="4 4" />
    
    <circle cx="90" cy="70" r="36" fill="none" stroke="#6B7280" strokeWidth="1.5" />

    <text y="70" textAnchor="start" dominantBaseline="central" fill="#E5E7EB" fontSize="48" fontWeight="700" style={{ fontFamily: '"Roboto Mono", monospace' }}>
      <tspan x="84">D</tspan><tspan x="114">A</tspan><tspan x="144">E</tspan><tspan x="174">M</tspan><tspan x="204">O</tspan><tspan x="234">N</tspan>
    </text>
  </svg>
);

// --- 2D FLATTENED: Short Logo (Color) ---
const ShortFlatColor = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full">
    <defs>
      <mask id="short-flat-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="100" cy="77" r="12" fill="black" />
        <circle cx="100" cy="123" r="12" fill="black" />
      </mask>
    </defs>
    
    {/* 1. Geometric 8 Background */}
    <g mask="url(#short-flat-eight-mask)">
      <circle cx="100" cy="77" r="26" fill="#1F2937" />
      <circle cx="100" cy="123" r="26" fill="#1F2937" />
    </g>
    
    {/* 2. Flat Crosshairs (Horizontal extends 20 units out, Vertical stays flush) */}
    <line x1="100" y1="40" x2="100" y2="160" stroke="#7EE787" strokeWidth="1.5" strokeDasharray="4 4" />
    <line x1="20" y1="100" x2="180" y2="100" stroke="#7EE787" strokeWidth="1.5" strokeDasharray="4 4" />
    
    {/* 3. Flat Expanded Radar Ring */}
    <circle cx="100" cy="100" r="60" fill="none" stroke="#58A6FF" strokeWidth="1.5" />
  </svg>
);

// --- 2D FLATTENED: Short Logo (Greyscale) ---
const ShortFlatGreyscale = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full">
    <defs>
      <mask id="short-flat-gs-eight-mask">
        <rect width="100%" height="100%" fill="white" />
        <circle cx="100" cy="77" r="12" fill="black" />
        <circle cx="100" cy="123" r="12" fill="black" />
      </mask>
    </defs>
    
    <g mask="url(#short-flat-gs-eight-mask)">
      <circle cx="100" cy="77" r="26" fill="#1F2937" />
      <circle cx="100" cy="123" r="26" fill="#1F2937" />
    </g>
    
    <line x1="100" y1="40" x2="100" y2="160" stroke="#9CA3AF" strokeWidth="1.5" strokeDasharray="4 4" />
    <line x1="20" y1="100" x2="180" y2="100" stroke="#9CA3AF" strokeWidth="1.5" strokeDasharray="4 4" />
    
    <circle cx="100" cy="100" r="60" fill="none" stroke="#6B7280" strokeWidth="1.5" />
  </svg>
);

// --- TERMINAL ENV: ASCII Banner & Prompt ---
const AsciiTerminalBanner = () => (
  <pre className="font-mono text-sm sm:text-base leading-[1.15] text-[#E6EDF3] overflow-x-auto whitespace-pre">
<span className="text-[#E6EDF3]">{`  ____    _    _____ __  __  ___  _   _ `}</span><span className="text-[#58A6FF]">{`   ___  `}</span><br/>
<span className="text-[#E6EDF3]">{` |  _ \\  / \\  | ____|  \\/  |/ _ \\| \\ | |`}</span><span className="text-[#58A6FF]">{`  ( _ ) `}</span><br/>
<span className="text-[#E6EDF3]">{` | | | |/ _ \\ |  _| | |\\/| | | | |  \\| |`}</span><span className="text-[#58A6FF]">{`  / _ \\ `}</span><br/>
<span className="text-[#E6EDF3]">{` | |_| / ___ \\| |___| |  | | |_| | |\\  |`}</span><span className="text-[#58A6FF]">{` | (_) |`}</span><br/>
<span className="text-[#E6EDF3]">{` |____/_/   \\_\\_____|_|  |_|\\___/|_| \\_|`}</span><span className="text-[#58A6FF]">{`  \\___/ `}</span>
  </pre>
);

const AsciiPrompt = () => (
  <div className="font-mono text-sm sm:text-base leading-tight text-[#E6EDF3] flex items-center gap-2">
    <span><span className="text-[#58A6FF]">(</span><span className="text-[#7EE787]">-</span><span className="text-[#8B949E]">8</span><span className="text-[#7EE787]">-</span><span className="text-[#58A6FF]">)</span></span>
    <span className="text-[#7EE787]">daemon</span><span className="text-[#8B949E]">~%</span>
    <span className="w-2.5 h-4 bg-[#8B949E] animate-pulse"></span>
  </div>
);


export default function App() {
  return (
    <div className="min-h-screen w-full bg-[#0D1117] text-[#E6EDF3] font-mono selection:bg-[#58A6FF] selection:text-[#0D1117] pb-24">
      {/* Header */}
      <header className="w-full flex justify-between items-center p-6 border-b border-[#1F2937] bg-[#161b22] sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-[#58A6FF]" />
            <div className="w-2 h-2 bg-[#58A6FF]" />
            <div className="w-2 h-2 bg-[#58A6FF]" />
          </div>
          <span className="text-[#E6EDF3] font-mono text-sm tracking-widest uppercase">Daemon8 // Full_System</span>
        </div>
        <div className="text-[#8B949E] font-mono text-xs hidden sm:flex items-center gap-4">
          <span>PHASE: HORIZONTAL_EXPANSION</span>
          <span className="w-px h-3 bg-[#1F2937]" />
          <span>V_17.0.0</span>
        </div>
      </header>
      
      <div className="max-w-5xl mx-auto px-6 pt-16 flex flex-col gap-12">
        {/* Intro */}
        <div className="flex flex-col gap-6 max-w-3xl">
           <h1 className="text-4xl font-normal tracking-tight text-[#E6EDF3]" style={{ fontFamily: '"Roboto Mono", monospace' }}>
             The Complete Logo System
           </h1>
           <p className="text-[#8B949E] text-base leading-relaxed max-w-2xl">
             We now have a fully functioning, robust identity system. 
             <br/><br/>
             <strong className="text-[#E6EDF3] font-normal">1. Primary Lockup:</strong> The centered, overlapping "hero" composition. The crosshairs have been perfectly tightened by 1 dash unit.
             <br/>
             <strong className="text-[#E6EDF3] font-normal">2. Horizontal Lockup (New):</strong> For navbar, header, and wide-format utility. We've scaled down the geometric mark to elegantly hug the typography. The center vertical crosshair perfectly slices down the left stem of the 'D', locking the text seamlessly into the core of the logo.
             <br/>
             <strong className="text-[#E6EDF3] font-normal">3. Short Lockup:</strong> The isolated, perfectly symmetrical "8" call sign for avatars, favicons, and ultra-compact spaces.
             <br/>
             <strong className="text-[#E6EDF3] font-normal">4. Terminal Lockup (New):</strong> A pure ASCII lettering of "DAEMON8" mapped exactly to our dark mode ANSI colors for seamless terminal usage.
           </p>
        </div>

        {/* Primary Logo Section */}
        <div className="flex flex-col gap-4 mt-8">
          <h2 className="text-sm font-mono text-[#8B949E] uppercase tracking-widest border-b border-[#1F2937] pb-2">Primary_Lockup // Centered</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#7EE787]">FULL_COLOR</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-full max-w-[400px]">
                  <PrimaryFlatColor />
                </div>
              </div>
            </div>

            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#9CA3AF]">GREYSCALE</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-full max-w-[400px]">
                  <PrimaryFlatGreyscale />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal Logo Section (NEW) */}
        <div className="flex flex-col gap-4 mt-8">
          <h2 className="text-sm font-mono text-[#8B949E] uppercase tracking-widest border-b border-[#1F2937] pb-2">Horizontal_Lockup // Mark_Left</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#7EE787]">FULL_COLOR</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-full max-w-[420px]">
                  <HorizontalFlatColor />
                </div>
              </div>
            </div>

            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#9CA3AF]">GREYSCALE</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-full max-w-[420px]">
                  <HorizontalFlatGreyscale />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Short Logo Section */}
        <div className="flex flex-col gap-4 mt-8">
          <h2 className="text-sm font-mono text-[#8B949E] uppercase tracking-widest border-b border-[#1F2937] pb-2">Short_Lockup // Geometric_8</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#7EE787]">FULL_COLOR</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-[180px] h-[180px]">
                  <ShortFlatColor />
                </div>
              </div>
            </div>

            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22]">
                <span className="text-[10px] font-mono text-[#9CA3AF]">GREYSCALE</span>
              </div>
              <div className="p-12 flex items-center justify-center min-h-[240px]">
                <div className="w-[180px] h-[180px]">
                  <ShortFlatGreyscale />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ASCII Logo Section */}
        <div className="flex flex-col gap-4 mt-8">
          <h2 className="text-sm font-mono text-[#8B949E] uppercase tracking-widest border-b border-[#1F2937] pb-2">Terminal_Lockup // ASCII_Env</h2>
          
          <div className="grid grid-cols-1 gap-6">
            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22] flex justify-between items-center">
                <span className="text-[10px] font-mono text-[#7EE787]">MOTD_BANNER</span>
                <span className="text-[10px] font-mono text-[#8B949E]">ANSI_COLORS_MAPPED</span>
              </div>
              <div className="p-8 sm:p-12 flex items-center justify-start overflow-x-auto bg-[#0A0D12]">
                <AsciiTerminalBanner />
              </div>
            </div>

            <div className="flex flex-col border border-[#1F2937] bg-[#0D1117] rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-[#1F2937] bg-[#161b22] flex justify-between items-center">
                <span className="text-[10px] font-mono text-[#7EE787]">CLI_PROMPT</span>
                <span className="text-[10px] font-mono text-[#8B949E]">INLINE_USAGE</span>
              </div>
              <div className="p-8 sm:p-12 flex items-center justify-start overflow-x-auto bg-[#0A0D12]">
                <AsciiPrompt />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}