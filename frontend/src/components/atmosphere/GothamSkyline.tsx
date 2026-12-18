import React from 'react';

interface GothamSkylineProps {
  parallaxX: number; // calculated from mouse, e.g., -20 to 20
  parallaxY: number; // calculated from mouse, e.g., -15 to 15
  flashActive: boolean;
  flashIntensity: number;
}

export default function GothamSkyline({
  parallaxX,
  parallaxY,
  flashActive,
  flashIntensity
}: GothamSkylineProps) {
  // Compute individual parallax coefficients for deep 3D layering
  const bgX = parallaxX * 0.2;
  const bgY = parallaxY * 0.15;

  const midX = parallaxX * 0.5;
  const midY = parallaxY * 0.35;

  const fgX = parallaxX * 1.0;
  const fgY = parallaxY * 0.65;

  // Signal glow scaling based on lightning flashes
  const signalOpacity = flashActive ? 0.95 + (flashIntensity * 0.05) : 0.75;
  const signalGlow = flashActive ? 30 * flashIntensity : 15;

  return (
    <div 
      className="absolute inset-0 w-full h-full overflow-hidden select-none"
      style={{ background: 'radial-gradient(circle at 50% 35%, #080f1e 0%, #030408 100%)' }}
      id="gotham-environment"
    >
      {/* Cinematic storm sky ambient glow layer synced to hardware variable */}
      <div 
        className="absolute inset-0 pointer-events-none transition-all duration-[50ms] mix-blend-screen z-[1]"
        style={{
          background: 'radial-gradient(circle at 50% 30%, rgba(186, 212, 255, 0.28) 0%, rgba(30, 41, 59, 0.15) 65%, transparent 100%)',
          opacity: 'var(--lightning-opacity, 0)',
        }}
      />

      {/* 1. Deep Space Atmospheric Nebula / Clouds & BAT-SIGNAL */}
      <div 
        className="absolute top-0 left-0 w-full h-[80%] opacity-40 mix-blend-color-dodge transition-transform duration-300 ease-out skyline-bg-reactive"
        style={{ transform: `translate3d(${bgX}px, ${bgY}px, 0)` }}
      >
        {/* Sky glow */}
        <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[350px] h-[350px] rounded-full blur-[140px] bg-slate-900 duration-1000 transition-all" />

        {/* BAT-SIGNAL GLOW IN THE CLOUDS */}
        <div 
          className="absolute top-[18%] left-[45%] -translate-x-1/2 transition-all duration-75"
          style={{ opacity: signalOpacity }}
        >
          {/* Beaming rays from Gotham */}
          <div 
            className="absolute bottom-[-200px] left-1/2 -translate-x-1/2 w-[180px] h-[350px] origin-bottom scale-75 blur-md"
            style={{
              background: 'linear-gradient(to top, rgba(30,58,138,0), rgba(147,197,253,0.12) 60%, rgba(219,234,254,0.3) 100%)',
              clipPath: 'polygon(50% 100%, 0% 0%, 100% 0%)',
              transform: 'rotate(-12deg) scale(1.6)',
            }}
          />

          {/* Glowing oval on the clouds */}
          <div 
            className="w-[110px] h-[75px] rounded-full flex items-center justify-center transition-all duration-75"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(239, 246, 255, 0.9) 0%, rgba(147, 197, 253, 0.5) 45%, rgba(59, 130, 246, 0.1) 75%, transparent 100%)',
              boxShadow: `0 0 ${signalGlow}px rgba(147, 197, 253, 0.65)`,
              transform: 'rotate(-12deg)',
            }}
          >
            {/* Dark Bat Logo core Silhouette */}
            <svg 
              viewBox="0 0 100 60" 
              className="w-14 h-10 text-slate-950/90 fill-current animate-pulse opacity-90"
              style={{ filter: 'blur(0.8px)' }}
            >
              {/* Bat shape vector design based on classic bat signal symmetry */}
              <path d="M50 21c-2-4-5-6-7-6-1 0-3 1-5 2.5-3.5 2.6-6 6.5-7 10.5 0 .5-.5.5-.5.5-2-.5-4-1-6-1-3.5 0-7.5 1.5-10.5 4 1 2 3.5 4.5 5.5 5.5 4.5 2 9 0 12.5-2 .5-.3.5-.3.5 0 0 1.5 1 4.5 2 6 2.5 3.5 6.5 5.5 10 6-6.5-6-3.5-15 0-19.5h1c3.5 4.5 6.5 13.5 0 19.5 3.5-.5 7.5-2.5 10-6 1-1.5 2-4.5 2-6 0-.3 0-.3.5 0 3.5 2 8 4 12.5 2 2-1 4.5-3.5 5.5-5.5-3-2.5-7-4-10.5-4-2 0-4 .5-6 1 0 0-.5 0-.5-.5-1-4-3.5-7.9-7-10.5-2-1.5-4-2.5-5-2.5-2 0-5 2-7 6z" />
            </svg>
          </div>
        </div>
      </div>

      {/* 2. SWEEPING VOLUMETRIC SEARCHLIGHTS */}
      <div className="absolute inset-0 pointer-events-none mix-blend-screen opacity-35">
        {/* Left Sweeping Searchlight */}
        <div 
          className="absolute bottom-[-100px] left-[15%] w-[80px] h-[700px] origin-bottom opacity-75 md:block hidden"
          style={{
            background: 'linear-gradient(to top, rgba(59, 130, 246, 0), rgba(59, 130, 246, 0.05) 30%, rgba(147, 197, 253, 0.18) 70%, rgba(255, 255, 255, 0.28) 100%)',
            clipPath: 'polygon(45% 100%, 55% 100%, 100% 0, 0 0)',
            animation: 'sweepLeftRight 22s infinite ease-in-out',
            transform: `translate3d(${bgX * 0.4}px, 0, 0)`,
          }}
        />

        {/* Right Sweeping Searchlight */}
        <div 
          className="absolute bottom-[-100px] right-[25%] w-[110px] h-[750px] origin-bottom opacity-65 md:block hidden"
          style={{
            background: 'linear-gradient(to top, rgba(30, 58, 138, 0), rgba(30, 58, 138, 0.04) 20%, rgba(147, 197, 253, 0.15) 60%, rgba(191, 219, 254, 0.25) 100%)',
            clipPath: 'polygon(45% 100%, 55% 100%, 100% 0, 0 0)',
            animation: 'sweepRightLeft 28s infinite ease-in-out',
            transform: `translate3d(${bgX * 0.6}px, 0, 0)`,
          }}
        />
      </div>

      {/* 3A. ULTRA-DISTANT DEEP HORIZON SILHOUETTES (Veiled by fog at rest, revealed during lightning) */}
      <div 
        className="absolute bottom-0 left-0 w-full h-[64%] z-[1] transition-transform duration-300 ease-out skyline-ultra-deep-reactive pointer-events-none"
        style={{ transform: `translate3d(${bgX * 0.65}px, ${bgY * 0.65}px, 0)` }}
      >
        <svg viewBox="0 0 1200 640" preserveAspectRatio="none" className="w-full h-full fill-current">
          <path d="M0,640 L0,490 L28,490 L32,430 L42,430 L46,490 L85,490 L85,405 L96,350 L102,250 L108,350 L118,405 L118,490 L195,490 L195,425 L215,425 L220,310 L224,220 L228,310 L235,425 L265,425 L265,465 L325,465 L325,380 L345,355 L365,380 L365,470 L425,470 L425,410 L442,390 L448,260 L452,190 L456,260 L462,390 L480,410 L480,470 L535,470 L535,420 L595,420 L602,320 L610,165 L615,120 L620,165 L628,320 L638,420 L685,420 L685,465 L765,465 L765,395 L785,370 L795,280 L805,370 L825,395 L825,475 L885,475 L885,420 L915,420 L922,290 L927,195 L932,290 L940,420 L985,420 L985,460 L1035,460 L1035,385 L1055,360 L1070,385 L1070,455 L1120,455 L1120,395 L1138,395 L1144,270 L1150,210 L1156,270 L1164,395 L1200,395 L1200,640 Z" />
        </svg>
      </div>

      {/* 3B. DISTANT SKYLINE BACK-LAYER (Deep Blue Haze -> Crisp Silhouette on Lightning) */}
      <div 
        className="absolute bottom-0 left-0 w-full h-[55%] z-[1] transition-transform duration-300 ease-out skyline-deep-reactive pointer-events-none"
        style={{ transform: `translate3d(${bgX}px, ${bgY}px, 0)` }}
      >
        <svg viewBox="0 0 1200 600" preserveAspectRatio="none" className="w-full h-full text-[#0a122c] fill-current">
          {/* Massive architectural shapes in back */}
          <path d="M0,600 L0,480 L35,480 L35,450 L45,450 L45,480 L110,480 L110,420 L130,420 L130,350 L145,350 L145,210 L155,210 L155,350 L170,350 L170,420 L190,420 L190,480 L290,480 L290,430 L360,430 L360,390 L390,390 L420,430 L450,430 L450,470 L520,470 L520,380 L540,380 L540,350 L560,350 L563,180 L572,180 L575,350 L590,350 L590,470 L720,470 L720,410 L750,410 L750,470 L860,470 L860,430 L895,430 L900,280 L905,280 L910,430 L950,430 L950,490 L1080,490 L1080,440 L1130,440 L1130,390 L1150,390 L1158,240 L1165,240 L1170,390 L1200,390 L1200,600 Z" />
        </svg>
      </div>

      {/* 3C. DEPTH-PLANE ATMOSPHERIC FOG VEIL (Shrouds deep skyline at rest; parts/illuminates on lightning) */}
      <div className="absolute inset-0 z-[2] pointer-events-none skyline-fog-interlayer">
        <div className="skyline-fog-shroud absolute inset-x-0 bottom-0 h-[70%]" />
        <div className="skyline-fog-backlight absolute inset-x-0 bottom-[10%] h-[55%]" />
      </div>

      {/* 4. MID-GROUND SKYLINE (Skyscrapers, hazard beacons, Wayne Tower) */}
      <div 
        className="absolute bottom-0 left-0 w-full h-[45%] z-[3] opacity-77 transition-transform duration-300 ease-out skyline-mid-reactive"
        style={{ transform: `translate3d(${midX}px, ${midY}px, 0)` }}
      >
        {/* Sky gradient blocker inside mid ground */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#020306] via-transparent to-transparent z-[1]" />

        <svg viewBox="0 0 1200 450" preserveAspectRatio="none" className="w-full h-full text-[#080d1a] fill-current relative z-[2]">
          {/* Tactical Spired Towers - Wayne Tower on near left */}
          <path d="M0,450 L0,320 L50,320 L55,250 L65,250 L70,320 L140,320 L140,290 L148,290 L150,120 L155,70 L157,120 L160,290 L170,290 L170,320 L240,320 L240,270 L260,270 L260,180 L270,180 L270,160 L275,120 L280,160 L280,180 L290,180 L290,320 L380,320 L380,260 L440,260 L440,230 L450,230 L455,140 L460,230 L470,230 L470,320 L580,320 L580,250 L610,250 L610,320 L750,320 L750,280 L760,280 L768,160 L775,160 L783,280 L790,280 L790,320 L910,320 L910,240 L940,240 L945,80 L952,30 L955,80 L960,240 L990,240 L990,320 L1080,320 L1080,260 L1110,260 L1110,325 L1200,325 L1200,450 Z" />
        </svg>

        {/* Dynamic flickering red dot aviation tower hazard beacon lights on Wayne and Lex towers */}
        <div className="absolute top-[14%] left-[13%] w-1.5 h-1.5 bg-red-600 rounded-full animate-ping pointer-events-none" />
        <div className="absolute top-[14%] left-[13%] w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse pointer-events-none" />

        <div className="absolute top-[6.5%] left-[79.5%] w-1.5 h-1.5 bg-red-600 rounded-full animate-ping pointer-events-none" style={{ animationDelay: '1.2s' }} />
        <div className="absolute top-[6.5%] left-[79.5%] w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse pointer-events-none" />

        <div className="absolute top-[22.5%] left-[22.8%] w-1 h-1 bg-red-600 rounded-full animate-pulse pointer-events-none" style={{ animationDelay: '0.6s' }} />
        <div className="absolute top-[34%] left-[38.2%] w-1 h-1 bg-blue-500 rounded-full animate-pulse pointer-events-none" />

        {/* Flickering window lit pixels inside skyscrapers */}
        <div className="absolute bottom-[20%] left-[14.5%] md:grid grid-cols-2 gap-x-1 gap-y-1.5 opacity-40 scale-[0.6] hidden">
          <div className="w-1.5 h-1.5 bg-slate-400 rounded-xs animate-pulse" />
          <div className="w-1.5 h-1.5 bg-amber-200 rounded-xs" style={{ animationDelay: '0.4s' }} />
          <div className="w-1.5 h-1.5 bg-slate-300 rounded-xs" />
          <div className="w-1.5 h-1.5 bg-yellow-100 rounded-xs animate-pulse" style={{ animationDelay: '1.5s' }} />
          <div className="w-1.5 h-1.5 bg-slate-500 rounded-xs" />
          <div className="w-1.5 h-1.5 bg-amber-100 rounded-xs animate-pulse" style={{ animationDelay: '0.8s' }} />
        </div>

        <div className="absolute bottom-[24%] left-[23.5%] md:grid grid-cols-1 gap-y-1 opacity-25 scale-[0.5] hidden">
          <div className="w-2 h-1 bg-yellow-200" />
          <div className="w-2 h-1 bg-yellow-100 animate-pulse" style={{ animationDelay: '0.7s' }} />
          <div className="w-2 h-1 bg-slate-400" />
          <div className="w-2 h-1 bg-yellow-200" />
        </div>

        <div className="absolute bottom-[18%] left-[77.4%] md:grid grid-cols-3 gap-x-0.5 gap-y-1 opacity-45 scale-[0.55] hidden">
          <div className="w-1 h-1.5 bg-blue-300 rounded-xs" />
          <div className="w-1 h-1.5 bg-slate-400 rounded-xs animate-pulse" style={{ animationDelay: '0.9s' }} />
          <div className="w-1 h-1.5 bg-blue-200 rounded-xs" />
          <div className="w-1 h-1.5 bg-slate-300 rounded-xs" />
          <div className="w-1 h-1.5 bg-yellow-200 rounded-xs animate-pulse" style={{ animationDelay: '0.3s' }} />
          <div className="w-1 h-1.5 bg-slate-500 rounded-xs animate-pulse" style={{ animationDelay: '1.4s' }} />
        </div>
      </div>

      {/* 5. FOREGROUND SKYLINE (Near dark giant pillars, metal scaffolds) */}
      <div 
        className="absolute bottom-0 left-0 w-full h-[28%] opacity-90 transition-transform duration-300 ease-out z-[4] skyline-fg-reactive"
        style={{ transform: `translate3d(${fgX}px, ${fgY}px, 0)` }}
      >
        <svg viewBox="0 0 1200 300" preserveAspectRatio="none" className="w-full h-full text-[#03060f] fill-current">
          {/* Heavy nearby structures */}
          <path d="M0,300 L0,180 L80,180 L140,230 L220,230 L250,150 L310,150 L350,210 L500,210 L585,130 L640,130 L690,190 L850,190 L920,110 L990,110 L1040,180 L1200,180 L1200,300 Z" />
        </svg>


      </div>

      {/* Custom Keyframes injection for searchlight sweeps */}
      <style>{`
        @keyframes sweepLeftRight {
          0%, 100% { transform: rotate(-38deg) translateY(0px) scaleX(1); }
          50% { transform: rotate(18deg) translateY(30px) scaleX(1.15); }
        }
        @keyframes sweepRightLeft {
          0%, 100% { transform: rotate(26deg) translateY(20px) scaleX(1.1); }
          50% { transform: rotate(-32deg) translateY(-10px) scaleX(0.9); }
        }
      `}</style>
    </div>
  );
}
