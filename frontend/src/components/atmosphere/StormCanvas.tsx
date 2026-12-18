import React, { useEffect, useRef, useState } from 'react';
import { darkynAudio } from '../../utils/audio';

interface StormCanvasProps {
  windSpeed: number; // in km/h, determines angle and speed
  rainIntensity: number; // 0 (none) to 10 (storm)
  isLightningActive: boolean;
  onLightningTriggered?: () => void;
  onLightningFlashIntensity?: (intensity: number) => void;
}

export default function StormCanvas({
  windSpeed,
  rainIntensity,
  isLightningActive,
  onLightningTriggered,
  onLightningFlashIntensity
}: StormCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lightningTimerRef = useRef<any | null>(null);
  
  // Animation state ref to avoid closure bottlenecks in requestAnimationFrame
  const stateRef = useRef({
    windAngle: (windSpeed / 100) * 0.3, // rain tilt
    rainCount: rainIntensity * 35,
    flashProgress: 0,
    flashIntensity: 0,
    flashStartTime: 0,
    isLightningTriggered: false,
    fogReveal: 0,
    particles: [] as Array<{
      x: number;
      y: number;
      speed: number;
      length: number;
      opacity: number;
      depth: number; // 0 (background) to 2 (foreground)
    }>,
    mist: [] as Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      opacity: number;
    }>
  });

  // Track size response
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  useEffect(() => {
    stateRef.current.windAngle = (windSpeed / 100) * 0.25;
    stateRef.current.rainCount = rainIntensity * 35;
  }, [windSpeed, rainIntensity]);

  // Handle Lightning trigger prop
  useEffect(() => {
    if (isLightningActive) {
      triggerFlash();
    }
  }, [isLightningActive]);

  const triggerFlash = () => {
    stateRef.current.flashStartTime = performance.now();
    stateRef.current.isLightningTriggered = true;
    
    // Choose randomized peak power for lightning intensity
    const intensity = 0.72 + Math.random() * 0.28;
    stateRef.current.flashIntensity = intensity;
    
    // Propagate flash intensity for coordinated effects or sound
    if (onLightningFlashIntensity) {
      onLightningFlashIntensity(intensity);
    }

    // Trigger thunder with realistic physics-based atmospheric acoustic delay (0.5s - 3s)
    const thunderDelay = 500 + Math.random() * 2500;
    setTimeout(() => {
      darkynAudio.triggerThunder(intensity);
    }, thunderDelay);
  };

  // Automated organic lightning intervals
  useEffect(() => {
    const triggerRandomLightning = () => {
      // Trigger lightning randomly strictly every 8 to 15 seconds
      if (onLightningTriggered) {
        onLightningTriggered();
      } else {
        triggerFlash();
      }
      
      const nextDelay = 8000 + Math.random() * 7000;
      lightningTimerRef.current = setTimeout(triggerRandomLightning, nextDelay);
    };

    // First initial trigger between 7 to 11 seconds
    lightningTimerRef.current = setTimeout(triggerRandomLightning, 7000 + Math.random() * 4000);
    return () => {
      if (lightningTimerRef.current) {
        clearTimeout(lightningTimerRef.current);
      }
    };
  }, [onLightningTriggered]);

  // Responsive boundary detection via ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Set up particle pools
  useEffect(() => {
    const { width, height } = dimensions;
    const state = stateRef.current;
    
    // Generate Rain layers
    const targetCount = 300;
    const newParticles = [];
    for (let i = 0; i < targetCount; i++) {
      const depth = Math.random() * 3;
      newParticles.push({
        x: Math.random() * width * 1.5 - (width * 0.25),
        y: Math.random() * height - height,
        speed: 12 + Math.random() * 14 + (depth * 4),
        length: 15 + Math.random() * 25 + (depth * 5),
        opacity: 0.15 + (depth * 0.25),
        depth
      });
    }

    // Generate Fog/mist/dust particles
    const newMist = [];
    for (let i = 0; i < 40; i++) {
      newMist.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4 + (windSpeed / 80),
        vy: (Math.random() - 0.3) * 0.2,
        size: 3 + Math.random() * 6,
        opacity: 0.05 + Math.random() * 0.15
      });
    }

    state.particles = newParticles;
    state.mist = newMist;
  }, [dimensions]);

  // Framerate loop setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    let lastTime = performance.now();

    const render = (time: number) => {
      const delta = Math.min((time - lastTime) / 16.666, 3.0); // capped delta
      lastTime = time;

      const { width, height } = canvas;
      const state = stateRef.current;

      // Handle realistic multi-stage lightning pulses (Stage 1 -> Stage 2 x2 -> Stage 3 fade)
      let currentFlash = 0;
      let drawBolt = false;
      let boltX = width * 0.5;

      if (state.isLightningTriggered && state.flashStartTime > 0) {
        const elapsed = time - state.flashStartTime;
        const duration = 650; // 650ms total high-fidelity lightning strike event

        if (elapsed < duration) {
          if (elapsed >= 0 && elapsed < 120) {
            // Stage 1: Distant sky pre-discharge cloud glow
            const progress = elapsed / 120;
            currentFlash = Math.sin(progress * Math.PI) * 0.28 * state.flashIntensity;
          } else if (elapsed >= 120 && elapsed < 280) {
            // Stage 2: First sharp lightning stroke discharge
            const stageElapsed = elapsed - 120;
            if (stageElapsed < 25) {
              // Rapid peak
              currentFlash = (0.05 + (stageElapsed / 25) * 0.8) * state.flashIntensity;
            } else {
              // Quick decay
              const decayProgress = (stageElapsed - 25) / 135;
              currentFlash = (0.85 - decayProgress * 0.65) * state.flashIntensity;
            }
            
            // Draw first lightning bolt in an exact 100ms window
            if (stageElapsed >= 10 && stageElapsed < 110) {
              drawBolt = true;
              const seed = Math.sin(state.flashStartTime) * 5432;
              const fraction = seed - Math.floor(seed);
              boltX = width * 0.18 + fraction * (width * 0.64);
            }
          } else if (elapsed >= 280 && elapsed < 420) {
            // Stage 2 Continued: Second major back-voltage main return stroke peak
            const stageElapsed = elapsed - 280;
            if (stageElapsed < 20) {
              // Hyper-fast onset
              currentFlash = (0.2 + (stageElapsed / 20) * 0.8) * state.flashIntensity;
            } else {
              // Decay to trailing rumbles
              const decayProgress = (stageElapsed - 20) / 120;
              currentFlash = (1.0 - decayProgress * 0.55) * state.flashIntensity;
            }

            // Draw second return strike in an exact 100ms window at a slightly shifted position
            if (stageElapsed >= 0 && stageElapsed < 100) {
              drawBolt = true;
              const seed = Math.sin(state.flashStartTime + 15) * 8765;
              const fraction = seed - Math.floor(seed);
              boltX = width * 0.18 + fraction * (width * 0.64);
            }
          } else {
            // Stage 3: Rolling ion trailing fade
            const stageElapsed = elapsed - 420;
            const progress = stageElapsed / 230; // remaining 230ms
            currentFlash = (0.45 * Math.cos(progress * Math.PI / 2)) * state.flashIntensity;
          }
        } else {
          // Reset trigger states upon timer completion
          state.isLightningTriggered = false;
          state.flashStartTime = 0;
          currentFlash = 0;
        }
      }

      // Compute smoothed atmospheric fog dispersion / reveal envelope (fast onset, few-hundred-ms decay)
      const targetFogReveal = Math.min(1, currentFlash * 1.15);
      if (targetFogReveal > state.fogReveal) {
        state.fogReveal += (targetFogReveal - state.fogReveal) * Math.min(1, 0.42 * delta);
      } else {
        state.fogReveal *= Math.pow(0.91, delta);
        if (state.fogReveal < 0.003 && currentFlash === 0) {
          state.fogReveal = 0;
        }
      }

      // Sync computed frame lightning intensity and fog reveal directly to hardware-responsive CSS properties
      document.documentElement.style.setProperty('--lightning-intensity', currentFlash.toFixed(4));
      document.documentElement.style.setProperty('--lightning-opacity', (currentFlash * 0.85).toFixed(4));
      document.documentElement.style.setProperty('--fog-reveal', state.fogReveal.toFixed(4));

      // Base black clearing or backlit blue sky depending on lightning
      ctx.clearRect(0, 0, width, height);

      if (currentFlash > 0.01) {
        // Draw lightning sky backlight glow (cinematic blue-white bloom)
        const glowR = Math.floor(190 + currentFlash * 65);
        const glowG = Math.floor(215 + currentFlash * 40);
        const glowB = Math.floor(255);
        ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${currentFlash * 0.35})`;
        ctx.fillRect(0, 0, width, height);
        
        // Render physical glowing branching lightning bolt when triggered
        if (drawBolt) {
          ctx.save();
          ctx.beginPath();
          ctx.shadowColor = 'rgba(191, 219, 254, 0.9)';
          ctx.shadowBlur = 25 + Math.random() * 20;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5 + Math.random() * 2.5;

          let currentX = boltX;
          let currentY = 0;
          ctx.moveTo(currentX, currentY);

          const segments = 14;
          const segmentHeight = (height * 0.82) / segments;

          for (let s = 0; s < segments; s++) {
            const nextY = currentY + segmentHeight;
            // Create organic zig-zag pattern
            const bend = Math.sin((boltX + s) * 1.8) * 15;
            const nextX = currentX + bend + (Math.random() - 0.5) * 35;
            
            ctx.lineTo(nextX, nextY);

            // Draw branching tendrils
            if (s > 2 && s < segments - 2 && Math.random() > 0.76) {
              ctx.stroke(); // Draw parent up to now
              
              ctx.beginPath();
              ctx.strokeStyle = 'rgba(191, 219, 254, 0.75)';
              ctx.shadowColor = 'rgba(191, 219, 254, 0.5)';
              ctx.shadowBlur = 10;
              ctx.lineWidth = 1.0;
              ctx.moveTo(nextX, nextY);

              let bx = nextX;
              let by = nextY;
              const tendrilSegments = 5;
              const angleDir = Math.random() > 0.5 ? 1 : -1;

              for (let t = 0; t < tendrilSegments; t++) {
                by += segmentHeight * 0.65;
                bx += angleDir * 18 + (Math.random() - 0.5) * 14;
                ctx.lineTo(bx, by);
              }
              ctx.stroke();

              // Reset parent brush settings and resume
              ctx.beginPath();
              ctx.strokeStyle = '#ffffff';
              ctx.shadowColor = 'rgba(191, 219, 254, 0.9)';
              ctx.shadowBlur = 25 + Math.random() * 20;
              ctx.lineWidth = 1.8;
              ctx.moveTo(nextX, nextY);
            }

            currentX = nextX;
            currentY = nextY;
          }
          ctx.stroke();
          ctx.restore();
        }

        // Random horizontal scan and side-flash branch bursts during lightning peaks
        if (currentFlash > 0.4 && Math.random() > 0.65) {
          ctx.strokeStyle = `rgba(239, 246, 255, ${currentFlash * 0.45})`;
          ctx.lineWidth = 1 + Math.random() * 2.5;
          ctx.beginPath();
          const scanY = Math.random() * height;
          ctx.moveTo(0, scanY);
          ctx.lineTo(width, scanY);
          ctx.stroke();
        }
      }

      // Draw Mist and Fog drifting with the wind
      ctx.fillStyle = `rgba(30, 41, 59, 1)`;
      state.mist.forEach((m) => {
        m.x += m.vx * delta;
        m.y += m.vy * delta;

        // Wrap boundaries
        if (m.x > width) m.x = 0;
        if (m.x < 0) m.x = width;
        if (m.y > height) m.y = 0;
        if (m.y < 0) m.y = height;

        // Draw soft fuzzy ambient cloud particle
        const mistAlpha = m.opacity * (1 + currentFlash * 0.65);
        ctx.fillStyle = `rgba(148, 163, 184, ${mistAlpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * (1 + currentFlash * 0.25), 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw and animate heavy realistic Rain particles
      const currentWind = state.windAngle;
      const countToDraw = Math.min(state.rainCount * 2.5, state.particles.length);

      for (let i = 0; i < countToDraw; i++) {
        const p = state.particles[i];

        // Dynamically boost particle velocity/speed during lightning flash peaked bursts (gust downpours)
        const speedMultiplier = 1.0 + (currentFlash * 0.55);

        // Move particle with accelerated speed
        p.y += p.speed * speedMultiplier * delta;
        p.x += p.speed * speedMultiplier * currentWind * delta;

        // Reset particle on collision
        if (p.y > height + 20 || p.x > width + 50 || p.x < -50) {
          p.y = Math.random() * -50 - 20;
          p.x = Math.random() * width * 1.4 - (width * 0.2);
          p.speed = 14 + Math.random() * 12 + (p.depth * 3);
        }

        // Draw rain streaks with reflection highlights and shimmer when lightning strikes
        ctx.beginPath();
        const splashGlow = currentFlash * p.depth * 0.35;
        
        // Thicker and brighter water streaks upon lightning strikes (Atmospheric depth)
        if (currentFlash > 0.05) {
          // Dynamically increase rain viscosity and opacity based on flash intensity
          const dynamicOpacity = Math.min(1.0, (p.opacity * (1.1 + currentFlash * 0.6)) + splashGlow);
          ctx.strokeStyle = `rgba(219, 234, 254, ${dynamicOpacity})`;
          ctx.lineWidth = (0.5 + p.depth * 0.6) * (1.0 + currentFlash * 0.95);
        } else {
          ctx.strokeStyle = `rgba(147, 197, 253, ${p.opacity * 0.4})`;
          ctx.lineWidth = 0.5 + p.depth * 0.6;
        }
        
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + (p.length * currentWind), p.y + p.length);
        ctx.stroke();

        // Overlay tiny splash on visual ground plane (height * 0.85 to 0.98)
        if (p.y > height * 0.85 && Math.random() > 0.85) {
          ctx.beginPath();
          const splashAlpha = p.opacity * (0.3 + currentFlash * 0.5);
          ctx.strokeStyle = `rgba(191, 219, 254, ${splashAlpha})`;
          ctx.lineWidth = 0.5 + (currentFlash * 0.5);
          ctx.arc(p.x, p.y, (2 + Math.random() * 3) * (1.0 + currentFlash * 0.3), Math.PI, 0);
          ctx.stroke();
        }
      }

      animFrame = requestAnimationFrame(render);
    };

    animFrame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animFrame);
    };
  }, [dimensions]);

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-10"
      id="storm-canvas-container"
    >
      <canvas
        id="storm-physics-canvas"
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full mix-blend-screen opacity-75"
      />
    </div>
  );
}
