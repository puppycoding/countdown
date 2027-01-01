import { AudioSettings } from '../types/game';

/**
 * 100% Original Royalty-Free Procedural Web Audio Synthesizer
 * Never autoplays before explicit user gesture.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  private settings: AudioSettings = {
    musicEnabled: false,
    sfxEnabled: true,
    musicVolume: 0.45,
    sfxVolume: 0.6,
  };

  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private fireCrackleTimer: number | null = null;
  private musicTimer: number | null = null;
  private melodyStep = 0;
  private nearCampfireWeight = 0.25;

  // Romantic winter music-box pentatonic/major progression (in Hz)
  private readonly melodyNotes = [
    523.25, 659.25, 783.99, 987.77, 783.99, 659.25,
    587.33, 698.46, 880.0, 1046.5, 880.0, 698.46,
    523.25, 659.25, 783.99, 1046.5, 987.77, 783.99,
    698.46, 659.25, 587.33, 523.25, 659.25, 523.25,
  ];

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public unlockFromUserGesture(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicEnabled ? this.settings.musicVolume : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.startAmbientWindAndFire();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.unlocked = true;
    this.syncLoops();
  }

  public updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = { ...this.settings, ...partial };
    if (this.unlocked && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          this.settings.musicEnabled ? this.settings.musicVolume : 0,
          now,
          0.08
        );
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(
          this.settings.sfxEnabled ? this.settings.sfxVolume : 0,
          now,
          0.08
        );
      }
      this.syncLoops();
    }
    return this.getSettings();
  }

  public setCampfireProximity(weight01: number): void {
    this.nearCampfireWeight = Math.max(0.1, Math.min(1, weight01));
  }

  private startAmbientWindAndFire(): void {
    if (!this.ctx || !this.sfxGain) return;

    // Gentle filtered winter wind & soft snowfall air noise
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brownian noise for soothing winter breeze
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.055;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);
    noise.start();

    // Gentle stochastic campfire crackle ticks
    if (this.fireCrackleTimer === null) {
      this.fireCrackleTimer = window.setInterval(() => {
        if (!this.unlocked || !this.settings.sfxEnabled || !this.ctx || !this.sfxGain) return;
        if (Math.random() < 0.42 * this.nearCampfireWeight) {
          this.playFireCrackleImpulse();
        }
      }, 280);
    }
  }

  private playFireCrackleImpulse(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900 + Math.random() * 1400;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 320, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);

    const amp = (0.015 + Math.random() * 0.025) * this.nearCampfireWeight;
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  private syncLoops(): void {
    if (this.settings.musicEnabled && this.unlocked) {
      if (this.musicTimer === null) {
        this.playMusicBoxNote();
        this.musicTimer = window.setInterval(() => {
          this.playMusicBoxNote();
        }, 560);
      }
    } else if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicBoxNote(): void {
    if (!this.ctx || !this.musicGain || !this.settings.musicEnabled) return;
    const now = this.ctx.currentTime;
    const freq = this.melodyNotes[this.melodyStep % this.melodyNotes.length];
    this.melodyStep++;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.06, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    noteGain.gain.setValueAtTime(0.001, now);
    noteGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);

    osc.connect(noteGain);
    harmonic.connect(harmGain);
    harmGain.connect(noteGain);
    noteGain.connect(this.musicGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.5);
    harmonic.stop(now + 1.5);
  }

  public playCharacterBoop(character: 'bunny' | 'cat' | 'pig'): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (character === 'bunny') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.11);
    } else if (character === 'cat') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.16);
    } else {
      // Cute bouncy piggy boop!
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.16);
    }

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playMarshmallowChime(isEat = false): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = isEat ? [587.33, 783.99, 1046.5] : [440, 554.37];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.1, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.26);
    });
  }

  public playWaterSplash(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playGiftChime(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.12, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.46);
    });
  }

  public playCameraShutter(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFireworkBurst(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    // Warm thump + sparkle chime
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(145 + Math.random() * 45, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.38);

    boomGain.gain.setValueAtTime(0.18, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    boom.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.44);

    // High sparkle shimmer
    const sparkle = this.ctx.createOscillator();
    const spGain = this.ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(1200 + Math.random() * 900, now + 0.04);
    sparkle.frequency.exponentialRampToValueAtTime(650, now + 0.28);
    spGain.gain.setValueAtTime(0.045, now + 0.04);
    spGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
    sparkle.connect(spGain);
    spGain.connect(this.sfxGain);
    sparkle.start(now + 0.04);
    sparkle.stop(now + 0.32);
  }

  public playNewYearCelebrationFanfare(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const chordProgression = [
      { t: 0, freqs: [523.25, 659.25, 783.99] },
      { t: 0.28, freqs: [587.33, 739.99, 880.0] },
      { t: 0.58, freqs: [659.25, 783.99, 1046.5, 1318.5] },
    ];

    chordProgression.forEach((chord) => {
      chord.freqs.forEach((freq) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + chord.t);
        g.gain.setValueAtTime(0.001, now + chord.t);
        g.gain.linearRampToValueAtTime(0.11, now + chord.t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, now + chord.t + 1.4);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + chord.t);
        osc.stop(now + chord.t + 1.45);
      });
    });

    this.playFireworkBurst();
  }
}

export const soundEngine = new SoundEngine();
