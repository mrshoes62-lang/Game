import { SoundEvent } from './types';

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(event: SoundEvent): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (event.type) {
      case 'paddle': {
        this.tone(ctx, 'triangle', 260, 180, 0.08, 0.14, now);
        break;
      }
      case 'wall': {
        this.tone(ctx, 'sine', 420, 320, 0.045, 0.07, now);
        break;
      }
      case 'launch': {
        this.tone(ctx, 'triangle', 320, 640, 0.12, 0.12, now);
        break;
      }
      case 'brick': {
        if (event.kind === 'solid') {
          this.tone(ctx, 'square', 140, 110, 0.05, 0.06, now);
          break;
        }
        const semitoneStep = Math.min(14, Math.max(0, event.combo - 1));
        const baseFreq = 380 * Math.pow(2, semitoneStep / 12);
        if (!event.destroyed) {
          // Metallic armor clink
          this.tone(ctx, 'triangle', baseFreq * 1.4, baseFreq * 1.1, 0.06, 0.11, now);
        } else {
          this.tone(ctx, 'sine', baseFreq, baseFreq * 1.28, 0.09, 0.14, now);
        }
        break;
      }
      case 'explosion': {
        this.noiseBurst(ctx, 0.24, 0.18, now);
        this.tone(ctx, 'sawtooth', 160, 48, 0.22, 0.16, now);
        break;
      }
      case 'powerup': {
        this.tone(ctx, 'sine', 523.25, 659.25, 0.08, 0.11, now);
        this.tone(ctx, 'sine', 659.25, 987.77, 0.12, 0.11, now + 0.06);
        break;
      }
      case 'laser': {
        this.tone(ctx, 'sawtooth', 880, 320, 0.06, 0.05, now);
        break;
      }
      case 'life_lost': {
        this.tone(ctx, 'sawtooth', 300, 110, 0.28, 0.14, now);
        this.tone(ctx, 'triangle', 220, 85, 0.34, 0.14, now + 0.08);
        break;
      }
      case 'stage_clear': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          this.tone(ctx, 'triangle', freq, freq, 0.14, 0.13, now + idx * 0.075);
        });
        break;
      }
      case 'victory': {
        const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        chord.forEach((freq, idx) => {
          this.tone(ctx, 'triangle', freq, freq * 1.01, 0.22, 0.13, now + idx * 0.09);
        });
        break;
      }
      case 'game_over': {
        const notes = [392.0, 349.23, 311.13, 261.63];
        notes.forEach((freq, idx) => {
          this.tone(ctx, 'sawtooth', freq, freq * 0.96, 0.2, 0.11, now + idx * 0.12);
        });
        break;
      }
    }
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    volume: number,
    startTime: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private noiseBurst(ctx: AudioContext, duration: number, volume: number, startTime: number): void {
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
  }
}

export const arcadeAudio = new ArcadeAudioEngine();
