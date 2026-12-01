import {
  BgTrackId,
  BgTrackSpec,
  MUSIC_BOX_SEQUENCE,
  ORCHESTRAL_SEQUENCE,
  PIANO_LOOP_BEATS,
  PIANO_SEQUENCE,
  SOUNDS,
  SoundId,
  SYNTHWAVE_SEQUENCE,
  getStageBgTrack,
  getStageMusicGain,
  midiToFreq,
} from '../core/wishCore';

export interface AudioReactiveLevels {
  bass: number;
  mid: number;
  high: number;
  beatPulse: number;
}

const PENTATONIC_MIDI = [60, 62, 64, 67, 69, 72, 74, 76, 79];

interface BgMusicDeck {
  trackId: BgTrackId;
  gainNode: GainNode;
  filterNode: BiquadFilterNode;
  padOscs: OscillatorNode[];
  lfoOsc: OscillatorNode;
  motifTimerId: number | null;
  cleanupTimerId: number | null;
  motifStep: number;
}

class AudioEngine {
  public ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private bgBus: GainNode | null = null;
  private reverbDelay: DelayNode | null = null;
  private lastRibbonSoundAt = 0;
  private lastScratchSoundAt = 0;

  private musicTimerId: number | null = null;
  private musicStarted = false;
  private currentSound: SoundId = 'music-box';
  private nextBeat = 0;
  private nextNoteTime = 0;
  private noteIndex = 0;
  private currentStage = 'STAGE_0_CREATOR';
  private isMuted = false;

  private activeBgDeck: BgMusicDeck | null = null;
  private fadingBgDecks: BgMusicDeck[] = [];

  private reactiveLevels: AudioReactiveLevels = {
    bass: 0,
    mid: 0,
    high: 0,
    beatPulse: 0,
  };

  public ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;

      this.masterAnalyser = this.ctx.createAnalyser();
      this.masterAnalyser.fftSize = 256;
      this.masterAnalyser.smoothingTimeConstant = 0.78;
      this.freqBins = new Uint8Array(new ArrayBuffer(this.masterAnalyser.frequencyBinCount));

      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.0001;

      // Subtle warm studio reverb tail
      this.reverbDelay = this.ctx.createDelay(0.6);
      this.reverbDelay.delayTime.value = 0.16;
      const delayFb = this.ctx.createGain();
      delayFb.gain.value = 0.24;
      const delayLp = this.ctx.createBiquadFilter();
      delayLp.type = 'lowpass';
      delayLp.frequency.value = 2100;

      this.musicBus.connect(this.masterGain);
      this.musicBus.connect(this.reverbDelay);
      this.reverbDelay.connect(delayLp);
      delayLp.connect(delayFb);
      delayFb.connect(this.reverbDelay);
      delayLp.connect(this.masterGain);

