import type { BusModelSpec, DoorMechanism } from '../types/simulator';

export class SoundSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private enabled = true;
  private volume = 0.65;
  private profile: BusModelSpec['soundProfile'] = 'byd_ev';
  private started = false;
  private onAnnouncementBanner?: (textAz: string) => void;

  constructor(onAnnouncementBanner?: (textAz: string) => void) {
    this.onAnnouncementBanner = onAnnouncementBanner;
  }

  unlock(): void {
    if (this.started || typeof window === 'undefined') return;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 420;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc2 = this.ctx.createOscillator();
      this.applyProfileWaveforms();

      this.engineOsc.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineOsc2.start();
      this.started = true;
    } catch {
      // Ignore audio init issues in headless contexts
    }
  }

  setProfile(profile: BusModelSpec['soundProfile']): void {
    this.profile = profile;
    this.applyProfileWaveforms();
  }

  private applyProfileWaveforms(): void {
    if (!this.engineOsc || !this.engineOsc2 || !this.engineFilter) return;
    if (this.profile === 'byd_ev' || this.profile === 'man_ev') {
      this.engineOsc.type = 'sine';
      this.engineOsc2.type = 'triangle';
      this.engineFilter.frequency.value = 1800;
    } else if (this.profile === 'bmc_cng' || this.profile === 'iveco_cng') {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineFilter.frequency.value = 340;
    } else if (this.profile === 'vintage_diesel') {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'square';
      this.engineFilter.frequency.value = 260;
    } else {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineFilter.frequency.value = 310;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, this.ctx.currentTime, 0.05);
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  updateEngine(speedKmh: number, rpm: number, throttle: number, isInside: boolean): void {
    if (!this.ctx || !this.engineOsc || !this.engineOsc2 || !this.engineGain || !this.engineFilter) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const cabinAtten = isInside ? 0.65 : 1.0;

    if (this.profile === 'byd_ev' || this.profile === 'man_ev') {
      // Electric traction inverter whine (silent at standstill, futuristic rising harmonic pitch!)
      const f1 = 180 + speedKmh * (this.profile === 'byd_ev' ? 11.5 : 9.8);
      const f2 = f1 * 2.02;
      const gain = speedKmh < 0.8 ? 0.0 : Math.min(0.11, (0.02 + (speedKmh / 75) * 0.08 + throttle * 0.03) * cabinAtten);
      this.engineOsc.frequency.setTargetAtTime(f1, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(f2, now, 0.06);
      this.engineGain.gain.setTargetAtTime(gain, now, 0.08);
    } else {
      // CNG / Diesel combustion idle & revving
      const baseHz = this.profile === 'vintage_diesel' ? 32 : this.profile === 'bmc_cng' ? 42 : 38;
      const f1 = baseHz + (rpm / 2600) * 95;
      const f2 = f1 * 1.5;
      const gain = (0.045 + throttle * 0.065 + (rpm / 2600) * 0.03) * cabinAtten;
      this.engineOsc.frequency.setTargetAtTime(f1, now, 0.05);
      this.engineOsc2.frequency.setTargetAtTime(f2, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(220 + (rpm / 2600) * 480, now, 0.06);
      this.engineGain.gain.setTargetAtTime(Math.min(0.16, gain), now, 0.06);
    }
  }

  playDoorActuation(opening: boolean, mechanism: DoorMechanism): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;

    // Pneumatic air hiss burst
    const bufLen = Math.floor(this.ctx.sampleRate * 0.32);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = mechanism === 'plug_sliding' ? 2800 : 1900;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Warning chime before doors close
    if (!opening) {
      this.playTone(880, 0.12, 0.14, 'sine', 0);
      this.playTone(660, 0.16, 0.14, 'sine', 0.14);
    }
  }

  playBakuCardBeep(accepted: boolean): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (accepted) {
      // Authentic crisp BakıKart high double beep!
      this.playTone(2150, 0.085, 0.16, 'sine', 0);
      this.playTone(2680, 0.1, 0.16, 'sine', 0.1);
    } else {
      // Declined low buzz
      this.playTone(240, 0.22, 0.2, 'sawtooth', 0);
      this.playTone(190, 0.26, 0.2, 'sawtooth', 0.24);
    }
  }

  playHorn(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.playTone(315, 0.42, 0.2, 'sawtooth', 0);
    this.playTone(395, 0.42, 0.18, 'sawtooth', 0);
  }

  playBlinkerClick(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    this.playTone(1250, 0.018, 0.06, 'square', 0);
  }

  playPneumaticBrakeRelease(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    this.playDoorActuation(true, 'bifold');
  }

  /**
   * Authentic BakuBus Azerbaijani stop announcement with transit chime!
   */
  announceStopAzerbaijani(stopNameAz: string, isNextStop = true): void {
    const phrase = isNextStop
      ? `Növbəti dayanacaq: ${stopNameAz}. Zəhmət olmasa, BakıKart-ı validatora yaxınlaşdırın.`
      : `Dayanacaq: ${stopNameAz}. Qapılar açılır.`;

    this.onAnnouncementBanner?.(phrase);

    if (this.ctx && this.masterGain && this.enabled) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      // Iconic 3-note Baku transit chime
      this.playTone(523.25, 0.18, 0.14, 'sine', 0);
      this.playTone(659.25, 0.18, 0.14, 'sine', 0.19);
      this.playTone(783.99, 0.28, 0.14, 'sine', 0.38);
    }

    if (this.enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(phrase);
        utter.lang = 'az-AZ';
        utter.rate = 0.96;
        utter.volume = Math.min(1, this.volume);
        window.speechSynthesis.speak(utter);
      } catch {
        // Silent fallback if TTS unavailable
      }
    }
  }

  private playTone(
    freq: number,
    dur: number,
    vol: number,
    type: OscillatorType,
    delay: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
}
