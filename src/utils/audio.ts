/**
 * PokéMint Studio Web Audio Synthesizer & Dynamic Pack-Ripping Music Engine
 * Pure in-browser procedural audio (Zero external audio file dependencies)
 * Inspired by high-energy collector stream / Tilt Rips soundtracks
 */

export type PackMusicMode = 'explore' | 'tearing' | 'reveal' | 'jackpot';

type MusicListener = (state: {
  isPlaying: boolean;
  isEnabled: boolean;
  isMuted: boolean;
  mode: PackMusicMode;
}) => void;

// 4-Bar Uplifting Melodic Electronic / Trap-House Progression (Dm9 -> Bbmaj7 -> Fmaj7 -> Cadd9)
const BAR_CHORDS = [
  {
    bass: 73.42, // D2
    pad: [293.66, 349.23, 440.0, 523.25], // D4 F4 A4 C5
    arp: [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 659.25, 523.25],
    lead: [587.33, 659.25, 698.46, 880.0],
  },
  {
    bass: 58.27, // Bb1
    pad: [233.08, 293.66, 349.23, 440.0], // Bb3 D4 F4 A4
    arp: [233.08, 293.66, 349.23, 440.0, 587.33, 440.0, 523.25, 349.23],
    lead: [587.33, 698.46, 880.0, 783.99],
  },
  {
    bass: 87.31, // F2
    pad: [261.63, 349.23, 440.0, 523.25], // C4 F4 A4 C5
    arp: [349.23, 440.0, 523.25, 659.25, 698.46, 523.25, 880.0, 659.25],
    lead: [698.46, 783.99, 880.0, 1046.5],
  },
  {
    bass: 65.41, // C2
    pad: [261.63, 329.63, 392.0, 587.33], // C4 E4 G4 D5
    arp: [261.63, 329.63, 392.0, 523.25, 587.33, 523.25, 659.25, 392.0],
    lead: [659.25, 587.33, 523.25, 783.99],
  },
];

