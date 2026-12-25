import type { BiomeId } from './biomes';

interface BiomeSong {
  bpm: number;
  lead: number[];
  bass: number[];
  arp: number[];
}

const NOTE_FREQ: Record<number, number> = {
  0: 0,
  // Octave 2
  41: 87.31,
  43: 98.0,
  45: 110.0,
  47: 123.47,
  // Octave 3
  48: 130.81,
  50: 146.83,
  52: 164.81,
  53: 174.61,
  55: 196.0,
  57: 220.0,
  59: 246.94,
  // Octave 4
  60: 261.63,
  62: 293.66,
  64: 329.63,
  65: 349.23,
  67: 392.0,
  69: 440.0,
  70: 466.16,
  71: 493.88,
  // Octave 5
  72: 523.25,
  74: 587.33,
  76: 659.25,
  77: 698.46,
  79: 783.99,
  81: 880.0,
  83: 987.77,
  84: 1046.5,
};

const SONGS: Record<BiomeId, BiomeSong> = {
  // Bright bouncy NES river adventure in C Major
  forest: {
    bpm: 136,
    lead: [
      64, 0, 67, 69, 72, 0, 71, 69, 67, 0, 64, 0, 60, 0, 62, 64,
      65, 0, 69, 0, 72, 0, 69, 67, 64, 0, 62, 0, 60, 0, 0, 0,
      67, 0, 72, 74, 76, 0, 74, 72, 71, 0, 67, 0, 64, 0, 67, 69,
      72, 0, 76, 0, 74, 72, 71, 69, 72, 0, 67, 0, 60, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72, 57, 60, 64, 69, 57, 60, 64, 69,
      53, 57, 60, 65, 53, 57, 60, 65, 55, 59, 62, 67, 55, 59, 62, 67,
      60, 64, 67, 72, 60, 64, 67, 72, 57, 60, 64, 69, 57, 60, 64, 69,
      53, 57, 60, 65, 55, 59, 62, 67, 60, 64, 67, 72, 67, 64, 60, 0,
    ],
  },
  // Crisp bell-like winter pentatonic sparkle
  ice: {
    bpm: 132,
    lead: [
      76, 0, 79, 0, 81, 0, 79, 76, 74, 0, 72, 0, 74, 0, 76, 0,
      79, 0, 84, 0, 81, 0, 79, 76, 74, 0, 71, 0, 72, 0, 0, 0,
      72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 0, 79, 0, 74, 0,
      72, 0, 74, 0, 76, 0, 79, 76, 74, 0, 72, 0, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 0, 0,
      48, 0, 55, 0, 45, 0, 52, 0, 43, 0, 50, 0, 43, 0, 50, 0,
      41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    arp: [
      60, 67, 72, 76, 60, 67, 72, 76, 57, 64, 69, 72, 57, 64, 69, 72,
      53, 60, 65, 69, 53, 60, 65, 69, 55, 62, 67, 71, 60, 67, 72, 0,
      60, 67, 72, 76, 57, 64, 69, 72, 55, 62, 67, 71, 55, 62, 67, 71,
      53, 60, 65, 69, 55, 62, 67, 71, 60, 64, 67, 72, 67, 64, 60, 0,
    ],
  },
  // Warm golden F Major adventure groove
  autumn: {
    bpm: 140,
    lead: [
      65, 0, 69, 70, 72, 0, 69, 65, 67, 0, 70, 0, 72, 0, 74, 0,
      77, 0, 74, 72, 70, 0, 69, 67, 65, 0, 67, 0, 69, 0, 0, 0,
      69, 0, 72, 74, 77, 0, 74, 72, 70, 0, 69, 0, 67, 0, 69, 70,
      72, 0, 74, 0, 72, 70, 69, 67, 65, 0, 60, 0, 65, 0, 0, 0,
    ],
    bass: [
      41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 53, 0, 45, 0, 53, 0, 48, 0, 55, 0, 48, 0, 0, 0,
      41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 48, 0, 55, 0, 41, 0, 48, 0, 41, 0, 0, 0,
    ],
    arp: [
      53, 57, 60, 65, 53, 57, 60, 65, 55, 58, 62, 67, 55, 58, 62, 67,
      57, 60, 65, 69, 57, 60, 65, 69, 60, 64, 67, 72, 60, 64, 67, 0,
      53, 57, 60, 65, 53, 57, 60, 65, 55, 58, 62, 67, 55, 58, 62, 67,
      60, 64, 67, 72, 60, 64, 67, 70, 53, 57, 60, 65, 60, 57, 53, 0,
    ],
  },
  // Cosmic synth-chip aurora run in A minor / C major
  aurora: {
    bpm: 144,
    lead: [
      69, 0, 72, 76, 79, 0, 76, 74, 72, 0, 69, 0, 71, 0, 72, 0,
      76, 0, 81, 0, 79, 76, 74, 72, 71, 0, 74, 0, 76, 0, 0, 0,
      81, 0, 79, 76, 74, 0, 72, 71, 69, 0, 72, 0, 76, 0, 74, 0,
      72, 0, 76, 0, 79, 76, 74, 71, 69, 0, 64, 0, 69, 0, 0, 0,
    ],
    bass: [
      45, 0, 52, 0, 45, 0, 52, 0, 48, 0, 55, 0, 48, 0, 55, 0,
      41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 48, 0, 55, 0, 41, 0, 48, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 43, 0, 50, 0, 45, 0, 52, 0, 45, 0, 0, 0,
    ],
    arp: [
      57, 60, 64, 69, 57, 60, 64, 69, 60, 64, 67, 72, 60, 64, 67, 72,
      53, 57, 60, 65, 53, 57, 60, 65, 55, 59, 62, 67, 55, 59, 62, 67,
      57, 60, 64, 69, 60, 64, 67, 72, 53, 57, 60, 65, 55, 59, 62, 67,
      57, 60, 64, 69, 55, 59, 62, 67, 57, 60, 64, 69, 64, 60, 57, 0,
    ],
  },
};

export class RetroMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private biome: BiomeId = 'forest';
  private speedRatio = 1;
  private running = false;
  private paused = false;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.updateGain();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setBiome(biome: BiomeId): void {
    this.biome = biome;
  }

  setSpeedRatio(ratio: number): void {
    this.speedRatio = Math.max(1, Math.min(1.12, ratio));
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.updateGain();
  }

  unlock(): void {
    try {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      // Ignore environments without Web Audio.
    }
  }

  start(): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      this.running = true;
      this.paused = false;
      this.stepIndex = 0;
      this.nextStepTime = ctx.currentTime + 0.05;
      this.updateGain();

      if (this.timerId === null) {
        this.timerId = window.setInterval(() => this.schedulerTick(), 60);
      }
    } catch {
      // Fail gracefully without Web Audio.
    }
  }

  stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private updateGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted || this.paused || !this.running ? 0 : 0.13;
    try {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    } catch {
      this.masterGain.gain.value = target;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.13;
      this.masterGain.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 0.08);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.masterGain || !this.running || this.paused || this.muted) {
      return;
    }
    if (this.ctx.state !== 'running') {
      return;
    }

    const song = SONGS[this.biome];
    const effectiveBpm = song.bpm * this.speedRatio;
    const stepDuration = 60 / effectiveBpm / 2; // 8th-note steps

    if (this.nextStepTime < this.ctx.currentTime - 0.1) {
      this.nextStepTime = this.ctx.currentTime + 0.02;
    }

    while (this.nextStepTime < this.ctx.currentTime + 0.14) {
      this.scheduleStep(this.ctx, this.masterGain, song, this.stepIndex, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % song.lead.length;
    }
  }

  private scheduleStep(
    ctx: AudioContext,
    dest: AudioNode,
    song: BiomeSong,
    idx: number,
    time: number,
    stepDur: number,
  ): void {
    const leadNote = song.lead[idx];
    if (leadNote > 0) {
      this.playTone(ctx, dest, NOTE_FREQ[leadNote], 'square', time, stepDur * 0.88, 0.22, 2200);
    }

    const arpNote = song.arp[idx];
    if (arpNote > 0) {
      this.playTone(ctx, dest, NOTE_FREQ[arpNote], 'triangle', time, stepDur * 0.65, 0.14, 0);
    }

    const bassNote = song.bass[idx];
    if (bassNote > 0) {
      this.playTone(ctx, dest, NOTE_FREQ[bassNote], 'triangle', time, stepDur * 1.1, 0.34, 640);
    }

    // Crisp retro percussion
    if (idx % 4 === 0) {
      this.playKick(ctx, dest, time);
    }
    if (idx % 2 === 1 && this.noiseBuffer) {
      this.playHat(ctx, dest, time, idx % 4 === 3 ? 0.08 : 0.045);
    }
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    time: number,
    dur: number,
    peak: number,
    cutoff: number,
  ): void {
    if (!freq) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + Math.max(0.04, dur));

    if (cutoff > 0) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, time);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(ctx: AudioContext, dest: AudioNode, time: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.09);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private playHat(ctx: AudioContext, dest: AudioNode, time: number, peak: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.055);
  }
}
