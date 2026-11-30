import { type AudioBus, type AudioCue, type AudioListenerPose, type AudioPort, type AudioScenePort, type LightningStrike, type MusicMood, type Weather, mulberry32, rainShare } from "@seki/core";
import { AmbientScape } from "./ambience";
import { applyBus } from "./audio-graph";
import { AudioContextHost } from "./audio-context-host";
import { EngineLoop } from "./engine-loop";
import { DialogueLines, type SpeechState, type VoiceUrl } from "./dialogue-lines";
import { LayeredMusic } from "./layered-music";
import { MixState } from "./mixer";
import { RadioPlayer } from "./radio";
import type { RadioStationId } from "./radio-stations";
import type { EmitterMix } from "./spatial";
import { type AudioSampleManifest, type FetchBytes, SampleBank, manifestUrls } from "./samples";
import { SoundscapeClock } from "./soundscape-clock";
import { SynthVoices } from "./synth-voices";
import { TickTimer } from "./tick-timer";
import { RoomScape } from "./room-scape";
import { W3Scape } from "./w3-scape";
import type { RoomMix } from "./room-sound-map";
import type { W3Mix } from "./w3-sound-map";

export { CUES, type Recipe, type Voice } from "./cues";
export { RADIO_STATIONS, RADIO_STATION_IDS, type RadioStationId } from "./radio-stations";
export { crushCurve } from "./audio-graph";
export type { SpeechState, VoiceUrl } from "./dialogue-lines";
export { SPEECH_DUCK_ATTACK, SPEECH_DUCK_DB, SPEECH_DUCK_HOLD, SPEECH_DUCK_RELEASE, SpeechDucker, dbToGain } from "./ducking";

export interface SynthAudioOptions {
  /** Context factory; return null when audio is unavailable. Defaults to `new AudioContext()`. */
  readonly createContext?: () => AudioContext | null;
  /** Scheduler timer, injectable for tests. */
  readonly setInterval?: (fn: () => void, ms: number) => unknown;
  readonly clearInterval?: (id: unknown) => void;
  /** Maximum simultaneous one-shot voices (music, SFX, drops, steps). */
  readonly maxVoices?: number;
  /** Start ambience and music on the first unlock (default true). */
  readonly autoStart?: boolean;
  /**
   * Recorded sounds (CC0 packs) supplied by the application. They load lazily after `unlock()`;
   * until a recording is decoded, or when it is missing or undecodable, the synth plays instead.
   */
  readonly samples?: AudioSampleManifest;
  /** Byte loader for the samples, injectable for tests. Defaults to `fetch`. */
  readonly fetchBytes?: FetchBytes;
  /** URL of a voiced line's recording by key (ADR-0060); without it every line stays silent. */
  readonly voiceUrl?: VoiceUrl;
}

const TICK_MS = 50;
const CUE_RETRIGGER = 0.025;

/**
 * AudioPort and AudioScenePort on raw WebAudio (ADR-0009, ADR-0013). Everything is
 * synthesized: cues from recipes, a procedural synthwave loop with mood layers, rain, traffic,
 * neon hum and steam that follow the listener. The context is created on the first user
 * gesture; without WebAudio every method is a silent no-op.
 *
 * A facade (ADR-0031): voices and effects live in `SynthVoices`, the soundscape in
 * `AmbientScape` and W-3's sector in `W3Scape`, the music in `LayeredMusic`, the radio in `RadioPlayer`, bus levels in `MixState`,
 * the context in `AudioContextHost`, the scheduler step and the listener pose in `SoundscapeClock`,
 * its timer in `TickTimer`, spoken lines and their ducking in `DialogueLines`; this class routes
 * the ports to them.
 */