class SoundController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private musicPlaying: boolean = false;
  private musicMode: PackMusicMode = 'explore';
  private activeSessionCount: number = 0;

  // High-precision lookahead scheduler
  private schedulerTimer: number | null = null;
  private nextStepTime: number = 0;
  private currentStep: number = 0;
  private readonly bpm: number = 126;
  private readonly lookaheadMs: number = 25;
  private readonly scheduleAheadSec: number = 0.14;

  private listeners: Set<MusicListener> = new Set();

  constructor() {
    try {
      const savedMute = localStorage.getItem('pokemint_muted');
      if (savedMute !== null) {
        this.muted = savedMute === 'true';
      }
      const savedMusic = localStorage.getItem('pokemint_music_enabled');
      if (savedMusic !== null) {
        this.musicEnabled = savedMusic !== 'false';
      }
    } catch {
      // LocalStorage unavailable
    }
  }

  private notifyListeners() {
    const snapshot = {
      isPlaying: this.musicPlaying && !this.muted && this.musicEnabled,
      isEnabled: this.musicEnabled,
      isMuted: this.muted,
      mode: this.musicMode,
    };
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch {
        // ignore listener errors
      }
    });
  }

  public subscribeMusicState(cb: MusicListener): () => void {
    this.listeners.add(cb);
    cb({
      isPlaying: this.musicPlaying && !this.muted && this.musicEnabled,
      isEnabled: this.musicEnabled,
      isMuted: this.muted,
      mode: this.musicMode,
    });
    return () => {
      this.listeners.delete(cb);
    };
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.92;

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1850;
      this.musicFilter.Q.value = 1.1;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0;

      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for percussion & foil SFX
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 1.2, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private initCtx(): AudioContext | null {
    if (this.muted) return null;
    return this.ensureAudioGraph();
  }

  private getSfxDestination(): AudioNode | null {
    const ctx = this.initCtx();
    if (!ctx) return null;
    return this.compressor || ctx.destination;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isMusicPlaying(): boolean {
    return this.musicPlaying && !this.muted && this.musicEnabled;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('pokemint_muted', String(this.muted));
    } catch {
      // ignore
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.92, now, 0.04);
    }

    if (!this.muted && this.musicEnabled && this.activeSessionCount > 0 && !this.musicPlaying) {
      this.beginScheduler();
    }

    this.notifyListeners();
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem('pokemint_music_enabled', String(this.musicEnabled));
    } catch {
      // ignore
    }

    if (this.musicEnabled) {
      if (this.muted) {
        this.muted = false;
        try {
          localStorage.setItem('pokemint_muted', 'false');
        } catch {
          // ignore
        }
        if (this.ctx && this.masterGain) {
          this.masterGain.gain.setTargetAtTime(0.92, this.ctx.currentTime, 0.04);
        }
      }
      if (!this.musicPlaying) {
        this.beginScheduler();
      } else if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.12);
      }
    } else {
      this.haltScheduler();
    }

    this.notifyListeners();
    return this.musicEnabled;
  }

  /**
   * Enter a pack exploration or ripping session (reference-counted so Explorer -> Stage is seamless)
   */
  public startPackMusic(mode: PackMusicMode = 'explore') {
    this.activeSessionCount += 1;
    this.musicMode = mode;

    if (!this.muted && this.musicEnabled) {
      if (!this.musicPlaying) {
        this.beginScheduler();
      } else {
        this.applyModeFilter(mode);
      }
    }
    this.notifyListeners();
  }

  /**
   * Smoothly shift track energy as the user goes from exploring -> tearing foil -> revealing -> jackpot
   */
  public setPackMusicMode(mode: PackMusicMode) {
    this.musicMode = mode;
    if (this.musicPlaying && !this.muted && this.musicEnabled) {
      this.applyModeFilter(mode);
      if (mode === 'tearing') {
        this.playTensionRiser();
      }
    }
    this.notifyListeners();
  }

  /**
   * Exit a pack exploration or ripping session; fades out music once no pack screens are active
   */
  public stopPackMusic() {
    this.activeSessionCount = Math.max(0, this.activeSessionCount - 1);
    if (this.activeSessionCount === 0) {
      this.haltScheduler();
      this.musicMode = 'explore';
    }
    this.notifyListeners();
  }

  private applyModeFilter(mode: PackMusicMode) {
    if (!this.ctx || !this.musicFilter || !this.musicBus) return;
    const now = this.ctx.currentTime;

    if (mode === 'explore') {
      this.musicFilter.frequency.setTargetAtTime(1750, now, 0.25);
      this.musicFilter.Q.setTargetAtTime(1.1, now, 0.2);
      this.musicBus.gain.setTargetAtTime(0.36, now, 0.2);
    } else if (mode === 'tearing') {
      this.musicFilter.frequency.setTargetAtTime(5200, now, 0.35);
      this.musicFilter.Q.setTargetAtTime(3.2, now, 0.2);
      this.musicBus.gain.setTargetAtTime(0.46, now, 0.15);
    } else if (mode === 'reveal') {
      this.musicFilter.frequency.setTargetAtTime(4200, now, 0.18);
      this.musicFilter.Q.setTargetAtTime(1.2, now, 0.2);
      this.musicBus.gain.setTargetAtTime(0.42, now, 0.15);
    } else if (mode === 'jackpot') {
      this.musicFilter.frequency.setTargetAtTime(6400, now, 0.12);
      this.musicFilter.Q.setTargetAtTime(1.5, now, 0.15);
      this.musicBus.gain.setTargetAtTime(0.48, now, 0.1);
    }
  }

  private beginScheduler() {
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.musicBus) return;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    this.musicPlaying = true;
    this.currentStep = 0;
    this.nextStepTime = ctx.currentTime + 0.05;

    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(Math.max(0.001, this.musicBus.gain.value), now);
    this.applyModeFilter(this.musicMode);

    this.schedulerTimer = window.setInterval(() => this.scheduleLoop(), this.lookaheadMs);
    this.notifyListeners();
  }

  private haltScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.musicPlaying = false;
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    this.notifyListeners();
  }

  private scheduleLoop() {
    if (!this.ctx || !this.musicPlaying || this.muted || !this.musicEnabled) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
      return;
    }

    const stepDuration = 60 / this.bpm / 4; // 16th-note duration (~0.119s)
    while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
      this.triggerStep(this.currentStep, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private triggerStep(step: number, time: number, stepDur: number) {
    if (!this.ctx || !this.musicBus) return;

    const barIndex = Math.floor(step / 16) % BAR_CHORDS.length;
    const stepInBar = step % 16;
    const chord = BAR_CHORDS[barIndex];
    const mode = this.musicMode;

    // 1. Lush Pad Swell at the start of every bar
    if (stepInBar === 0) {
      this.schedulePad(chord.pad, time, stepDur * 15.5, mode === 'explore' ? 0.036 : 0.044);
    }

    // 2. Kick Drum (Four-on-the-floor with subtle collector hype syncopation)
    const isKickStep =
      mode === 'tearing'
        ? stepInBar % 2 === 0 // double-time adrenaline pulse during tear!
        : stepInBar === 0 ||
          stepInBar === 4 ||
          stepInBar === 8 ||
          stepInBar === 12 ||
          (barIndex === 3 && stepInBar === 14 && mode !== 'explore');

    if (isKickStep) {
      const kickVol = mode === 'explore' ? 0.32 : mode === 'tearing' ? 0.42 : 0.48;
      this.scheduleKick(time, kickVol);
    }

    // 3. Crisp Snare / Clap on beats 2 & 4 (plus hype 16th snare roll when tearing!)
    if (mode === 'tearing') {
      this.scheduleSnare(time, 0.14 + (stepInBar / 16) * 0.16, true);
    } else if (stepInBar === 4 || stepInBar === 12) {
      this.scheduleSnare(time, mode === 'explore' ? 0.14 : 0.24, false);
    }

    // 4. Shimmering Hi-Hats (off-beat open hat + crisp 16th groove)
    if (stepInBar % 4 === 2) {
      this.scheduleHat(time, true, mode === 'explore' ? 0.075 : 0.11);
    } else if (stepInBar % 2 === 1 || (mode !== 'explore' && stepInBar % 4 === 3)) {
      this.scheduleHat(time, false, mode === 'explore' ? 0.035 : 0.06);
    }

    // 5. Pumping Sidechained Sub-Bass Line
    const bassPattern =
      stepInBar === 0 ||
      stepInBar === 3 ||
      stepInBar === 6 ||
      stepInBar === 10 ||
      stepInBar === 12 ||
      (stepInBar === 14 && barIndex % 2 === 1);

    if (bassPattern) {
      const octaveBoost = stepInBar === 10 || stepInBar === 14 ? 2 : 1;
      this.scheduleBass(
        chord.bass * octaveBoost,
        time,
        stepDur * 1.9,
        mode === 'explore' ? 0.22 : 0.3
      );
    }

    // 6. Signature Tilt-Rips Plucky Synth Arpeggiator
    const arpHit =
      stepInBar % 2 === 0 ||
      stepInBar === 3 ||
      stepInBar === 7 ||
      stepInBar === 11 ||
      (mode !== 'explore' && stepInBar === 15);

    if (arpHit) {
      const noteFreq = chord.arp[stepInBar % chord.arp.length];
      const accent = stepInBar === 0 || stepInBar === 6 || stepInBar === 12 ? 1.25 : 0.85;
      const arpVol = (mode === 'explore' ? 0.095 : 0.13) * accent;
      this.schedulePluck(noteFreq, time, stepDur * 1.65, arpVol);
    }

    // 7. Euphoric Lead Hook Sparkle (Active in Reveal & Jackpot Modes)
    if (mode === 'reveal' || mode === 'jackpot') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
        const leadIdx =
          stepInBar === 0 ? 0 : stepInBar === 6 ? 1 : stepInBar === 10 ? 2 : 3;
        const leadFreq = chord.lead[leadIdx] * (mode === 'jackpot' ? 2 : 1);
        this.scheduleLead(leadFreq, time, stepDur * 2.4, mode === 'jackpot' ? 0.11 : 0.075);
      }
    }
  }

  private scheduleKick(time: number, volume: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.075);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.2);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private scheduleSnare(time: number, volume: number, tight: boolean) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(tight ? 2200 : 1750, time);
    filter.Q.value = tight ? 1.8 : 1.1;

    const gain = this.ctx.createGain();
    const dur = tight ? 0.075 : 0.14;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + dur + 0.02);

    // Subtle crisp punch body
    if (!tight) {
      const body = this.ctx.createOscillator();
      const bodyGain = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(110, time + 0.06);
      bodyGain.gain.setValueAtTime(volume * 0.45, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
      body.connect(bodyGain);
      bodyGain.connect(this.musicBus);
      body.start(time);
      body.stop(time + 0.08);
    }
  }

  private scheduleHat(time: number, open: boolean, volume: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(open ? 7800 : 9500, time);

    const gain = this.ctx.createGain();
    const dur = open ? 0.11 : 0.032;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  private scheduleBass(freq: number, time: number, dur: number, volume: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  private schedulePluck(freq: number, time: number, dur: number, volume: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // slight stereo-like chorus detune

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private scheduleLead(freq: number, time: number, dur: number, volume: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private schedulePad(notes: number[], time: number, dur: number, volume: number) {
    if (!this.ctx || !this.musicBus) return;
    notes.forEach((freq) => {
      if (!this.ctx || !this.musicBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0005, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.25);
      gain.gain.setTargetAtTime(0.0005, time + dur - 0.35, 0.2);

      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + dur + 0.15);
    });
  }

  /**
   * Rising electronic sweep when tearing the pack foil
   */
  private playTensionRiser() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest || !this.noiseBuffer) return;

    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(4800, now + 1.25);
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 1.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(now);
      src.stop(now + 1.38);

      // Sub pitch riser underneath
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 1.25);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(850, now);

      oscGain.gain.setValueAtTime(0.01, now);
      oscGain.gain.linearRampToValueAtTime(0.11, now + 1.15);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.32);

      osc.connect(lp);
      lp.connect(oscGain);
      oscGain.connect(dest);
      osc.start(now);
      osc.stop(now + 1.35);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Sound of metallic booster pack foil tearing open (upgraded crispy foil rip + impact)
   */
  public playFoilTear() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.55);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        const progress = i / bufferSize;
        const envelope = Math.sin(progress * Math.PI);
        const crackle = Math.random() > 0.25 ? 1 : 0.15;
        output[i] = white * crackle * envelope;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.48);
      filter.Q.setValueAtTime(2.8, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.54);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);

      // Sub punch impact on initial tear snap
      const punch = ctx.createOscillator();
      const punchGain = ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(160, now);
      punch.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      punchGain.gain.setValueAtTime(0.35, now);
      punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      punch.connect(punchGain);
      punchGain.connect(dest);
      punch.start(now);
      punch.stop(now + 0.18);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Card sliding off the deck
   */
  public playCardSlide() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.11);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Card flip click / reveal
   */
  public playCardFlip() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Holo / Ultra Rare crystalline chime
   */
  public playHoloReveal() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;
      const notes = [587.33, 880.0, 1174.66, 1396.91]; // D5 A5 D6 F6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);

        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.55);

        osc.connect(gain);
        gain.connect(dest);

        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.58);
      });
    } catch {
      // Safe fallback
    }
  }

  /**
   * Chase / Secret Rare / Sovereign Grail Euphoria Drop
   */
  public playJackpot() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;

      // Sub impact boom
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(125, now);
      boom.frequency.exponentialRampToValueAtTime(36, now + 0.45);
      boomGain.gain.setValueAtTime(0.45, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      boom.connect(boomGain);
      boomGain.connect(dest);
      boom.start(now);
      boom.stop(now + 0.52);

      // Euphoric supersaw brass swell + cascading crystal bells
      const notes = [
        { f: 587.33, t: 0.0 },   // D5
        { f: 739.99, t: 0.07 },  // F#5
        { f: 880.0, t: 0.14 },   // A5
        { f: 1174.66, t: 0.22 }, // D6
        { f: 1479.98, t: 0.31 }, // F#6
        { f: 1760.0, t: 0.42 },  // A6
      ];

      notes.forEach(({ f, t }) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(f, now + t);
        osc2.frequency.setValueAtTime(f * 1.005, now + t);

        gain.gain.setValueAtTime(0.001, now + t);
        gain.gain.linearRampToValueAtTime(0.2, now + t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.85);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(dest);

        osc1.start(now + t);
        osc2.start(now + t);
        osc1.stop(now + t + 0.9);
        osc2.stop(now + t + 0.9);
      });
    } catch {
      // Safe fallback
    }
  }

  /**
   * Coin jingle for sellback / SOL deposit confirmation
   */
  public playCoins() {
    const ctx = this.initCtx();
    const dest = this.getSfxDestination();
    if (!ctx || !dest) return;

    try {
      const now = ctx.currentTime;
      const pitches = [1760, 2349.32, 2793.83];
      pitches.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(0.14, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25);

        osc.connect(gain);
        gain.connect(dest);

        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.28);
      });
    } catch {
      // Safe fallback
    }
  }
}

export const sound = new SoundController();
