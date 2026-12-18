// Web Audio API procedural sound synthesizer for Project Darkyn
class DarkynAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;

  // Sound nodes
  private droneSource: AudioBufferSourceNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;

  // Playback states
  public isInitialized = false;
  public isMuted = true;

  constructor() {}

  // Lazily initialize context upon user interaction
  public init() {
    if (this.isInitialized) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Initialize individual gains
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      this.droneGain.connect(this.masterGain);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      this.rainGain.connect(this.masterGain);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      this.windGain.connect(this.masterGain);

      // Start core generators
      this.setupBroodingDrone();
      this.setupProceduralRain();
      this.setupProceduralWind();

      this.isInitialized = true;
      this.setMuted(false);
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  // Organic Barometric Atmospheric Pressure & Storm City Wash (Low range brown-noise natural wind swells)
  private setupBroodingDrone() {
    if (!this.ctx || !this.droneGain) return;

    const bufferSize = this.ctx.sampleRate * 4.0;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2.0 - 1.0;
      // Deep brown-noise filter approximation for natural weight and density
      lastOut = 0.98 * lastOut + 0.02 * white;
      output[i] = lastOut * 4.0;
    }

    this.droneSource = this.ctx.createBufferSource();
    this.droneSource.buffer = noiseBuffer;
    this.droneSource.loop = true;

    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.setValueAtTime(65, this.ctx.currentTime); // Deeper lower cut to remove synthetic hum pitches
    this.droneFilter.Q.setValueAtTime(1.0, this.ctx.currentTime); // Organic non-ringing resonance

    // Slow LFO to mimic organic barometric shifting and wave pressures
    this.lfo = this.ctx.createOscillator();
    this.lfo.frequency.setValueAtTime(0.04, this.ctx.currentTime); // Dynamic 0.04Hz cycles (25-second gentle ebbs)

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(20, this.ctx.currentTime); // Modulate cut-off +/- 20Hz (runs 45Hz - 85Hz)

    this.lfo.connect(lfoGain);
    lfoGain.connect(this.droneFilter.frequency);

    this.droneSource.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);

    this.droneSource.start();
    this.lfo.start();
  }

  // Realistic Procedural Rain (White/Pink noise filter splatter)
  private setupProceduralRain() {
    if (!this.ctx || !this.rainGain) return;

    // Generate custom white noise buffer
    const bufferSize = this.ctx.sampleRate * 2.0; // 2 seconds of noise
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2.0 - 1.0;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    // Filter to shape into heavy atmospheric rainfall sound
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);
    rainFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);

    // Additional lowpass filter to make it sound dark and ambient
    const rainLowPass = this.ctx.createBiquadFilter();
    rainLowPass.type = "lowpass";
    rainLowPass.frequency.setValueAtTime(3200, this.ctx.currentTime);

    noiseSource.connect(rainFilter);
    rainFilter.connect(rainLowPass);
    rainLowPass.connect(this.rainGain);

    noiseSource.start();
  }

  // Dynamic procedural wind gusts modulated by slow filters
  private setupProceduralWind() {
    if (!this.ctx || !this.windGain) return;

    const bufferSize = this.ctx.sampleRate * 3.0;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2.0 - 1.0;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(350, this.ctx.currentTime);
    windFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    // Modulate wind frequency slowly to simulate gusts
    const windLFO = this.ctx.createOscillator();
    windLFO.frequency.setValueAtTime(0.08, this.ctx.currentTime); // Very slow gusts
    const windLFOGain = this.ctx.createGain();
    windLFOGain.gain.setValueAtTime(180, this.ctx.currentTime); // Modulate by 180Hz

    windLFO.connect(windLFOGain);
    windLFOGain.connect(windFilter.frequency);

    noiseSource.connect(windFilter);
    windFilter.connect(this.windGain);

    noiseSource.start();
    windLFO.start();
  }

  // Trigger synthesized organic thunder strike with randomized profiles
  // (0 = Distant dull rumble, 1 = Medium thunder clap, 2 = Heavy direct close strike)
  public triggerThunder(customIntensity?: number) {
    if (!this.isInitialized || this.isMuted || !this.ctx) return;

    const now = this.ctx.currentTime;
    
    // Select thunder type based on master flash intensity or general randomness
    let type = Math.floor(Math.random() * 3);
    if (customIntensity !== undefined) {
      if (customIntensity > 0.82) type = 2; // direct close hit
      else if (customIntensity > 0.45) type = 1; // medium strike
      else type = 0; // distant rumble
    }

    let subFreq = 42;
    let subDecay = 1.2;
    let subVolume = 0.5;
    let rumbleVolume = 0.55;
    let rumbleFilterFreqStart = 140;
    let rumbleFilterFreqEnd = 25;
    let rumbleDecay = 4.2;
    let crackleVolume = 0.0;

    if (type === 0) {
      // Distant dull rumble
      subFreq = 32;
      subDecay = 1.0;
      subVolume = 0.25;
      rumbleVolume = 0.22;
      rumbleFilterFreqStart = 85;
      rumbleFilterFreqEnd = 20;
      rumbleDecay = 5.5;
    } else if (type === 1) {
      // Medium atmospheric clap
      subFreq = 45;
      subDecay = 1.5;
      subVolume = 0.55;
      rumbleVolume = 0.5;
      rumbleFilterFreqStart = 180;
      rumbleFilterFreqEnd = 28;
      rumbleDecay = 4.5;
      crackleVolume = 0.12;
    } else {
      // Heavy Gotham lightning strike! Direct, close and raw
      subFreq = 54;
      subDecay = 2.4;
      subVolume = 1.0;
      rumbleVolume = 0.85;
      rumbleFilterFreqStart = 350;
      rumbleFilterFreqEnd = 32;
      rumbleDecay = 6.0;
      crackleVolume = 0.45;
    }

    // Setup 3D spatial stereo panner for rolling directional thunder (Left, Right, Center)
    let panner: StereoPannerNode | null = null;
    const dest = this.masterGain || this.ctx.destination;
    if ((this.ctx as any).createStereoPanner) {
      try {
        panner = this.ctx.createStereoPanner();
        // Dynamically randomize direction from far left (-0.9) to far right (0.9)
        panner.pan.setValueAtTime((Math.random() * 2.0 - 1.0) * 0.9, now);
        panner.connect(dest);
      } catch (e) {
        panner = null;
      }
    }
    const thunderDest = panner || dest;

    // Sub-bass physical wave (the deep shockwave of close strikes)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(subFreq, now);
    subOsc.frequency.exponentialRampToValueAtTime(10, now + subDecay);

    subGain.gain.setValueAtTime(subVolume, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + subDecay);

    subOsc.connect(subGain);
    subGain.connect(thunderDest);
    subOsc.start(now);
    subOsc.stop(now + subDecay + 0.1);

    // Filtered pinky/brown drone noise representing physical pressure
    const bufferSize = this.ctx.sampleRate * rumbleDecay;
    const rumbleBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = rumbleBuffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
       const white = Math.random() * 2.0 - 1.0;
       // Low-pass brown noise approximation
       lastOut = 0.94 * lastOut + 0.06 * white;
       output[i] = lastOut * 3.8; 
    }

    const rumbleSource = this.ctx.createBufferSource();
    rumbleSource.buffer = rumbleBuffer;

    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.setValueAtTime(rumbleFilterFreqStart, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(rumbleFilterFreqEnd, now + rumbleDecay - 0.5);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.05, now);
    rumbleGain.gain.setValueAtTime(rumbleVolume, now + 0.05); // slight physical attack lag
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + rumbleDecay - 0.1);

    rumbleSource.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(thunderDest);

    rumbleSource.start(now);
    rumbleSource.stop(now + rumbleDecay);

    // Direct close clap (a quick burst of high-frequency spark crackling or metallic snap)
    if (crackleVolume > 0) {
      const crackleLength = this.ctx.sampleRate * 1.5;
      const crackleBuffer = this.ctx.createBuffer(1, crackleLength, this.ctx.sampleRate);
      const crackleData = crackleBuffer.getChannelData(0);
      for (let i = 0; i < crackleLength; i++) {
        // sparse crackles mimicking dynamic air sparks
        crackleData[i] = (Math.random() * 2.0 - 1.0) * (Math.random() > 0.94 ? 1.0 : 0.06);
      }
      const crackleSource = this.ctx.createBufferSource();
      crackleSource.buffer = crackleBuffer;

      const crackleFilter = this.ctx.createBiquadFilter();
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.setValueAtTime(420, now);
      crackleFilter.Q.setValueAtTime(2.2, now);

      const crackleGain = this.ctx.createGain();
      crackleGain.gain.setValueAtTime(crackleVolume, now + 0.01);
      crackleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      crackleSource.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(thunderDest);

      crackleSource.start(now);
      crackleSource.stop(now + 1.4);
    }
  }

  // High-tech terminal interface feedback chirp
  public triggerBeep(frequency = 1200, duration = 0.06) {
    if (!this.isInitialized || this.isMuted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, now);

    gainNode.gain.setValueAtTime(0.08, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  // System sub-bass hum on core activations
  public triggerSubPulse() {
    if (!this.isInitialized || this.isMuted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.3);

    gainNode.gain.setValueAtTime(0.4, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Master mute toggle
  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;

    const targetGain = muted ? 0.0 : 1.0;
    this.masterGain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 0.3);
  }

  // Set individual volumes
  public setDroneVolume(value: number) {
    if (!this.droneGain || !this.ctx) return;
    this.droneGain.gain.setValueAtTime(value, this.ctx.currentTime);
  }

  public setRainVolume(value: number) {
    if (!this.rainGain || !this.ctx) return;
    this.rainGain.gain.setValueAtTime(value, this.ctx.currentTime);
  }

  public setWindVolume(value: number) {
    if (!this.windGain || !this.ctx) return;
    this.windGain.gain.setValueAtTime(value, this.ctx.currentTime);
  }
}

export const darkynAudio = new DarkynAudioEngine();
