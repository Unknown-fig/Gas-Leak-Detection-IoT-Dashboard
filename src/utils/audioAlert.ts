// Web Audio API Synthesizer for Industrial Safety Alarms & Haptic Audio Feedback
// Emulates the hardware piezo buzzer on ESP32 GPIO 19 and ATM-style keypad clicks

class SafetyAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private alarmOsc: OscillatorNode | null = null;
  private alarmGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private isAlarmPlaying: boolean = false;

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopCriticalAlarm();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public isPlaying(): boolean {
    return this.isAlarmPlaying;
  }

  // Actuation solenoid relay "THUNK / CLICK" sound
  public playValveActuationSound(isOpen: boolean) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = isOpen ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(isOpen ? 440 : 180, now);
      osc.frequency.exponentialRampToValueAtTime(isOpen ? 880 : 60, now + 0.12);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Audio context might be restricted before interaction
    }
  }

  // Warning single advisory chirp
  public playWarningChirp() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.linearRampToValueAtTime(1200, now + 0.08);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Ignore audio context errors
    }
  }

  // ATM Pin Pad Key Click Tone (tactile feedback)
  public playKeypadClick(digit?: string) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      // Slightly modulate pitch based on digit for realistic ATM feel
      const baseFreq = digit ? 1200 + (parseInt(digit, 10) || 5) * 60 : 1500;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, now + 0.04);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  // Pin Pad Error Buzzer (Wrong PIN / Lockout)
  public playErrorTone() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.setValueAtTime(130, now + 0.1);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch {}
  }

  // Pin Pad Success Chime
  public playSuccessChime() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.setValueAtTime(880, now + 0.1); // A5
      osc2.frequency.setValueAtTime(1174.66, now + 0.1); // D6

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.1);
      osc1.stop(now + 0.35);
      osc2.stop(now + 0.35);
    } catch {}
  }

  // ESP32 Hardware Piezo Buzzer on GPIO 19 Warble Siren
  // Resonant frequency peak at 2.8 kHz with rapid ~6.5 Hz alternating warble
  public startCriticalAlarm() {
    if (this.isMuted || this.isAlarmPlaying) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      this.isAlarmPlaying = true;
      const now = this.ctx.currentTime;

      this.alarmOsc = this.ctx.createOscillator();
      this.alarmGain = this.ctx.createGain();

      // Piezo buzzer characteristic: harsh square/sawtooth wave
      this.alarmOsc.type = 'square';
      this.alarmOsc.frequency.setValueAtTime(2800, now);

      // ESP32 GPIO 19 piezo warble LFO (modulates 2400Hz - 3200Hz at 6.5 Hz)
      this.lfoOsc = this.ctx.createOscillator();
      this.lfoOsc.type = 'sawtooth';
      this.lfoOsc.frequency.value = 6.5; // 6.5 Hz warble rate

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 400; // ±400 Hz sweep (2400Hz to 3200Hz)

      this.lfoOsc.connect(lfoGain);
      lfoGain.connect(this.alarmOsc.frequency);

      // Volume envelope
      this.alarmGain.gain.setValueAtTime(0.16, now);

      this.alarmOsc.connect(this.alarmGain);
      this.alarmGain.connect(this.ctx.destination);

      this.alarmOsc.start(now);
      this.lfoOsc.start(now);
    } catch {
      this.isAlarmPlaying = false;
    }
  }

  public stopCriticalAlarm() {
    if (this.alarmOsc) {
      try {
        this.alarmOsc.stop();
        this.alarmOsc.disconnect();
      } catch {}
      this.alarmOsc = null;
    }
    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {}
      this.lfoOsc = null;
    }
    if (this.alarmGain) {
      try {
        this.alarmGain.disconnect();
      } catch {}
      this.alarmGain = null;
    }
    this.isAlarmPlaying = false;
  }

  // Brief 1.2s test blast of the ESP32 GPIO 19 piezo warble
  public testPiezoBuzzer() {
    this.initContext();
    if (this.isAlarmPlaying) {
      this.stopCriticalAlarm();
      return;
    }
    const prevMuted = this.isMuted;
    this.isMuted = false;
    this.startCriticalAlarm();
    setTimeout(() => {
      this.stopCriticalAlarm();
      this.isMuted = prevMuted;
    }, 1200);
  }
}

export const audioAlertEngine = new SafetyAudioEngine();

/**
 * Native Web Audio API single-shot emergency pulsing tone
 */
export function triggerAlarmBeep(freq: number = 880, durationSeconds: number = 0.3) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSeconds);

    osc.start();
    osc.stop(ctx.currentTime + durationSeconds);
  } catch {
    // Ignore audio initialization restrictions
  }
}
