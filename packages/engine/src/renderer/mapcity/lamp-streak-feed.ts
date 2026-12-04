import { MAX_LAMP_STREAKS, STREAK_REACH } from "../../npr/lamp-streaks";
import type { RenderQuality } from "../../npr/quality";
import type { ToonWetGround } from "../../npr/toon-wet-ground";

/** A lamp whose light the wet street mirrors (ADR-0084): where its light hangs, its colour and own seed. */
export interface StreakLamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: readonly [number, number, number];
  readonly seed: number;
}

/** Brightness of a streak's steps over its lamp's colour. */
const GAIN = 0.42;
/** The eye moves this far (m) before the lamps are picked and weighed again: small, so a streak fades in steps no one sees. */
const REPICK = 0.05;
/** The eye turns past this (the cosine of the angle) before the lamps are picked again. */
const TURN = 0.9995;
/** A lamp more than this behind the eye (m, along its view on the ground) counts as farther... */
const BEHIND_SLACK = 2;
/** ...by this much for each metre further behind: its streak lies behind the eye, so it goes last and fades out. */
const BEHIND_COST = 8;
/** A streak's weight changes by more than this before the lamps are pushed again. */
const WEIGHT_STEP = 0.01;

/** The fade before the edge of the choice is this wide at most (m): Unreal's "Max Distance Fade Range". */
const STREAK_FADE = 15;

/**
 * How much of a picked lamp's streak shows, 0..1, at `score` (its distance, more behind the eye), `edge`
 * the score of the first lamp left out or the reach: a smoothstep down to 0 at the edge over a band of
 * at most STREAK_FADE and half the edge, so the eighth and the ninth trade places in the dark.
 */
const streakWeight = (score: number, edge: number): number => {
  const band = Math.min(STREAK_FADE, edge / 2);
  if (band <= 0) return 0;
  const t = Math.max(0, Math.min(1, (edge - score) / band));
  return t * t * (3 - 2 * t);
};

/** A lamp fed to the ground and how much of its streak shows, 0..1. */
export interface PickedStreak {
  readonly lamp: StreakLamp;
  readonly weight: number;
}

/**
 * The lamps whose streaks the ground draws: the nearest within reach, those behind the eye last
 * (their streaks lie behind it too), at most `slots`, each weighed at the edge of the choice
 * (`streakWeight`): down to nothing at the first lamp left out, or at the reach, so a
 * streak fades in and out as the eye walks instead of snapping on (the k nearest with a fade at
 * the edge of the choice). A lamp behind the eye counts as farther the further behind it stands
 * (`BEHIND_COST`), so it goes last and fades out as it falls behind, not at once.
 */
export const weighStreakLamps = (lamps: readonly StreakLamp[], eye: { x: number; z: number }, forward: { x: number; z: number } | null, slots: number): PickedStreak[] => {
  const scored: { lamp: StreakLamp; score: number }[] = [];
  const f = forward ? Math.hypot(forward.x, forward.z) : 0;
  for (const lamp of lamps) {
    const dx = lamp.x - eye.x;
    const dz = lamp.z - eye.z;
    const d = Math.hypot(dx, dz);
    if (d > STREAK_REACH) continue;
    const along = forward && f > 1e-6 ? (dx * forward.x + dz * forward.z) / f : 0;
    scored.push({ lamp, score: d + Math.max(0, -BEHIND_SLACK - along) * BEHIND_COST });
  }
  scored.sort((a, b) => a.score - b.score || a.lamp.seed - b.lamp.seed);
  const edge = Math.min(scored[slots]?.score ?? STREAK_REACH, STREAK_REACH);
  return scored.slice(0, slots).map((s) => ({ lamp: s.lamp, weight: streakWeight(s.score, edge) }));
};

/** The lamps `weighStreakLamps` picks, without their weights. */
export const pickStreakLamps = (lamps: readonly StreakLamp[], eye: { x: number; z: number }, forward: { x: number; z: number } | null, slots: number): StreakLamp[] =>
  weighStreakLamps(lamps, eye, forward, slots).map((p) => p.lamp);

/**
 * Feeds the map city's ground with the lamps near the eye for their streaks on the wet street
 * (ADR-0084, `npr/lamp-streaks.ts`): picked again when the eye moves on, dark by day.
 */
export class LampStreakFeed {
  private lamps: readonly StreakLamp[] = [];
  private picked: PickedStreak[] = [];
  private night = 1;
  private at: { x: number; z: number } | null = null;
  private facing: { x: number; z: number } | null = null;
  private readonly slots: number;

  constructor(
    private readonly wet: ToonWetGround,
    quality: RenderQuality,
  ) {
    this.slots = quality === "low" ? MAX_LAMP_STREAKS / 2 : MAX_LAMP_STREAKS;
  }

  /** Every lamp that pools its light on the street, in a stable order. */
  setLamps(lamps: readonly StreakLamp[]): void {
    this.lamps = lamps;
    this.at = null;
  }

  /** Night 0 .. 1: the streaks go out by day, as the halos do. */
  setNight(night: number): void {
    const n = Math.max(0, Math.min(1, night));
    if (n === this.night) return;
    this.night = n;
    this.push();
  }

  /** The eye and the way it looks on the ground: the nearest lamps in front of it and their weights, once it has moved. */
  aim(eye: { x: number; z: number }, forward: { x: number; z: number } | null): void {
    const f = this.facing;
    const turned = forward !== null && (f === null || forward.x * f.x + forward.z * f.z < TURN * Math.hypot(forward.x, forward.z) * Math.hypot(f.x, f.z));
    if (this.at && !turned && Math.hypot(eye.x - this.at.x, eye.z - this.at.z) < REPICK) return;
    this.at = { x: eye.x, z: eye.z };
    if (forward) this.facing = { x: forward.x, z: forward.z };
    const next = weighStreakLamps(this.lamps, eye, forward, this.slots);
    const was = this.picked;
    const moved = (w: number, before: number) => Math.abs(w - before) > WEIGHT_STEP || (w !== before && (w === 0 || w === 1));
    if (next.length === was.length && next.every((p, i) => p.lamp === was[i]!.lamp && !moved(p.weight, was[i]!.weight))) return;
    this.picked = next;
    this.push();
  }

  /** The lamps fed now (tests). */
  get current(): readonly StreakLamp[] {
    return this.picked.map((p) => p.lamp);
  }

  private push(): void {
    const k = this.night * this.night * GAIN;
    const pos: number[] = [];
    const col: number[] = [];
    for (const { lamp: l, weight } of k > 0 ? this.picked : []) {
      pos.push(l.x, l.y, l.z, l.seed);
      col.push(l.color[0] * k * weight, l.color[1] * k * weight, l.color[2] * k * weight, 1);
    }
    this.wet.setLampStreaks(pos, col);
  }
}
