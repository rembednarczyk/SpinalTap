import type { AudioListenerPose, Vec3 } from "@seki/core";
import type { Graph } from "./audio-graph";
import type { EngineLoopSpec, SampleBank } from "./samples";
import { emitterMix } from "./spatial";

/**
 * The repulsors' hum of the cars on them (Tessen's patrol cars, ADR-0116 stage 2): one recorded loop (a CC0
 * spaceship engine's drone, `audio/README.md`) for all of them, as the street's neon hums with one voice
 * (`emitterMix`: their levels summed after distance falloff, panned by their side of the listener; the
 * loop-per-parameter model of `car-loops.ts`). Its pitch follows the thrust of the loudest, its level the pods'
 * load (the cushion pressed harder hums louder), each car heard from where it is (ADR-0111). Silent without the
 * recording (the user's decision of 22.11: no stand-ins) and with no hover near.
 */

/** A car on repulsors as heard: where it is, its thrust (0..1, either way) and its pods' load (0 at its hover .. 1 pressed to the stop). */
export interface HoverHumSource {
  readonly position: Vec3;
  readonly thrust: number;
  readonly load: number;
}

/** Playback rate at no thrust and at full: the recording's drone pitched up as it pushes. */
export const HOVER_RATE = { idle: 0.85, full: 1.4 } as const;
/** Level share of a car hovering unloaded: the pods' load brings the rest. */
const IDLE_LEVEL = 0.45;
/** Heard from (m, full level) and up to (m). */
const REF = 3;
const MAX = 45;
const FOLLOW = 0.08;
const FADE = 0.3;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** The hum's level (0..1), playback rate and pan (-1 left .. 1 right) for the listener (pure; tests). */
export const hoverHumVoice = (pose: AudioListenerPose, sources: readonly HoverHumSource[]): { level: number; rate: number; pan: number } => {
  const emitters = sources.map((s) => ({ position: s.position, level: IDLE_LEVEL + (1 - IDLE_LEVEL) * clamp01(s.load) }));
  const mix = emitterMix(pose, emitters, REF, MAX);
  // The pitch of the nearest (the loudest at the ear), its thrust.
  let near: HoverHumSource | null = null;
  let best = Infinity;
  for (const s of sources) {
    const d = Math.hypot(s.position.x - pose.position.x, s.position.y - pose.position.y, s.position.z - pose.position.z);
    if (d < best) [near, best] = [s, d];
  }
  const thrust = clamp01(Math.abs(near?.thrust ?? 0));
  return { level: mix.gain, rate: HOVER_RATE.idle + (HOVER_RATE.full - HOVER_RATE.idle) * thrust, pan: mix.pan };
};

interface Running {
  readonly src: AudioBufferSourceNode;
  readonly level: GainNode;
  /** Null where the context has no stereo panner (as the radio's). */
  readonly pan: StereoPannerNode | null;
}

/** The hum's voice (a part of `SynthAudio` of its own, `audio.hover`): started with a hover in earshot, faded out without one. */
export class HoverHum {
  private want: { pose: AudioListenerPose; sources: readonly HoverHumSource[] } | null = null;
  private run: Running | null = null;

  constructor(
    private readonly bank: SampleBank,
    private readonly spec: EngineLoopSpec | undefined,
    private readonly graph: () => Graph | null,
  ) {}

  /** True while the loop plays (debug, tests). */
  get playing(): boolean {
    return this.run !== null;
  }

  /** The cars on repulsors round the listener now (every frame); none silences it. */
  set(pose: AudioListenerPose, sources: readonly HoverHumSource[]): void {
    this.want = sources.length > 0 ? { pose, sources } : null;
    const g = this.graph();
    if (g) this.apply(g, g.ctx.currentTime);
  }

  apply(g: Graph, now: number): void {
    const v = this.want ? hoverHumVoice(this.want.pose, this.want.sources) : null;
    if (!v || v.level <= 0) return this.stop(now);
    const run = this.run ?? this.start(g, now);
    if (!run) return;
    run.src.playbackRate.setTargetAtTime(v.rate, now, FOLLOW);
    run.level.gain.setTargetAtTime((this.spec?.gain ?? 1) * v.level, now, FOLLOW);
    run.pan?.pan.setTargetAtTime(v.pan, now, FOLLOW);
  }

  stop(now: number): void {
    const run = this.run;
    if (!run) return;
    run.level.gain.setTargetAtTime(0, now, FADE / 3);
    run.src.stop(now + FADE);
    this.run = null;
  }

  private start(g: Graph, now: number): Running | null {
    const buffer = this.spec ? this.bank.get(this.spec.url) : null;
    if (!buffer) return null;
    const { ctx } = g;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const level = ctx.createGain();
    level.gain.value = 0;
    const pan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    src.connect(level);
    if (pan) level.connect(pan).connect(g.buses.sfx);
    else level.connect(g.buses.sfx);
    src.start(now);
    this.run = { src, level, pan };
    return this.run;
  }
}