export class SynthAudio implements AudioPort, AudioScenePort {
  private readonly host: AudioContextHost;
  private readonly timer: TickTimer;
  private readonly mix = new MixState();
  /** One seeded stream for sample variants, noise offsets, drops, cars and footsteps. */
  private readonly rnd = mulberry32(0x0a11e7);
  private readonly samples: AudioSampleManifest;
  /** Loaded recordings (tests, debug overlay). */
  readonly sampleBank: SampleBank;
  private readonly voices: SynthVoices;
  /** The street soundscape (debug, tests: its recorded rain, how hard its rain plays); a part of the facade, ADR-0031. */
  readonly ambient: AmbientScape;
  private readonly music: LayeredMusic;
  private readonly radio: RadioPlayer;
  private readonly w3: W3Scape;
  private readonly rooms: RoomScape;
  private readonly clock: SoundscapeClock;
  private readonly lines: DialogueLines;
  /** The engine of the car she drives (ADR-0097): `set` every frame, null with no car. */
  readonly engine: EngineLoop;
  /** The voiced line speaking now and the duck under it (debug, tests). */
  readonly speech: SpeechState;
  /** Last start of each cue; identical cues in the same instant would only phase and cost voices. */
  private readonly lastCue = new Map<AudioCue, number>();

  constructor(private readonly opts: SynthAudioOptions = {}) {
    this.host = new AudioContextHost(opts.createContext);
    this.timer = new TickTimer(opts.setInterval, opts.clearInterval);
    this.samples = opts.samples ?? {};
    this.sampleBank = new SampleBank(opts.fetchBytes);
    this.voices = new SynthVoices(opts.maxVoices ?? 40, this.sampleBank, this.samples, this.rnd);
    this.ambient = new AmbientScape(this.voices, this.sampleBank, this.samples, this.rnd);
    this.music = new LayeredMusic(this.voices, this.mix);
    this.radio = new RadioPlayer(this.voices);
    // W-3 draws from its own stream: the street's drops and cars stay the same wherever she is.
    this.w3 = new W3Scape(this.voices, mulberry32(0x0003_7e55));
    // The rooms' things (§17) their own stream too: a leak's drops do not shift the street's.
    this.rooms = new RoomScape(this.voices, mulberry32(0x0005_0d00));
    this.clock = new SoundscapeClock({ voices: this.voices, ambient: this.ambient, music: this.music, radio: this.radio, w3: this.w3, rooms: this.rooms });
    // Voice files are many and large: their own bank, filled line by line, not with the samples.
    this.lines = new DialogueLines(new SampleBank(opts.fetchBytes), opts.voiceUrl, this.mix);
    this.speech = this.lines;
    this.engine = new EngineLoop(this.sampleBank, this.samples.engine, () => this.host.graph, this.samples.carLoops);
  }
  /** The sky over the city (ADR-0112): the street's rain plays as hard as it falls; a strike's thunder comes after its delay. */
  setWeather(weather: Weather, strike?: LightningStrike): void {
    const now = this.host.graph?.ctx.currentTime ?? 0;
    if (strike) this.ambient.thunder(strike.thunderDelay, strike.strength, strike.distance, now);
    else this.ambient.setRain(rainShare(weather.rain), now);
  }

  /** True once a context exists. */
  get ready(): boolean {
    return this.host.graph !== null;
  }

  /** Voices currently held in the pool (for tests and the perf overlay). */
  get voiceCount(): number {
    return this.voices.size;
  }

  /**
   * Last positional mix of the neon hum and steam, W-3's soundscape (ADR-0082 stage 4): built or not, what the listener
   * hears of it and how loud the street is under its roof; and the rooms' things (§17) (debug, tests).
   */
  get positional(): {
    readonly hum: EmitterMix;
    readonly steam: EmitterMix;
    readonly sector: { readonly active: boolean; readonly mix: W3Mix; readonly street: number };
    readonly rooms: { readonly active: boolean; readonly mix: RoomMix };
  } {
    return { ...this.ambient.positional, sector: { active: this.w3.active, mix: this.w3.mix, street: this.ambient.streetLevel }, rooms: { active: this.rooms.active, mix: this.rooms.mix } };
  }

  get currentMood(): MusicMood {
    return this.music.moodAt(this.host.graph?.ctx.currentTime ?? 0);
  }

  /** The player's own station, null while her radio is off. */
  get radioStation(): RadioStationId | null {
    return this.radio.station;
  }

