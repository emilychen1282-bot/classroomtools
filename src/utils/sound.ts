/**
 * Web Audio API synthesizer for classroom sound effects.
 * Works offline, no external audio files required, low latency.
 */

class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private drumrollTimer: number | null = null;

  constructor() {
    // Read mute preference from localStorage if available
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('teacher_sound_muted');
      if (saved !== null) {
        this.isMuted = saved === 'true';
      }
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem('teacher_sound_muted', String(muted));
    }
    if (muted && this.drumrollTimer) {
      window.clearInterval(this.drumrollTimer);
      this.drumrollTimer = null;
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Crisp digital tick / roulette click
   */
  public playTick(pitchMultiplier = 1) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440 * pitchMultiplier, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150 * pitchMultiplier, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Ignore audio failure
    }
  }

  /**
   * Suspense drumroll / tension builder during random picking
   */
  public startDrumroll() {
    if (this.isMuted) return;
    this.stopDrumroll();

    let count = 0;
    this.drumrollTimer = window.setInterval(() => {
      count++;
      const pitch = 0.8 + Math.min(count * 0.02, 0.6);
      this.playPercussionTap(pitch);
    }, 90);
  }

  public stopDrumroll() {
    if (this.drumrollTimer !== null) {
      window.clearInterval(this.drumrollTimer);
      this.drumrollTimer = null;
    }
  }

  private playPercussionTap(pitch = 1) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(180 * pitch, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.06);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      // Ignore
    }
  }

  /**
   * Joyful celebration fanfare / chime when student is picked
   */
  public playCelebrationFanfare() {
    this.stopDrumroll();
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      // Notes for a triumphant major arpeggio: C5, E5, G5, C6
      const notes = [
        { freq: 523.25, time: 0, dur: 0.18 },
        { freq: 659.25, time: 0.12, dur: 0.18 },
        { freq: 783.99, time: 0.24, dur: 0.22 },
        { freq: 1046.50, time: 0.38, dur: 0.65 },
        { freq: 1318.51, time: 0.45, dur: 0.75 },
      ];

      notes.forEach(({ freq, time, dur }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + time);

        // Soft sparkle harmonic
        const harmonic = ctx.createOscillator();
        const harmonicGain = ctx.createGain();
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2, ctx.currentTime + time);

        gain.gain.setValueAtTime(0, ctx.currentTime + time);
        gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + time + dur);

        harmonicGain.gain.setValueAtTime(0, ctx.currentTime + time);
        harmonicGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + time + 0.03);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + time + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        harmonic.connect(harmonicGain);
        harmonicGain.connect(ctx.destination);

        osc.start(ctx.currentTime + time);
        osc.stop(ctx.currentTime + time + dur);
        harmonic.start(ctx.currentTime + time);
        harmonic.stop(ctx.currentTime + time + dur);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Smooth swoosh sound for shuffling groups
   */
  public playShuffleSound() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);

      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore
    }
  }

  /**
   * Gentle pop sound for list updates or item removal
   */
  public playPop() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.06);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      // Ignore
    }
  }
}

export const soundEffects = new SoundEffectsManager();
