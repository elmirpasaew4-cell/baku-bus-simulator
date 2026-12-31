import type { CameraMode, TrackItem } from '../types/simulator';

export type RepeatMode = 'off' | 'all' | 'one';

export interface MP3PlayerState {
  isPlaying: boolean;
  currentTrackIndex: number;
  currentTimeSec: number;
  durationSec: number;
  volume: number; // 0..1
  repeat: RepeatMode;
  shuffle: boolean;
  playlist: TrackItem[];
}

const BUILTIN_TRACKS: TrackItem[] = [
  {
    id: 'builtin_1',
    title: 'Bakı Axşamı (Muğam Lo-Fi)',
    artist: 'BakuBus Radio Synth',
    durationSec: 180,
    source: 'builtin',
    builtinPattern: 'mugham_lofi',
  },
  {
    id: 'builtin_2',
    title: 'Xəzər Küləyi (Caspian Breeze)',
    artist: 'Bulvar Ambient',
    durationSec: 165,
    source: 'builtin',
    builtinPattern: 'caspian_breeze',
  },
  {
    id: 'builtin_3',
    title: 'Neftçilər Prospekti Night Drive',
    artist: 'Absheron Synthwave',
    durationSec: 195,
    source: 'builtin',
    builtinPattern: 'baku_night_drive',
  },
  {
    id: 'builtin_4',
    title: '28 May — Koroğlu Express Groove',
    artist: 'Baku Transit FM',
    durationSec: 150,
    source: 'builtin',
    builtinPattern: 'boulevard_chill',
  },
];

export class MP3PlayerSystem {
  private playlist: TrackItem[] = [...BUILTIN_TRACKS];
  private currentIndex = 0;
  private isPlaying = false;
  private volume = 0.65;
  private repeat: RepeatMode = 'all';
  private shuffle = false;
  private currentTimeSec = 0;

