import type { CarPose, StrikeHit, StrikePhase, StrikeTrackPoint, StruckPose, Transform } from "@seki/core";

/*
 * A struck pedestrian's plan for the renderer's tests (ADR-0118), made as the simulation makes it
 * (`strike-track.ts`, which the engine does not import): a wrap off a car heading +Z from the
 * origin, carried onto the bonnet, the flight, the landing and the slide to a stop on a flat road
 * at `floor`, a wall across the way at `wallZ` if given.
 */

const DT = 1 / 240;
const SAMPLE = 1 / 30;
const LYING = 0.15;
const COM = 0.97;
const G = 9.81;

export interface Plan {
  readonly track: StrikeTrackPoint[];
  readonly hits: StrikeHit[];
  readonly launchT: number;
  readonly landT: number;
  readonly rest: { readonly at: { x: number; y: number; z: number }; readonly yaw: number; readonly t: number };
  readonly spin: number;
}

export interface PlanOptions {
  readonly speed: number;
  readonly floor?: number;
  readonly wallZ?: number;
  readonly spin?: number;
  /** Launch angle (rad) and the share of the car's speed it leaves with. */
  readonly angle?: number;
  readonly along?: number;
  /** The way the head lies against the slide's (rad). */
  readonly turn?: number;
}

export const planThrow = (o: PlanOptions): Plan => {
  const v = o.speed;
  const floor = o.floor ?? 0;
  const carry = Math.min(0.3, Math.max(0.08, 1.6 / v));
  const track: StrikeTrackPoint[] = [];
  const hits: StrikeHit[] = [];
  const dir = { x: 0, y: 0, z: 1 };
  const lift = floor + 1.1;
  for (let t = 0; t < carry; t += SAMPLE) track.push({ t, at: { x: 0, y: floor + COM + (lift - floor - COM) * (t / carry), z: v * t } });
  for (const [k, part, y] of [[0, "bumper", 0.5], [0.35, "bonnet", 0.67], [1, "windscreen", 1.05]] as const) hits.push({ t: carry * k, part, at: { x: 0, y: floor + y, z: v * carry * k }, dir, speed: v });
  const along = v * (o.along ?? 0.8);
  const p = { x: 0, y: lift, z: v * carry };
  const vel = { x: 0, y: along * Math.tan(o.angle ?? 0.17), z: along };
  let t = carry;
  let next = t;
  let landT = -1;
  while (t < 8) {
    if (t >= next - 1e-9) {
      track.push({ t, at: { ...p } });
      next = t + SAMPLE;
    }
    if (landT < 0) vel.y -= G * DT;
    else {
      const sp = Math.hypot(vel.x, vel.z);
      if (sp < 0.05) break;
      const k = Math.max(0, sp - 0.6 * G * DT) / sp;
      vel.x *= k;
      vel.z *= k;
    }
    p.x += vel.x * DT;
    p.y += vel.y * DT;
    p.z += vel.z * DT;
    t += DT;
    if (o.wallZ !== undefined && p.z > o.wallZ - 0.25) {
      p.z = o.wallZ - 0.25;
      if (vel.z > 0.5) hits.push({ t, part: "wall", at: { ...p }, dir: { x: 0, y: 0, z: -1 }, speed: vel.z });
      vel.z = -0.1 * vel.z;
    }
    if (landT < 0 && p.y <= floor + LYING) {
      hits.push({ t, part: "ground", at: { x: p.x, y: floor, z: p.z }, dir: { x: 0, y: 1, z: 0 }, speed: -vel.y });
      const sp = Math.hypot(vel.x, vel.z);
      const k = sp > 0 ? Math.max(0, sp - 0.6 * -vel.y) / sp : 0;
      vel.x *= k;
      vel.z *= k;
      vel.y = 0;
      landT = t;
      track.push({ t, at: { x: p.x, y: floor + LYING, z: p.z } });
      next = t + SAMPLE;
    }
    if (landT >= 0) p.y = floor + LYING;
  }
  track.push({ t, at: { ...p } });
  return { track, hits, launchT: carry, landT, rest: { at: { ...p }, yaw: o.turn ?? 0.3, t }, spin: o.spin ?? 0 };
};

const phaseOf = (p: Plan, t: number, up: number | undefined): StrikePhase =>
  t < p.launchT ? "carried" : t < p.landT ? "flight" : t < p.rest.t ? "slide" : up === undefined || t < up ? "down" : "getup";

/** The simulation's struck pose at `t` (a new object each time, as each step of the simulation sends). */
export const struckAt = (p: Plan, t: number, up?: number): StruckPose => ({
  kind: "wrap",
  phase: phaseOf(p, t, up),
  t,
  track: p.track,
  hits: p.hits,
  rest: p.rest,
  ...(up !== undefined ? { up } : {}),
  spin: p.spin,
  fatal: up === undefined,
});

/** The track's centre at `t` (linear between its points). */
export const centreAt = (p: Plan, t: number): { x: number; y: number; z: number } => {
  const tr = p.track;
  if (t <= tr[0]!.t) return tr[0]!.at;
  for (let i = 1; i < tr.length; i++) {
    const b = tr[i]!;
    if (b.t >= t) {
      const a = tr[i - 1]!;
      const k = (t - a.t) / (b.t - a.t || 1);
      return { x: a.at.x + (b.at.x - a.at.x) * k, y: a.at.y + (b.at.y - a.at.y) * k, z: a.at.z + (b.at.z - a.at.z) * k };
    }
  }
  return tr[tr.length - 1]!.at;
};

/** The figure's transform at `t` as the simulation sends it: on the track, the old clip as the fallback. */
export const struckTransform = (p: Plan, t: number, up?: number): Transform => {
  const s = struckAt(p, t, up);
  const c = centreAt(p, t);
  const at = { x: c.x, y: c.y - LYING, z: c.z };
  const car: CarPose =
    s.phase === "getup" ? { act: "getup", t: 0.9 + (t - up!), yaw: 0, seat: at, floor: at.y } : { act: "thrown", t: 2.6 + 2.2 * Math.min(1, t / p.rest.t), yaw: 0, seat: at, floor: at.y };
  return { position: at, yaw: 0, pitch: 0, speed: 0, car, struck: s };
};