  /** The station heard right now: her own, a speaker's nearby, or none (debug, tests). */
  get radioAudible(): RadioStationId | null {
    return this.radio.audible;
  }

  /** Level of the score under the radio, 0..1 (debug, tests). */
  get scoreLevel(): number {
    return this.music.scoreLevel;
  }

  /**
   * The player's radio (ADR-0036): one of three stations, or off with null. While exploring it
   * replaces the score, in a fight the score comes back over it; dialogue ducks it like music.
   */
  setRadioStation(id: RadioStationId | null): void {
    this.radio.setStation(id);
    if (this.host.graph) this.tick();
  }

  // ----------------------------------------------------------------------------- AudioPort

  /** Creates and resumes the context. Call from a user gesture (autoplay policy). Never throws. */
  unlock(): void {
    const fresh = this.host.open(this.mix);
    const g = this.host.graph;
    if (!g) return;
    if (fresh) {
      // Lazy: nothing is downloaded before the first gesture, and only once.
      this.sampleBank.load(g.ctx, manifestUrls(this.samples));
      if (this.opts.autoStart !== false) this.startAmbience();
    }
    this.host.resume();
  }

  play(cue: AudioCue): void {
    const g = this.host.graph;
    const now = g?.ctx.currentTime ?? 0;
    this.music.notify(cue, now);
    if (!g) return;
    const last = this.lastCue.get(cue);
    if (last !== undefined && now - last < CUE_RETRIGGER && now >= last) return;
    this.lastCue.set(cue, now);
    this.voices.cue(g, cue, now);
    this.music.refresh(g, now);
  }

  stopAll(): void {
    this.timer.stop();
    const g = this.host.graph;
    const now = g?.ctx.currentTime ?? 0;
    this.voices.stopAll(now);
    this.ambient.stop(now);
    this.w3.stop(now);
    this.rooms.stop(now);
    this.music.stop(g, now);
    this.radio.stop(now);
    this.engine.stop(now);
    this.lines.stop(now);
    if (g) this.lines.applyDuck(g, now);
  }

  // ------------------------------------------------------------------------ AudioScenePort

  setMood(mood: MusicMood): void {
    this.music.setBase(mood);
    const g = this.host.graph;
    if (g) this.music.refresh(g, g.ctx.currentTime);
    else this.mix.setDucked(mood === "dialog");
  }

  setListener(pose: AudioListenerPose): void {
    this.clock.setPose(pose, this.host.graph);
  }

  setMetroRide(riding: boolean): void {
    this.clock.setRiding(riding, this.host.graph);
  }

  setVolume(bus: AudioBus, value: number): void {
    this.mix.set(bus, value);
    const g = this.host.graph;
    if (g) applyBus(g, this.mix, bus, g.ctx.currentTime);
  }

  getVolume(bus: AudioBus): number {
    return this.mix.get(bus);
  }

  /**
   * A voiced line on the dialogue bus; music and radio duck under it. Silent before the first
   * gesture and for a key without a recording. Resolves true once the line plays.
   */
  async playLine(key: string): Promise<boolean> {
    const g = this.host.graph;
    if (!g) return false;
    const started = await this.lines.play(g, key);
    this.lines.applyDuck(g, g.ctx.currentTime);
    return started;
  }

  stopLine(): void {
    const g = this.host.graph;
    if (!g) return;
    this.lines.stop(g.ctx.currentTime);
    this.lines.applyDuck(g, g.ctx.currentTime);
  }

  // ---------------------------------------------------------------------------- Soundscape

  /** Rain, traffic, neon hum, steam and the music loop. Idempotent. */
  startAmbience(): void {
    const g = this.host.graph;
    if (!g) return;
    this.clock.start(g);
    this.timer.start(() => this.tick(), TICK_MS);
  }

  /** One scheduler step; driven by the internal timer, public for tests. */
  tick(): void {
    const g = this.host.graph;
    if (!g) return;
    this.lines.applyDuck(g, g.ctx.currentTime);
    this.clock.tick(g);
    // Its recording decoded after she got in: the engine starts on the next step.
    this.engine.apply(g, g.ctx.currentTime);
  }
}
