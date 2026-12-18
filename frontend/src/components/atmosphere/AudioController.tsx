import React, { useState, useEffect } from 'react';
import { darkynAudio } from '../../utils/audio';
import { VolumeX, Sliders } from 'lucide-react';

export default function AudioController() {
  const [initialized, setInitialized] = useState(false);
  const [muted, setMuted] = useState(true);
  const [droneVol, setDroneVol] = useState(0.40);
  const [rainVol, setRainVol] = useState(0.20);
  const [windVol, setWindVol] = useState(0.15);
  const [showSliders, setShowSliders] = useState(false);

  // Sync initial mute status
  useEffect(() => {
    setMuted(darkynAudio.isMuted);
    setInitialized(darkynAudio.isInitialized);
  }, []);

  const handleToggleMute = () => {
    if (!initialized) {
      darkynAudio.init();
      setInitialized(true);
      setMuted(false);
      darkynAudio.triggerSubPulse();
    } else {
      const nextMuted = !muted;
      darkynAudio.setMuted(nextMuted);
      setMuted(nextMuted);
      darkynAudio.triggerBeep(nextMuted ? 800 : 1200, 0.05);
    }
  };

  const handleDroneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setDroneVol(val);
    darkynAudio.setDroneVolume(val);
  };

  const handleRainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setRainVol(val);
    darkynAudio.setRainVolume(val);
  };

  const handleWindChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setWindVol(val);
    darkynAudio.setWindVolume(val);
  };

  return (
    <div 
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 select-none"
      id="atmospheric-audio-deck"
    >
      {/* Slider controls layout overlay */}
      {showSliders && initialized && !muted && (
        <div className="flex flex-col gap-2 p-3 bg-[#03050a]/95 border border-slate-800 rounded-lg shadow-2xl backdrop-blur-md text-[10px] text-slate-400 w-32 animate-fade-in font-mono">
          <p className="border-b border-slate-800 pb-1 text-center font-bold text-cyan-400 flex items-center gap-1 justify-center">
            <Sliders size={10} /> AMBIENT_MIX
          </p>
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span>STORM PRESSURE</span>
                <span className="text-white font-bold">{(droneVol * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range" min="0" max="0.9" step="0.05" 
                value={droneVol} onChange={handleDroneChange}
                className="w-full h-1 bg-slate-900 rounded outline-none accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span>ROOFTOP RAIN</span>
                <span className="text-white font-bold">{(rainVol * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range" min="0" max="0.7" step="0.05" 
                value={rainVol} onChange={handleRainChange}
                className="w-full h-1 bg-slate-900 rounded outline-none accent-blue-400 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span>ROOFTOP WIND</span>
                <span className="text-white font-bold">{(windVol * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range" min="0" max="0.6" step="0.05" 
                value={windVol} onChange={handleWindChange}
                className="w-full h-1 bg-slate-900 rounded outline-none accent-teal-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Mixer toggle button */}
      {initialized && !muted && (
        <button
          onClick={() => {
            setShowSliders(!showSliders);
            darkynAudio.triggerBeep(1100, 0.04);
          }}
          className={`px-3 py-2.5 rounded-full border bg-slate-950/90 text-slate-400 hover:text-white flex items-center justify-center transition shadow-lg backdrop-blur cursor-pointer ${showSliders ? 'border-cyan-500/50 text-cyan-400' : 'border-slate-800'}`}
          title="Adjust Procedural Audio Mixer"
        >
          <Sliders size={15} />
        </button>
      )}

      {/* Main Trigger Audio audio node button */}
      <button
        onClick={handleToggleMute}
        className={`px-4 py-2.5 rounded-full border font-mono font-bold text-[10.5px] uppercase tracking-wider flex items-center gap-2 shadow-2xl transition duration-300 backdrop-blur-lg select-none cursor-pointer ${
          !initialized || muted
            ? 'bg-red-950/80 hover:bg-red-900/90 text-red-400 border-red-900/40 animate-pulse animate-eye-glow'
            : 'bg-[#03060f]/90 hover:bg-[#070d1e]/90 text-cyan-400 border-cyan-900/30'
        }`}
        id="soundtrack-master-trigger"
      >
        {(!initialized || muted) ? (
          <>
            <VolumeX size={15} className="animate-pulse" />
            <span>UNMUTE COMMAND AUDIO</span>
          </>
        ) : (
          <>
            <div className="flex items-end gap-0.5 h-3 shrink-0">
              <span className="w-0.5 h-1.5 bg-cyan-400 rounded-sm animate-[eqBar_0.8s_ease-in-out_infinite]" />
              <span className="w-0.5 h-3 bg-cyan-400 rounded-sm animate-[eqBar_1.2s_ease-in-out_infinite_delay-150]" style={{ animationDelay: '0.2s' }} />
              <span className="w-0.5 h-2 bg-cyan-400 rounded-sm animate-[eqBar_1s_ease-in-out_infinite_delay-300]" style={{ animationDelay: '0.4s' }} />
              <span className="w-0.5 h-1 bg-cyan-400 rounded-sm animate-[eqBar_0.7s_ease-in-out_infinite]" />
            </div>
            <span>MUTED_OFF</span>
          </>
        )}
      </button>

      <style>{`
        @keyframes eqBar {
          0%, 100% { height: 4px; }
          50% { height: 12px; }
        }
      `}</style>
    </div>
  );
}