  private audioCtx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private cabinFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private synthStepTimer = 0;
  private synthNoteIndex = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      this.audioEl = document.createElement('audio');
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'metadata';
      this.audioEl.addEventListener('ended', () => this.handleTrackEnded());
      this.audioEl.addEventListener('loadedmetadata', () => {
        const track = this.playlist[this.currentIndex];
        if (track && this.audioEl && Number.isFinite(this.audioEl.duration)) {
          track.durationSec = Math.max(1, Math.round(this.audioEl.duration));
        }
      });
    }
  }

  private ensureAudioGraph(): void {
    if (this.audioCtx || typeof window === 'undefined') return;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.audioCtx = new Ctor();
    this.cabinFilter = this.audioCtx.createBiquadFilter();
    this.cabinFilter.type = 'lowpass';
    this.cabinFilter.frequency.value = 14000;

    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.value = this.volume;

    if (typeof this.audioCtx.createStereoPanner === 'function') {
      this.panner = this.audioCtx.createStereoPanner();
      this.cabinFilter.connect(this.panner);
      this.panner.connect(this.masterGain);
    } else {
      this.cabinFilter.connect(this.masterGain);
    }
    this.masterGain.connect(this.audioCtx.destination);

    if (this.audioEl && !this.mediaSource) {
      try {
        this.mediaSource = this.audioCtx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.cabinFilter);
      } catch {
        // Fallback if jsdom or unsupported
      }
    }
  }

  /**
   * Imports user local MP3 / WAV / OGG / M4A files directly via file picker!
   */
  importLocalFiles(files: FileList | File[]): TrackItem[] {
    const imported: TrackItem[] = [];
    const arr = Array.from(files);
    for (const file of arr) {
      const url = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(file) : '';
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const item: TrackItem = {
        id: `local_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        title: cleanName,
        artist: 'Локальный MP3 (USB/Bluetooth)',
        durationSec: 180,
        source: 'local_file',
        url,
      };
      this.playlist.push(item);
      imported.push(item);
    }
    if (imported.length > 0) {
      this.selectTrack(this.playlist.length - imported.length, true);
    }
    return imported;
  }

  removeTrack(trackId: string): void {
    const idx = this.playlist.findIndex((t) => t.id === trackId);
    if (idx === -1 || this.playlist.length <= 1) return;
    const item = this.playlist[idx];
    if (item.source === 'local_file' && item.url && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      URL.revokeObjectURL(item.url);
    }
    this.playlist.splice(idx, 1);
    if (this.currentIndex >= this.playlist.length) {
      this.currentIndex = 0;
    }
  }

  selectTrack(index: number, autoPlay = true): void {
    if (this.playlist.length === 0) return;
    this.currentIndex = ((index % this.playlist.length) + this.playlist.length) % this.playlist.length;
    this.currentTimeSec = 0;
    this.synthNoteIndex = 0;
    const track = this.playlist[this.currentIndex];
    if (this.audioEl) {
      this.audioEl.pause();
      if (track.source === 'local_file' && track.url) {
        this.audioEl.src = track.url;
        this.audioEl.currentTime = 0;
      } else {
        this.audioEl.removeAttribute('src');
      }
    }
    if (autoPlay) {
      this.play();
    }
  }

  play(): void {
    this.ensureAudioGraph();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    const track = this.playlist[this.currentIndex];
    if (!track) return;
    this.isPlaying = true;
    if (track.source === 'local_file' && this.audioEl && track.url) {
      if (this.audioEl.src !== track.url) {
        this.audioEl.src = track.url;
      }
      this.audioEl.play().catch(() => {});
    }
  }

  pause(): void {
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  stop(): void {
    this.isPlaying = false;
    this.currentTimeSec = 0;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  next(): void {
    if (this.playlist.length === 0) return;
    if (this.shuffle && this.playlist.length > 1) {
      let nextIdx = this.currentIndex;
      while (nextIdx === this.currentIndex) {
        nextIdx = Math.floor(Math.random() * this.playlist.length);
      }
      this.selectTrack(nextIdx, this.isPlaying);
    } else {
      this.selectTrack(this.currentIndex + 1, this.isPlaying);
    }
  }

  previous(): void {
    if (this.currentTimeSec > 3) {
      this.seek(0);
      return;
    }
    this.selectTrack(this.currentIndex - 1, this.isPlaying);
  }

  seek(timeSec: number): void {
    const track = this.playlist[this.currentIndex];
    if (!track) return;
    const clamped = Math.max(0, Math.min(track.durationSec, timeSec));
    this.currentTimeSec = clamped;
    if (track.source === 'local_file' && this.audioEl) {
      this.audioEl.currentTime = clamped;
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.audioCtx.currentTime, 0.04);
    }
  }

  cycleRepeat(): RepeatMode {
    this.repeat = this.repeat === 'off' ? 'all' : this.repeat === 'all' ? 'one' : 'off';
    return this.repeat;
  }

  setRepeat(mode: RepeatMode): void {
    this.repeat = mode;
  }

  toggleShuffle(): boolean {
    this.shuffle = !this.shuffle;
    return this.shuffle;
  }

  /**
   * Simulates spatial bus speaker acoustics depending on camera position & whether doors are open!
   */
  updateSpatialAcoustics(cameraMode: CameraMode, anyDoorOpen: boolean): void {
    if (!this.audioCtx || !this.cabinFilter || !this.masterGain) return;
    const now = this.audioCtx.currentTime;
    const isInside = cameraMode === 'first_person' || cameraMode === 'cabin' || cameraMode === 'saloon';

    if (isInside) {
      // Crisp warm saloon speaker response
      const cutoff = cameraMode === 'saloon' ? 16000 : 12000;
      this.cabinFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.08);
      if (this.panner) {
        this.panner.pan.setTargetAtTime(cameraMode === 'first_person' ? -0.15 : 0, now, 0.08);
      }
    } else {
      // Outside the bus: muffled through glass & body shell (opens up slightly when doors open!)
      const cutoff = anyDoorOpen ? 1850 : 620;
      const atten = anyDoorOpen ? 0.48 : 0.24;
      this.cabinFilter.frequency.setTargetAtTime(cutoff, now, 0.1);
      this.masterGain.gain.setTargetAtTime(this.volume * atten, now, 0.1);
      if (this.panner) {
        this.panner.pan.setTargetAtTime(cameraMode === 'side' ? 0.35 : 0, now, 0.1);
      }
    }
  }

  private handleTrackEnded(): void {
    if (this.repeat === 'one') {
      this.seek(0);
      this.play();
    } else if (this.repeat === 'all' || this.currentIndex + 1 < this.playlist.length) {
      this.next();
    } else {
      this.stop();
    }
  }

  update(dt: number): void {
    if (!this.isPlaying) return;
    const track = this.playlist[this.currentIndex];
    if (!track) return;

    if (track.source === 'local_file' && this.audioEl) {
      this.currentTimeSec = this.audioEl.currentTime || 0;
      return;
    }

    // Built-in generative Azerbaijani-inspired cabin music synthesizer (uses real Web Audio!)
    this.currentTimeSec += dt;
    if (this.currentTimeSec >= track.durationSec) {
      this.handleTrackEnded();
      return;
    }

    this.synthStepTimer -= dt;
    if (this.synthStepTimer <= 0) {
      this.synthStepTimer = track.builtinPattern === 'baku_night_drive' ? 0.28 : 0.42;
      this.playSynthNote(track.builtinPattern ?? 'mugham_lofi');
    }
  }

  private playSynthNote(pattern: NonNullable<TrackItem['builtinPattern']>): void {
    if (!this.audioCtx || !this.cabinFilter || this.audioCtx.state !== 'running') return;
    const now = this.audioCtx.currentTime;

    // Scales inspired by Azerbaijani Bayati-Shiraz / Shur modal flavors & chill chords
    const scales: Record<NonNullable<TrackItem['builtinPattern']>, number[]> = {
      mugham_lofi: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25, 440.0],
      caspian_breeze: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66],
      baku_night_drive: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 196.0],
      boulevard_chill: [246.94, 293.66, 369.99, 440.0, 493.88, 440.0, 369.99, 293.66],
    };

    const notes = scales[pattern];
    const freq = notes[this.synthNoteIndex % notes.length];
    this.synthNoteIndex++;

    const osc = this.audioCtx.createOscillator();
    const env = this.audioCtx.createGain();
    osc.type = pattern === 'baku_night_drive' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(env);
    env.connect(this.cabinFilter);
    osc.start(now);
    osc.stop(now + 0.38);

    // Subtle soft bass pulse every 4 beats
    if (this.synthNoteIndex % 4 === 1) {
      const bass = this.audioCtx.createOscillator();
      const bEnv = this.audioCtx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(freq * 0.5, now);
      bEnv.gain.setValueAtTime(0.001, now);
      bEnv.gain.exponentialRampToValueAtTime(0.18, now + 0.05);
      bEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      bass.connect(bEnv);
      bEnv.connect(this.cabinFilter);
      bass.start(now);
      bass.stop(now + 0.68);
    }
  }

  getState(): MP3PlayerState {
    const current = this.playlist[this.currentIndex];
    return {
      isPlaying: this.isPlaying,
      currentTrackIndex: this.currentIndex,
      currentTimeSec: this.currentTimeSec,
      durationSec: current?.durationSec ?? 0,
      volume: this.volume,
      repeat: this.repeat,
      shuffle: this.shuffle,
      playlist: this.playlist.map((t) => ({ ...t })),
    };
  }

  exportSettings(): { volume: number; repeat: RepeatMode; shuffle: boolean; currentIndex: number } {
    return {
      volume: this.volume,
      repeat: this.repeat,
      shuffle: this.shuffle,
      currentIndex: this.currentIndex,
    };
  }

  importSettings(s: { volume?: number; repeat?: RepeatMode; shuffle?: boolean; currentIndex?: number }): void {
    if (typeof s.volume === 'number') this.setVolume(s.volume);
    if (s.repeat) this.repeat = s.repeat;
    if (typeof s.shuffle === 'boolean') this.shuffle = s.shuffle;
    if (typeof s.currentIndex === 'number' && s.currentIndex < this.playlist.length) {
      this.currentIndex = Math.max(0, s.currentIndex);
    }
  }
}
