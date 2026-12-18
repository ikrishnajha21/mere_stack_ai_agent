import React from 'react';
import { darkynAudio } from '../../utils/audio';

interface BatmanFaceSilhouetteProps {
  mouseX: number; // normalized pointer x: -1 to 1
  mouseY: number; // normalized pointer y: -1 to 1
  lightningFlashActive: boolean;
  lightningFlashIntensity: number;
}

export default function BatmanFaceSilhouette({
  mouseX,
  mouseY,
  lightningFlashActive,
  lightningFlashIntensity
}: BatmanFaceSilhouetteProps) {
  // Eye terminal tactical holographic lines
  const eyePhrases = [
    "PROTECT THE CITY",
    "NIGHT SHIELD ACTIVE",
    "ENCRYPTION ENABLED",
    "MONITORING GOTHAM",
    "THREAT DETECTED",
    "CITY SIGNAL ONLINE",
    "SECURE THE NIGHT",
    "SURVEILLANCE ACTIVE"
  ];

  // Precision 3D parallax tilt & shift (smooth cursor reactivity)
  const rotateX = -mouseY * 4.5; // degrees of horizontal tilt
  const rotateY = mouseX * 6.5;  // degrees of vertical rotational pivot
  const shiftX = mouseX * 10;    // horizontal micro translation
  const shiftY = mouseY * 6.0;   // vertical micro translation

  const handleMouseEnter = () => {
    // Cyber-tactical initialization beeps when entering main mask segment
    darkynAudio.triggerBeep(1450, 0.03);
    darkynAudio.triggerBeep(1850, 0.02);
  };

  // Compute physical exposure parameters powered by lightning strikes (supports 60fps CSS variables)
  const rimLightOpacity = lightningFlashActive 
    ? "calc(0.12 + var(--lightning-intensity, 0) * 0.85)" 
    : 0.12;

  const specularReflectionIntensity = lightningFlashActive 
    ? "calc(0.04 + var(--lightning-intensity, 0) * 0.86)" 
    : 0.04;

  const eyeGlowLevel = lightningFlashActive 
    ? "calc(1.0 + var(--lightning-intensity, 0) * 0.72)" 
    : 1.0;

  const surfaceWaterWetness = lightningFlashActive 
    ? "calc(0.35 + var(--lightning-intensity, 0) * 0.65)" 
    : 0.35;

  // Wide imposing bounding box aspect ratios
  return (
    <div className="w-full h-full flex items-center justify-center select-none pointer-events-none transition-all duration-300">
      <div 
        className="relative flex items-center justify-center w-full max-w-[24rem] sm:max-w-[28rem] md:max-w-[32rem] lg:max-w-[36rem] aspect-[600/410] z-20 pointer-events-auto filter drop-shadow-[0_0_80px_rgba(0,0,0,0.99)] animate-breathing"
        style={{
          transform: `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(${shiftX}px, ${shiftY}px, 0)`,
          transition: 'transform 0.5s cubic-bezier(0.15, 0.85, 0.25, 1)',
        }}
        onMouseEnter={handleMouseEnter}
        id="batman-real-cinematic-mask"
      >
        {/* ATMOSPHERIC FOG & SMOKE OVERLAYS FLOATING WITHIN BOUNDING SEGMENT */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10 opacity-30 mix-blend-screen">
          <div className="absolute -bottom-8 -left-8 w-44 h-44 bg-gradient-to-tr from-white/10 to-transparent rounded-full filter blur-3xl animate-fog-drift-slow" />
          <div className="absolute top-10 -right-10 w-48 h-48 bg-gradient-to-bl from-white/8 to-transparent rounded-full filter blur-3xl animate-fog-drift-fast" />
        </div>

        <svg 
          viewBox="0 0 600 410" 
          className="w-full h-full select-none"
        >
          <defs>
            {/* Cinematic composite dark metals & structural carbon */}
            <linearGradient id="helmBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e2230" />
              <stop offset="22%" stopColor="#0a0c14" />
              <stop offset="68%" stopColor="#040508" />
              <stop offset="100%" stopColor="#010102" />
            </linearGradient>

            <linearGradient id="leftSpecularShade" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#31394f" />
              <stop offset="60%" stopColor="#0e111a" />
              <stop offset="100%" stopColor="#020305" />
            </linearGradient>

            <linearGradient id="rightSpecularShade" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#31394f" />
              <stop offset="60%" stopColor="#0e111a" />
              <stop offset="100%" stopColor="#020305" />
            </linearGradient>

            {/* Glowing Pure-White Cyber-Optical HUD Eye Gradients */}
            <radialGradient id="pureEyeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="40%" stopColor="#f8fafc" />
              <stop offset="80%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>

            {/* High-Contrast Lightning Overlay Specular Glimmer */}
            <linearGradient id="lightningHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0)" />
              <stop offset="45%" stopColor="rgba(255, 255, 255, 0.45)" />
              <stop offset="50%" stopColor="rgba(255, 255, 255, 0.95)" />
              <stop offset="55%" stopColor="rgba(255, 255, 255, 0.45)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
            </linearGradient>

            {/* Micro Carbon Tactical Plating Underlay Grid */}
            <pattern id="tacticalGridPattern" width="4.5" height="4.5" patternUnits="userSpaceOnUse">
              <rect width="4.5" height="4.5" fill="#010204" />
              <polygon points="0,2.25 2.25,0 4.5,2.25 2.25,4.5" fill="#090c15" />
              <circle cx="2.25" cy="2.25" r="0.65" fill="#030406" />
            </pattern>

            {/* Sharp Aggressive Eye Clipping Grids */}
            <clipPath id="leftEyeClipPath">
              <path d="M 170,278 C 195,266 225,264 245,290 C 225,295 195,298 170,278 Z" />
            </clipPath>

            <clipPath id="rightEyeClipPath">
              <path d="M 430,278 C 405,266 375,264 355,290 C 375,295 405,298 430,278 Z" />
            </clipPath>

            {/* Natural wet rainwater stream path indicator */}
            <linearGradient id="rainRunoffFlow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.7)" />
              <stop offset="60%" stopColor="rgba(224, 242, 254, 0.25)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
            </linearGradient>
          </defs>

          {/* BACKWARDS STORM ATMOSPHERIC GLOW (Rim projection outline) */}
          <path 
            d="M 300,100
               C 240,100 180,125 155,160
               L 115,10
               C 112,80 90,200 85,260
               C 80,310 95,335 125,360
               C 160,380 200,375 240,355
               L 282,385
               L 300,398
               L 318,385
               L 360,355
               C 400,375 440,380 475,360
               C 505,335 520,310 515,260
               C 510,200 488,80 485,10
               L 445,160
               C 420,125 360,100 300,100 Z" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.08)" 
            strokeWidth="20" 
            className="blur-2xl"
          />

          {/* ========================================== */}
          {/* 1. PRIMARY CINEMATIC MASK UPPER SOLID SECTION */}
          {/* ========================================== */}
          <path 
            d="M 300,100
               C 240,100 180,125 155,160
               L 115,10
               C 112,80 90,200 85,260
               C 80,310 95,335 125,360
               C 160,380 200,375 240,355
               L 282,385
               L 300,398
               L 318,385
               L 360,355
               C 400,375 440,380 475,360
               C 505,335 520,310 515,260
               C 510,200 488,80 485,10
               L 445,160
               C 420,125 360,100 300,100 Z" 
            fill="url(#helmBaseGrad)"
            stroke="#010103"
            strokeWidth="5"
          />

          {/* Core tactical carbon micro fabric pattern layer */}
          <path 
            d="M 300,100
               C 240,100 180,125 155,160
               L 115,10
               C 112,80 90,200 85,260
               C 80,310 95,335 125,360
               C 160,380 200,375 240,355
               L 282,385
               L 300,398
               L 318,385
               L 360,355
               C 400,375 440,380 475,360
               C 505,335 520,310 515,260
               C 510,200 488,80 485,10
               L 445,160
               C 420,125 360,100 300,100 Z" 
            fill="url(#tacticalGridPattern)"
            opacity="0.32"
          />

          {/* INTENSE LIGHTNING SURFACE EMERGENCE REVEAL COVER (Contours revealed in blue-white flare) */}
          <path 
            d="M 300,100
               C 240,100 180,125 155,160
               L 115,10
               C 112,80 90,200 85,260
               C 80,310 95,335 125,360
               C 160,380 200,375 240,355
               L 282,385
               L 300,398
               L 318,385
               L 360,355
               C 400,375 440,380 475,360
               C 505,335 520,310 515,260
               C 510,200 488,80 485,10
               L 445,160
               C 420,125 360,100 300,100 Z" 
            fill="rgba(191, 219, 254, 0.42)"
            style={{
              opacity: "calc(var(--lightning-intensity, 0) * 0.95)",
              mixBlendMode: "color-dodge"
            }}
          />

          {/* ========================================== */}
          {/* 2. 3D SPECULAR HIGHLIGHTS & DOME SHADING  */}
          {/* ========================================== */}
          {/* High gloss reflections modeling metallic depth curvatures */}
          <path 
            d="M 300,100 C 240,100 180,125 155,160 L 300,160 Z" 
            fill="url(#leftSpecularShade)" 
            opacity="0.85"
          />
          <path 
            d="M 300,100 C 360,100 420,125 445,160 L 300,160 Z" 
            fill="url(#rightSpecularShade)" 
            opacity="0.85"
          />

          {/* Spliced central spine structural ridge highlight */}
          <line x1="300" y1="100" x2="300" y2="300" stroke="#000000" strokeWidth="4" />
          <line 
            x1="300" 
            y1="100" 
            x2="300" 
            y2="300" 
            stroke="rgba(255, 255, 255, 0.45)" 
            strokeWidth="1.2" 
            style={{ opacity: rimLightOpacity }} 
          />

          {/* Symmetrical sharp technical metallic plate facets */}
          <path d="M 155,160 C 160,220 120,250 85,260" fill="none" stroke="#000000" strokeWidth="3" />
          <path d="M 445,160 C 440,220 480,250 515,260" fill="none" stroke="#000000" strokeWidth="3" />

          {/* Armor plating specular highlight sweeps */}
          <path 
            d="M 155,160 C 160,220 120,250 85,260" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.35)" 
            strokeWidth="1" 
            style={{ opacity: specularReflectionIntensity }} 
          />
          <path 
            d="M 445,160 C 440,220 480,250 515,260" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.35)" 
            strokeWidth="1" 
            style={{ opacity: specularReflectionIntensity }} 
          />

          {/* Left/Right outer cheek plate armor grooves */}
          <path d="M 85,260 C 115,290 180,285 240,355" fill="none" stroke="#000000" strokeWidth="3.5" />
          <path d="M 515,260 C 485,290 420,285 360,355" fill="none" stroke="#000000" strokeWidth="3.5" />

          {/* Specular lining on cheek cuts */}
          <path 
            d="M 85,260 C 115,290 180,285 240,355" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.25)" 
            strokeWidth="1" 
            style={{ opacity: specularReflectionIntensity }} 
          />
          <path 
            d="M 515,260 C 485,290 420,285 360,355" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.25)" 
            strokeWidth="1" 
            style={{ opacity: specularReflectionIntensity }} 
          />

          {/* ========================================== */}
          {/* 3. ARMOR EYEBROW CHANNELS & NOSE BRIDGE   */}
          {/* ========================================== */}
          {/* Frowning, severe armor ridges above optical visor elements */}
          <path d="M 140,240 C 200,262 270,266 300,266 C 330,266 400,262 460,240 L 410,220 C 340,230 300,230 300,230 C 300,230 260,230 190,220 Z" fill="#020305" stroke="#000000" strokeWidth="3" />
          
          {/* High specular brow line catching storm lightning bursts */}
          <path 
            d="M 140,240 C 200,262 270,266 300,266" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.8)" 
            strokeWidth="1.5" 
            style={{ opacity: rimLightOpacity }} 
          />
          <path 
            d="M 460,240 C 400,262 330,266 300,266" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.8)" 
            strokeWidth="1.5" 
            style={{ opacity: rimLightOpacity }} 
          />

          {/* Broad, physical nose ridge bevels */}
          <polygon points="300,266 282,385 300,398 318,385" fill="#040608" stroke="#000000" strokeWidth="2" />
          <polygon points="300,266 282,385 300,398 318,385" fill="url(#leftSpecularShade)" opacity="0.4" />

          {/* Symmetrical deep ocular shadow slots (environmental occlusion) */}
          <path d="M 170,278 C 190,250 225,250 245,290 Z" fill="#000000" opacity="0.95" />
          <path d="M 430,278 C 410,250 375,250 355,290 Z" fill="#000000" opacity="0.95" />

          {/* ========================================== */}
          {/* 4. INTENSE GLOWING WHITE HUD OPTIC EYES    */}
          {/* ========================================== */}
          {/* Volumetric optic outer bloom lightning flares */}
          <path 
            d="M 170,278 C 195,266 225,264 245,290 C 225,295 195,298 170,278 Z" 
            fill="#ffffff"
            style={{ 
              opacity: "calc(var(--lightning-intensity, 0) * 0.48)",
              filter: "blur(7px)",
              mixBlendMode: "screen"
            }} 
          />
          <path 
            d="M 430,278 C 405,266 375,264 355,290 C 375,295 405,298 430,278 Z" 
            fill="#ffffff"
            style={{ 
              opacity: "calc(var(--lightning-intensity, 0) * 0.48)",
              filter: "blur(7px)",
              mixBlendMode: "screen"
            }} 
          />

          {/* Left glowing white optical element */}
          <path 
            d="M 170,278 C 195,266 225,264 245,290 C 225,295 195,298 170,278 Z" 
            fill="url(#pureEyeGlow)" 
            style={{ 
              filter: `brightness(${eyeGlowLevel}) drop-shadow(0 0 16px rgba(255,255,255,0.98))` 
            }} 
          />
          {/* Right glowing white optical element */}
          <path 
            d="M 430,278 C 405,266 375,264 355,290 C 375,295 405,298 430,278 Z" 
            fill="url(#pureEyeGlow)" 
            style={{ 
              filter: `brightness(${eyeGlowLevel}) drop-shadow(0 0 16px rgba(255,255,255,0.98))` 
            }} 
          />

          {/* HOLOGRAPHIC DIAGNOSTIC TACTICAL DATA FEEDS SCROLLING INSIDE VISORS */}
          <g clipPath="url(#leftEyeClipPath)">
            {/* Structural target coordinate lines */}
            <line x1="180" y1="250" x2="180" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="205" y1="250" x2="205" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="230" y1="250" x2="230" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="160" y1="280" x2="260" y2="280" stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" />

            {/* scrolling textual telemetry strings */}
            <g>
              <text 
                x="0" 
                y="283" 
                fontSize="4.8" 
                fontFamily="monospace" 
                fontWeight="900" 
                fill="#000000" 
                opacity="0.9"
                style={{
                  letterSpacing: '1.2px',
                  animation: 'textScrollLeft 16s linear infinite'
                }}
              >
                {eyePhrases.join(" || ")}
              </text>
            </g>
          </g>

          <g clipPath="url(#rightEyeClipPath)">
            {/* Structural target coordinate lines */}
            <line x1="370" y1="250" x2="370" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="395" y1="250" x2="395" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="420" y1="250" x2="420" y2="310" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="340" y1="280" x2="440" y2="280" stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" />

            {/* scrolling textual telemetry strings */}
            <g>
              <text 
                x="-250" 
                y="283" 
                fontSize="4.8" 
                fontFamily="monospace" 
                fontWeight="900" 
                fill="#000000" 
                opacity="0.9"
                style={{
                  letterSpacing: '1.2px',
                  animation: 'textScrollLeft 18s linear infinite'
                }}
              >
                {eyePhrases.slice().reverse().join(" || ")}
              </text>
            </g>
          </g>

          {/* High glint specular dots in visual center core */}
          <ellipse cx="178" cy="275" rx="3.5" ry="0.65" fill="#ffffff" transform="rotate(-10, 178, 275)" />
          <ellipse cx="422" cy="275" rx="3.5" ry="0.65" fill="#ffffff" transform="rotate(10, 422, 275)" />

          {/* ========================================== */}
          {/* 5. METEOROLOGICAL RAIN STREAM TRAILS       */}
          {/* ========================================== */}
          <g style={{ opacity: surfaceWaterWetness }}>
            {/* Smooth animated active waterways sliding down left/right dome lobes */}
            <path 
              d="M 230,120 L 225,230" 
              stroke="url(#rainRunoffFlow)" 
              strokeWidth="1.2" 
              strokeLinecap="round" 
              className="animate-rain-slide-a"
              style={{ strokeDasharray: '120', strokeDashoffset: '0' }}
            />
            <path 
              d="M 370,120 L 375,230" 
              stroke="url(#rainRunoffFlow)" 
              strokeWidth="1.2" 
              strokeLinecap="round" 
              className="animate-rain-slide-b"
              style={{ strokeDasharray: '120', strokeDashoffset: '40' }}
            />
            <path 
              d="M 300,266 L 300,375" 
              stroke="url(#rainRunoffFlow)" 
              strokeWidth="1.5" 
              strokeLinecap="round" 
              className="animate-rain-slide-c"
              style={{ strokeDasharray: '120', strokeDashoffset: '15' }}
            />

            {/* Refined static glistening droplets positioned along ridges */}
            <circle cx="215" cy="165" r="1.5" fill="#ffffff" opacity="0.8" />
            <circle cx="385" cy="165" r="1.5" fill="#ffffff" opacity="0.8" />
            <circle cx="165" cy="230" r="1.8" fill="#ffffff" opacity="0.9" />
            <circle cx="435" cy="230" r="1.8" fill="#ffffff" opacity="0.9" />
            <circle cx="282" cy="300" r="1.5" fill="#ffffff" opacity="0.85" />
            <circle cx="318" cy="300" r="1.5" fill="#ffffff" opacity="0.85" />
          </g>

          {/* Subtle micro battle carbon scars */}
          <g opacity="0.45">
            <path d="M 255,140 L 265,160" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 255,140 L 265,160" stroke="#ffffff" strokeWidth="0.64" strokeLinecap="round" />

            <path d="M 345,140 L 335,160" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 345,140 L 335,160" stroke="#ffffff" strokeWidth="0.64" strokeLinecap="round" />
          </g>

          {/* OUTWARD VOLUMETRIC RIM EDGE HIGHLIGHTS (Perfect illumination on lightning strikes) */}
          <path 
            d="M 300,100
               C 240,100 180,125 155,160
               L 115,10
               C 112,80 90,200 85,260
               C 80,310 95,335 125,360
               C 160,380 200,375 240,355
               L 282,385
               L 300,398
               L 318,385
               L 360,355
               C 400,375 440,380 475,360
               C 505,335 520,310 515,260
               C 510,200 488,80 485,10
               L 445,160
               C 420,125 360,100 300,100 Z" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.95)" 
            strokeWidth="2.5" 
            style={{ opacity: rimLightOpacity }} 
            className="transition-opacity duration-150"
          />
        </svg>

        {/* Ambient storm ashes and holographic scanning grids */}
        <div className="absolute inset-x-8 inset-y-16 pointer-events-none mix-blend-screen opacity-30">
          <div className="absolute top-[20%] left-[25%] w-1.5 h-1.5 rounded-full bg-white/40 animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute bottom-[25%] right-[22%] w-1 h-1 rounded-full bg-white/30 animate-pulse" style={{ animationDuration: '6s' }} />
        </div>
      </div>

      <style>{`
        @keyframes textScrollLeft {
          0% { transform: translateX(110px); }
          100% { transform: translateX(-1100px); }
        }

        /* Ambient Breathing Cycle */
        @keyframes breathingScale {
          0%, 100% { transform: scale(1) translateY(0); }
          50% { transform: scale(1.018) translateY(-3px); }
        }
        .animate-breathing {
          animation: breathingScale 6.5s ease-in-out infinite;
        }

        /* Hydrometric runoff slider stream keyframes */
        @keyframes rainSlideRun {
          0% { stroke-dashoffset: 240; }
          100% { stroke-dashoffset: 0; }
        }
        .animate-rain-slide-a {
          animation: rainSlideRun 4s linear infinite;
        }
        .animate-rain-slide-b {
          animation: rainSlideRun 4.8s linear infinite;
        }
        .animate-rain-slide-c {
          animation: rainSlideRun 5.5s linear infinite;
        }

        /* Dynamic horizontal fog/smoke drift loops */
        @keyframes fogDriftSlow {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(15px, -12px) scale(1.12); }
        }
        @keyframes fogDriftFast {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-18px, 10px) scale(1.15); }
        }
        .animate-fog-drift-slow {
          animation: fogDriftSlow 11s ease-in-out infinite;
        }
        .animate-fog-drift-fast {
          animation: fogDriftFast 8s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
