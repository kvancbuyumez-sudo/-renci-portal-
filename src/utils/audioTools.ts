// Web Audio API based Metronome and Pitch Generator for Music Teachers

class AudioEngine {
  private ctx: AudioContext | null = null;
  private isMetronomePlaying: boolean = false;
  private metronomeTimer: number | null = null;
  private currentBeat: number = 0;
  private activeToneOscillator: OscillatorNode | null = null;
  private activeToneGain: GainNode | null = null;

  private getContext(): AudioContext {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Play a click sound
  public playClick(isAccent: boolean = false): void {
    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(isAccent ? 1200 : 800, ctx.currentTime);

      gain.gain.setValueAtTime(1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      // Ignore audio failure
    }
  }

  // Start metronome
  public startMetronome(bpm: number, beatsPerMeasure: number, onBeat: (beat: number) => void): void {
    this.stopMetronome();
    this.isMetronomePlaying = true;
    this.currentBeat = 0;

    const intervalMs = (60 / bpm) * 1000;

    const tick = () => {
      if (!this.isMetronomePlaying) return;
      const isAccent = this.currentBeat === 0;
      this.playClick(isAccent);
      onBeat(this.currentBeat);
      this.currentBeat = (this.currentBeat + 1) % beatsPerMeasure;
      this.metronomeTimer = window.setTimeout(tick, intervalMs);
    };

    tick();
  }

  public stopMetronome(): void {
    this.isMetronomePlaying = false;
    if (this.metronomeTimer !== null) {
      clearTimeout(this.metronomeTimer);
      this.metronomeTimer = null;
    }
  }

  // Play tuning reference pitch (e.g., A4 440Hz, C4 261.63Hz)
  public playTone(frequency: number): void {
    this.stopTone();
    try {
      const ctx = this.getContext();
      this.activeToneOscillator = ctx.createOscillator();
      this.activeToneGain = ctx.createGain();

      this.activeToneOscillator.type = 'sine';
      this.activeToneOscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      this.activeToneGain.gain.setValueAtTime(0.01, ctx.currentTime);
      this.activeToneGain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);

      this.activeToneOscillator.connect(this.activeToneGain);
      this.activeToneGain.connect(ctx.destination);

      this.activeToneOscillator.start();
    } catch {
      // Ignore audio failure
    }
  }

  public stopTone(): void {
    if (this.activeToneOscillator && this.activeToneGain && this.ctx) {
      try {
        this.activeToneGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
        setTimeout(() => {
          this.activeToneOscillator?.stop();
          this.activeToneOscillator?.disconnect();
          this.activeToneOscillator = null;
          this.activeToneGain = null;
        }, 60);
      } catch {
        this.activeToneOscillator = null;
        this.activeToneGain = null;
      }
    }
  }
}

export const musicAudio = new AudioEngine();

export const NOTE_FREQUENCIES: Record<string, { freq: number; label: string; instrument?: string }> = {
  'A4': { freq: 440.0, label: 'La (A4 - 440 Hz)', instrument: 'Genel & Keman Referans' },
  'E5': { freq: 659.25, label: 'Mi (E5)', instrument: 'Keman 1. Tel' },
  'A4_VN': { freq: 440.0, label: 'La (A4)', instrument: 'Keman 2. Tel' },
  'D4': { freq: 293.66, label: 'Re (D4)', instrument: 'Keman 3. Tel / Gitar 4. Tel' },
  'G3': { freq: 196.0, label: 'Sol (G3)', instrument: 'Keman 4. Tel / Gitar 3. Tel' },
  'E4': { freq: 329.63, label: 'Mi (E4)', instrument: 'Gitar 1. Tel' },
  'B3': { freq: 246.94, label: 'Si (B3)', instrument: 'Gitar 2. Tel' },
  'A2': { freq: 110.0, label: 'La (A2)', instrument: 'Gitar 5. Tel' },
  'E2': { freq: 82.41, label: 'Mi (E2)', instrument: 'Gitar 6. Tel' },
  'C4': { freq: 261.63, label: 'Do (C4 - Orta Do)', instrument: 'Piyano & Vokal Referans' },
  'F4': { freq: 349.23, label: 'Fa (F4)', instrument: 'Vokal Referans' },
};
