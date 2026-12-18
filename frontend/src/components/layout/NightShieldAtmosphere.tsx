import React, { useEffect, useState } from 'react';
import GothamSkyline from '../atmosphere/GothamSkyline';
import StormCanvas from '../atmosphere/StormCanvas';

interface NightShieldAtmosphereProps {
  isLightningActive: boolean;
  flashIntensity: number;
  onLightningTriggered: () => void;
  onLightningFlashIntensity: (intensity: number) => void;
  dimmedForWorkspace?: boolean;
  enableParallax?: boolean;
}

export default function NightShieldAtmosphere({
  isLightningActive,
  flashIntensity,
  onLightningTriggered,
  onLightningFlashIntensity,
  dimmedForWorkspace = false,
  enableParallax = true,
}: NightShieldAtmosphereProps) {
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!enableParallax) return;
    const handleWindowMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;
      setCoords({ x, y });
    };
    const handleWindowMouseLeave = () => {
      setCoords({ x: 0, y: 0 });
    };
    window.addEventListener('mousemove', handleWindowMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleWindowMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseleave', handleWindowMouseLeave);
    };
  }, [enableParallax]);

  useEffect(() => {
    let animId: number;
    const lerp = () => {
      setParallax((prev) => ({
        x: prev.x + (coords.x - prev.x) * 0.08,
        y: prev.y + (coords.y - prev.y) * 0.08,
      }));
      animId = requestAnimationFrame(lerp);
    };
    animId = requestAnimationFrame(lerp);
    return () => cancelAnimationFrame(animId);
  }, [coords]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0"
      aria-hidden="true"
      id="night-shield-persistent-atmosphere"
    >
      {/* 1. Parallax Gotham City Skyline, Searchlights & Atmospheric Fog Interlayer */}
      <GothamSkyline
        parallaxX={parallax.x * (dimmedForWorkspace ? 12 : 24)}
        parallaxY={parallax.y * (dimmedForWorkspace ? 9 : 18)}
        flashActive={isLightningActive}
        flashIntensity={flashIntensity}
      />

      {/* 2. Real-time Rain, Mist & Lightning Storm Canvas */}
      <StormCanvas
        windSpeed={65}
        rainIntensity={7}
        isLightningActive={isLightningActive}
        onLightningTriggered={onLightningTriggered}
        onLightningFlashIntensity={onLightningFlashIntensity}
      />

      {/* 3. Subtle Global Atmospheric Fog Layer */}
      <div className="absolute inset-0 pointer-events-none z-[12] overflow-hidden global-fog-layer">
        <div className="global-fog-veil absolute inset-[-8%]" />
        <div className="global-fog-wisp-a absolute inset-y-0 -left-[25%] w-[150%]" />
        <div className="global-fog-wisp-b absolute inset-y-0 -left-[25%] w-[150%]" />
      </div>

      {/* 4. Lightning Flash Background Flare */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-75 z-[15]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(147,197,253,0.18) 0%, transparent 80%)',
          opacity: isLightningActive ? flashIntensity : 0,
        }}
      />

      {/* 5. Wet-Glass Lens Drip Layers */}
      <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden opacity-30">
        <div
          className="wet-glass-dripping left-[8%]"
          style={{ animationDelay: '0.2s', animationDuration: '11s' }}
        />
        <div
          className="wet-glass-dripping left-[24%]"
          style={{ animationDelay: '3.4s', animationDuration: '15s' }}
        />
        <div
          className="wet-glass-dripping left-[42%]"
          style={{ animationDelay: '1.5s', animationDuration: '9s' }}
        />
        <div
          className="wet-glass-dripping left-[58%]"
          style={{ animationDelay: '7.1s', animationDuration: '13s' }}
        />
        <div
          className="wet-glass-dripping left-[76%]"
          style={{ animationDelay: '4.8s', animationDuration: '16s' }}
        />
        <div
          className="wet-glass-dripping left-[91%]"
          style={{ animationDelay: '2.0s', animationDuration: '10s' }}
        />
      </div>

      {/* 6. Calibrated Workspace Readability Scrim (softly balances rain/lightning behind dashboard UI) */}
      <div
        className={`absolute inset-0 z-[22] transition-opacity duration-500 ${
          dimmedForWorkspace ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(2, 2, 5, 0.42) 0%, rgba(2, 2, 5, 0.68) 100%)',
        }}
      />
    </div>
  );
}