      this.bgBus = this.ctx.createGain();
      this.bgBus.gain.value = 1;
      this.bgBus.connect(this.masterGain);
      this.bgBus.connect(this.reverbDelay);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): AudioContext | null {
    const ctx = this.ensureCtx();
    if (ctx && !this.musicStarted) {
      this.startAmbientMusic();
    }
    if (ctx && !this.activeBgDeck) {
      this.crossfadeBgTrack(getStageBgTrack(this.currentStage));
    }
    return ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 1, now, 0.08);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setSoundPreset(soundId: SoundId) {
    if (this.currentSound === soundId) return;
    this.currentSound = soundId;
    if (this.ctx && this.musicStarted) {
      this.noteIndex = 0;
      this.nextBeat = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
    }
  }

  public auditionSound(soundId: SoundId) {
    this.setSoundPreset(soundId);
    this.unlock();
    this.setStageLevel(this.currentStage);
  }

  public setStageLevel(stageName: string) {
    this.currentStage = stageName;
    if (!this.ctx || !this.musicBus || !this.musicStarted) return;
    const target = getStageMusicGain(stageName);
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(target, now, 0.45);

    const track = getStageBgTrack(stageName);
    if (!this.activeBgDeck || this.activeBgDeck.trackId !== track.id) {
      this.crossfadeBgTrack(track);
    }
  }

  public getActiveBgTrackId(): BgTrackId | null {
    return this.activeBgDeck ? this.activeBgDeck.trackId : null;
  }

  public getActiveDeckCount(): number {
    return (this.activeBgDeck ? 1 : 0) + this.fadingBgDecks.length;
  }

  private disposeBgDeck(deck: BgMusicDeck) {
    if (deck.motifTimerId !== null) {
      window.clearInterval(deck.motifTimerId);
      deck.motifTimerId = null;
    }
    if (deck.cleanupTimerId !== null) {
      window.clearTimeout(deck.cleanupTimerId);
      deck.cleanupTimerId = null;
    }
    try {
      deck.lfoOsc.stop();
    } catch {
      // Ignore already-stopped oscillator
    }
    for (const osc of deck.padOscs) {
      try {
        osc.stop();
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    try {
      deck.gainNode.disconnect();
      deck.filterNode.disconnect();
    } catch {
      // Ignore disconnect cleanup error
    }
  }

  private crossfadeBgTrack(spec: BgTrackSpec) {
    if (!this.ctx || !this.bgBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const fadeSec = Math.max(0.4, spec.crossfadeSec);

    // 1. Fade out previous active background track smoothly
    if (this.activeBgDeck) {
      const outgoing = this.activeBgDeck;
      this.fadingBgDecks.push(outgoing);
      try {
        outgoing.gainNode.gain.cancelScheduledValues(now);
        outgoing.gainNode.gain.setValueAtTime(
          Math.max(0.0001, outgoing.gainNode.gain.value),
          now
        );
        outgoing.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // Ignore scheduling fallback
      }
      outgoing.cleanupTimerId = window.setTimeout(() => {
        this.disposeBgDeck(outgoing);
        this.fadingBgDecks = this.fadingBgDecks.filter((d) => d !== outgoing);
      }, Math.ceil((fadeSec + 0.15) * 1000));
    }

    // 2. Build incoming background track deck and fade in over identical window
    const deckGain = ctx.createGain();
    deckGain.gain.setValueAtTime(0.0001, now);
    deckGain.gain.exponentialRampToValueAtTime(Math.max(0.001, spec.bgGain), now + fadeSec);
    deckGain.connect(this.bgBus);

    const filterNode = ctx.createBiquadFilter();
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(spec.cutoffHz, now);
    filterNode.Q.value = 0.85;
    filterNode.connect(deckGain);

    // Gentle LFO breathing modulation on pad filter cutoff
    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.setValueAtTime(0.22, now);
    lfoGain.gain.setValueAtTime(spec.cutoffHz * 0.18, now);
    lfoOsc.connect(lfoGain);
    lfoGain.connect(filterNode.frequency);
    lfoOsc.start(now);

    // Sustained harmonic pad voices tuned to the stage track chord
    const padOscs: OscillatorNode[] = [];
    const padVoiceGain = 0.24 / Math.max(1, spec.chordMidi.length);
    spec.chordMidi.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      osc.type =
        this.currentSound === 'synthwave'
          ? 'sawtooth'
          : this.currentSound === 'music-box'
            ? 'sine'
            : idx === 0
              ? 'triangle'
              : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.value = idx % 2 === 0 ? -4 : 4;

      const vGain = ctx.createGain();
      vGain.gain.value = padVoiceGain;
      osc.connect(vGain);
      vGain.connect(filterNode);
      osc.start(now);
      padOscs.push(osc);
    });

    const newDeck: BgMusicDeck = {
      trackId: spec.id,
      gainNode: deckGain,
      filterNode,
      padOscs,
      lfoOsc,
      motifTimerId: null,
      cleanupTimerId: null,
      motifStep: 0,
    };

    // Subtle rhythmic arpeggio pulse inside the deck's gain envelope
    const stepMs = Math.max(240, Math.round((60 / spec.tempoBpm) * 500));
    newDeck.motifTimerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.02;
      const midi = spec.motifMidi[newDeck.motifStep % spec.motifMidi.length];
      newDeck.motifStep += 1;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = this.currentSound === 'synthwave' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.16, t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(1.1, stepMs / 1000 * 1.6));

      osc.connect(env);
      env.connect(filterNode);
      osc.start(t);
      osc.stop(t + 1.25);
    }, stepMs);

    this.activeBgDeck = newDeck;
  }

  public getAudioLevels(): AudioReactiveLevels {
    if (!this.masterAnalyser || !this.freqBins || !this.ctx || this.isMuted) {
      this.reactiveLevels.bass *= 0.9;
      this.reactiveLevels.mid *= 0.9;
      this.reactiveLevels.high *= 0.9;
      this.reactiveLevels.beatPulse *= 0.9;
      return this.reactiveLevels;
    }
    this.masterAnalyser.getByteFrequencyData(this.freqBins);
    const bins = this.freqBins;

    let bassSum = 0;
    for (let i = 1; i <= 6; i++) bassSum += bins[i];
    let midSum = 0;
    for (let i = 7; i <= 26; i++) midSum += bins[i];
    let highSum = 0;
    for (let i = 27; i <= 64; i++) highSum += bins[i];

    const bass = Math.min(1, bassSum / (6 * 210));
    const mid = Math.min(1, midSum / (20 * 190));
    const high = Math.min(1, highSum / (38 * 165));

    this.reactiveLevels.bass += (bass - this.reactiveLevels.bass) * 0.28;
    this.reactiveLevels.mid += (mid - this.reactiveLevels.mid) * 0.25;
    this.reactiveLevels.high += (high - this.reactiveLevels.high) * 0.25;

    const spec = SOUNDS[this.currentSound] || SOUNDS.piano;
    const beatPhase = (this.ctx.currentTime * (spec.bpm / 60)) % 1;
    const syntheticPulse = Math.pow(Math.max(0, 1 - beatPhase * 2.1), 2);
    this.reactiveLevels.beatPulse = Math.max(syntheticPulse * 0.45, this.reactiveLevels.bass);

    return this.reactiveLevels;
  }

  private startAmbientMusic() {
    if (this.musicStarted || !this.ctx || !this.musicBus) return;
    this.musicStarted = true;
    this.nextBeat = 0;
    this.noteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;

    const target = getStageMusicGain(this.currentStage);
    this.musicBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.musicBus.gain.exponentialRampToValueAtTime(Math.max(0.001, target), this.ctx.currentTime + 1.5);

    this.musicTimerId = window.setInterval(() => this.scheduleMusicWindow(), 120);
  }

  private getActiveSequence() {
    if (this.currentSound === 'music-box') return MUSIC_BOX_SEQUENCE;
    if (this.currentSound === 'synthwave') return SYNTHWAVE_SEQUENCE;
    if (this.currentSound === 'orchestral') return ORCHESTRAL_SEQUENCE;
    return PIANO_SEQUENCE;
  }

  private scheduleMusicWindow() {
    if (!this.ctx || !this.musicStarted || this.ctx.state !== 'running') return;
    const spec = SOUNDS[this.currentSound] || SOUNDS['music-box'];
    const secPerBeat = 60 / spec.bpm;
    const seq = this.getActiveSequence();
    const lookAhead = 0.45;

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const note = seq[this.noteIndex];
      if (this.currentSound === 'music-box') {
        this.playMusicBoxVoice(note.midi, this.nextNoteTime, note.dur * secPerBeat, note.vel);
      } else if (this.currentSound === 'synthwave') {
        this.playSynthwaveVoice(note.midi, this.nextNoteTime, note.dur * secPerBeat, note.vel);
      } else if (this.currentSound === 'orchestral') {
        this.playOrchestralVoice(note.midi, this.nextNoteTime, note.dur * secPerBeat, note.vel);
      } else {
        this.playFeltPianoNote(note.midi, this.nextNoteTime, note.dur * secPerBeat, note.vel);
      }

      this.noteIndex += 1;
      let nextTargetBeat: number;
      if (this.noteIndex >= seq.length) {
        this.noteIndex = 0;
        nextTargetBeat = PIANO_LOOP_BEATS;
      } else {
        nextTargetBeat = seq[this.noteIndex].beat;
      }
      const deltaBeats = nextTargetBeat - note.beat;
      this.nextBeat = nextTargetBeat === PIANO_LOOP_BEATS ? 0 : nextTargetBeat;
      this.nextNoteTime += Math.max(0, deltaBeats) * secPerBeat;
    }
  }

  private playMusicBoxVoice(midi: number, when: number, durSec: number, velocity: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const isWarmBase = midi < 68;
    const amp = velocity * (isWarmBase ? 0.2 : 0.28);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.008);
    env.gain.exponentialRampToValueAtTime(amp * 0.28, when + Math.min(0.45, durSec * 0.45));
    env.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(1.85, durSec));

    const fundamental = ctx.createOscillator();
    fundamental.type = isWarmBase ? 'triangle' : 'sine';
    fundamental.frequency.setValueAtTime(freq, when);

    const tine = ctx.createOscillator();
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 2, when);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(isWarmBase ? 0.12 : 0.26, when);
    tineGain.gain.exponentialRampToValueAtTime(0.02, when + 0.28);

    const sparkle = ctx.createOscillator();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(freq * 3, when);
    const sparkleGain = ctx.createGain();
    sparkleGain.gain.setValueAtTime(isWarmBase ? 0.02 : 0.08, when);
    sparkleGain.gain.exponentialRampToValueAtTime(0.001, when + 0.14);

    fundamental.connect(env);
    tine.connect(tineGain);
    tineGain.connect(env);
    sparkle.connect(sparkleGain);
    sparkleGain.connect(env);
    env.connect(this.musicBus);

    const stopAt = when + Math.min(1.9, durSec + 0.08);
    fundamental.start(when);
    tine.start(when);
    sparkle.start(when);
    fundamental.stop(stopAt);
    tine.stop(stopAt);
    sparkle.stop(stopAt);
  }

  private playFeltPianoNote(midi: number, when: number, durSec: number, velocity: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const amp = velocity * 0.34;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2400, freq * 3.4), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.2), when + durSec * 0.7);
    filter.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.025);
    env.gain.exponentialRampToValueAtTime(amp * 0.42, when + 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, when + durSec);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, when);
    const g2 = ctx.createGain();
    g2.gain.value = 0.14;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + durSec + 0.05);
    osc2.stop(when + durSec + 0.05);
  }

  private playSynthwaveVoice(midi: number, when: number, durSec: number, velocity: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const isBass = midi < 52;
    const amp = velocity * (isBass ? 0.24 : 0.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = isBass ? 3.2 : 1.4;
    filter.frequency.setValueAtTime(isBass ? 1100 : 2800, when);
    filter.frequency.exponentialRampToValueAtTime(isBass ? 190 : 750, when + durSec);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + (isBass ? 0.014 : 0.08));
    env.gain.exponentialRampToValueAtTime(0.0001, when + durSec);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, when);

    const oscB = ctx.createOscillator();
    oscB.type = isBass ? 'square' : 'sawtooth';
    oscB.frequency.setValueAtTime(freq * 1.005, when);
    const gB = ctx.createGain();
    gB.gain.value = isBass ? 0.3 : 0.7;

    oscA.connect(filter);
    oscB.connect(gB);
    gB.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    oscA.start(when);
    oscB.start(when);
    oscA.stop(when + durSec + 0.05);
    oscB.stop(when + durSec + 0.05);
  }

  private playOrchestralVoice(midi: number, when: number, durSec: number, velocity: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const isBell = midi >= 71;

    if (isBell) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, when);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(velocity * 0.24, when + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(2.2, durSec));
      osc.connect(env);
      env.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + Math.min(2.3, durSec + 0.1));
      return;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(velocity * 0.2, when + Math.min(0.85, durSec * 0.28));
    env.gain.exponentialRampToValueAtTime(0.0001, when + durSec);

    for (const detune of [-7, 0, 7]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, when);
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = 0.34;
      osc.connect(g);
      g.connect(filter);
      osc.start(when);
      osc.stop(when + durSec + 0.08);
    }

    filter.connect(env);
    env.connect(this.musicBus);
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public pop(pitchOffset = 0) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + pitchOffset * 280, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.09);
    filter.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.36, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.12);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 + pitchOffset * 70, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.085);
    oscGain.gain.setValueAtTime(0.28, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);

    if (this.currentSound === 'music-box') {
      // Cute bubbly sparkle bloop on balloon pop
      const bell = ctx.createOscillator();
      const bellG = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(784 + pitchOffset * 120, now + 0.015);
      bell.frequency.exponentialRampToValueAtTime(1174 + pitchOffset * 140, now + 0.12);
      bellG.gain.setValueAtTime(0.001, now);
      bellG.gain.linearRampToValueAtTime(0.11, now + 0.025);
      bellG.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      bell.connect(bellG);
      bellG.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 0.2);
    }
  }

  public click() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public waxCrack(level = 1) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1700 + level * 450, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.09);

    const osc = ctx.createOscillator();
    const oscG = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 + level * 110, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.07);
    oscG.gain.setValueAtTime(0.18, now);
    oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(oscG);
    oscG.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public pinataHit(stage = 1) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + stage * 42, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);

    if (this.currentSound === 'music-box') {
      const sparkle = ctx.createOscillator();
      const sG = ctx.createGain();
      sparkle.type = 'sine';
      sparkle.frequency.setValueAtTime(659.25 + stage * 110, now + 0.02);
      sG.gain.setValueAtTime(0.001, now);
      sG.gain.linearRampToValueAtTime(0.12, now + 0.03);
      sG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      sparkle.connect(sG);
      sG.connect(this.masterGain);
      sparkle.start(now);
      sparkle.stop(now + 0.26);
    }

    if (stage >= 2) this.waxCrack(stage);
  }

  public cannonBlast() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    subG.gain.setValueAtTime(0.45, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.34);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1250, now);
    lp.frequency.exponentialRampToValueAtTime(280, now + 0.25);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.3);
  }

  public ribbonSlide(progress: number) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRibbonSoundAt < 75) return;
    this.lastRibbonSoundAt = nowMs;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + progress * 1600, now);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.09);
  }

  public scratchTick() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastScratchSoundAt < 65) return;
    this.lastScratchSoundAt = nowMs;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2800 + Math.random() * 800, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.06);
  }

  public noteByIndex(idx: number) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const midi = PENTATONIC_MIDI[Math.abs(idx) % PENTATONIC_MIDI.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public chime() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs =
      this.currentSound === 'music-box'
        ? [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98]
        : [523.25, 659.25, 783.99, 987.77, 1174.66];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  }

  public goldenChime() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs =
      this.currentSound === 'music-box'
        ? [783.99, 987.77, 1174.66, 1479.98, 1760.0, 2093.0]
        : [587.33, 739.99, 880, 1174.66, 1479.98];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.5);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 1.55);
    });
  }

  public plushSqueak(step = 0) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pitchScale = 1 + (Math.abs(step) % 5) * 0.07;

    // Soft double-chirp plush squeak + tiny bell sparkle
    [0, 0.09].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const baseF = (idx === 0 ? 540 : 720) * pitchScale;
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.42, t + 0.045);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.18, t + 0.095);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public plushNibble() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [0, 0.11, 0.22].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = [440, 523.25, 659.25][idx];
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.24, t + 0.055);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public plushTwirl() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  public fireworkLaunch() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.26);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  public fireworkBurst() {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    oscGain.gain.setValueAtTime(0.24, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.35);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.4);
  }
}

export const SoundFX = new AudioEngine();
