// Web Audio API Synthesizer for Industrial Safety Alarms & Haptic Audio Feedback
// Emulates the hardware piezo buzzer on ESP32 GPIO 19 and ATM-style keypad clicks

class SafetyAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private toneMode: 'AUTO' | 'SIREN' | 'PULSE' | 'STEADY' | 'MUTE' = 'AUTO';
  private alarmOsc: OscillatorNode | null = null;
  private alarmGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private pulseInterval: number | null = null;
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

  public setToneMode(mode: 'AUTO' | 'SIREN' | 'PULSE' | 'STEADY' | 'MUTE') {
    this.toneMode = mode;
    if (mode === 'MUTE') {
      this.stopCriticalAlarm();
    } else if (this.isAlarmPlaying) {
      this.stopCriticalAlarm();
      this.startCriticalAlarm();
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

  // ESP32 / Arduino Hardware Piezo Buzzer Alarm respecting Tone Mode (AUTO | SIREN | PULSE | STEADY | MUTE)
  public startCriticalAlarm() {
    if (this.isMuted || this.toneMode === 'MUTE' || this.isAlarmPlaying) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      this.isAlarmPlaying = true;
      const now = this.ctx.currentTime;
      const effectiveMode = this.toneMode === 'AUTO' ? 'SIREN' : this.toneMode;

      this.alarmOsc = this.ctx.createOscillator();
      this.alarmGain = this.ctx.createGain();
      this.alarmOsc.type = 'square';

      if (effectiveMode === 'SIREN') {
        this.alarmOsc.frequency.setValueAtTime(2400, now);
        this.lfoOsc = this.ctx.createOscillator();
        this.lfoOsc.type = 'sawtooth';
        this.lfoOsc.frequency.value = 6.5;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 400;
        this.lfoOsc.connect(lfoGain);
        lfoGain.connect(this.alarmOsc.frequency);
        this.alarmGain.gain.setValueAtTime(0.14, now);
        this.lfoOsc.start(now);
      } else if (effectiveMode === 'PULSE') {
        this.alarmOsc.frequency.setValueAtTime(2200, now);
        this.alarmGain.gain.setValueAtTime(0.14, now);
        let on = true;
        this.pulseInterval = window.setInterval(() => {
          if (!this.ctx || !this.alarmGain) return;
          on = !on;
          this.alarmGain.gain.setValueAtTime(on ? 0.14 : 0.0001, this.ctx.currentTime);
        }, 240);
      } else {
        // STEADY
        this.alarmOsc.frequency.setValueAtTime(2400, now);
        this.alarmGain.gain.setValueAtTime(0.12, now);
      }

      this.alarmOsc.connect(this.alarmGain);
      this.alarmGain.connect(this.ctx.destination);
      this.alarmOsc.start(now);
    } catch {
      this.isAlarmPlaying = false;
    }
  }

  public stopCriticalAlarm() {
    if (this.pulseInterval !== null) {
      clearInterval(this.pulseInterval);
      this.pulseInterval = null;
    }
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

  // Brief 1.2s test blast matching selected buzzer tone mode
  public testPiezoBuzzer() {
    this.initContext();
    if (this.toneMode === 'MUTE') {
      this.stopCriticalAlarm();
      return;
    }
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
