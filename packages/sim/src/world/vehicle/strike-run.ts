import type { CarPose, StrikePhase, StrikeTrackPoint, StruckPose, Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { kill, runDriver } from "./strike";
import { LYING } from "./strike-track";
import type { StrikeRun, Struck } from "./thrown-types";

/*
 * A pedestrian on its planned throw (ADR-0118): the figure follows the track of its centre from
 * the contact to the rest, dies there when the blows killed it, else lies a while and gets up with
 * the old clip. The picture gets the whole plan (`Transform.struck`) and, till the ragdoll of stage
 * 2, the old clip laid along the track (`Transform.car`).
 */

/** The old clip's throw (`struck.ts`): its time span, the get-up's, and how far it carries the hips (to the figure's right, ahead). */
const THROW = { from: 2.6, to: 4.8 } as const;
const GETUP = { from: 0.9, to: 2 } as const;
const CLIP_SIDE = 1.63;
const CLIP_AHEAD = 0.24;

/** The phase at `t` seconds from the contact. */
export const phaseOf = (run: StrikeRun, t = run.t): StrikePhase => {
  const p = run.plan;
  if (t < p.launchT) return "carried";
  if (t < p.landT) return "flight";
  if (t < p.rest.t) return "slide";
  return run.up === null || t < run.up ? "down" : "getup";
};

/** The track's centre at `t` (linear between its points). */
export const trackAt = (track: readonly StrikeTrackPoint[], t: number): Vec3 => {
  if (t <= track[0]!.t) return track[0]!.at;
  const last = track[track.length - 1]!;
  if (t >= last.t) return last.at;
  let lo = 0;
  let hi = track.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (track[mid]!.t <= t) lo = mid;
    else hi = mid;
  }
  const a = track[lo]!;
  const b = track[hi]!;
  const k = (t - a.t) / (b.t - a.t || 1);
  return { x: a.at.x + (b.at.x - a.at.x) * k, y: a.at.y + (b.at.y - a.at.y) * k, z: a.at.z + (b.at.z - a.at.z) * k };
};

/** The struck figure for the renderer (ADR-0118 contract). */
export const struckPose = (run: StrikeRun): StruckPose => ({
  kind: run.plan.kind,
  phase: phaseOf(run),
  t: run.t,
  track: run.plan.track,
  hits: run.hits,
  rest: run.plan.rest,
  ...(run.up !== null ? { up: run.up } : {}),
  spin: run.plan.spin,
  fatal: run.fatal,
});

/** The old clip laid along the track (the renderer's fallback): its hips where the track's centre is. */
const clipPose = (s: Struck, run: StrikeRun, at: Vec3): CarPose => {
  if (phaseOf(run) === "getup") return { act: "getup", t: GETUP.from + (run.t - (run.up ?? 0)), yaw: s.yaw, seat: at, floor: at.y };
  const k = Math.min(1, run.t / (run.plan.rest.t || 1));
  const right = { x: Math.cos(s.yaw), z: -Math.sin(s.yaw) };
  const ahead = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
  const seat = { x: at.x - k * (right.x * CLIP_SIDE + ahead.x * CLIP_AHEAD), y: at.y, z: at.z - k * (right.z * CLIP_SIDE + ahead.z * CLIP_AHEAD) };
  return { act: "thrown", t: THROW.from + (THROW.to - THROW.from) * k, yaw: s.yaw, seat, floor: at.y };
};

/** The way the body last moved (unit, on the ground), for the death's blow. */
const lastWay = (run: StrikeRun): Vec3 => {
  const tr = run.plan.track;
  const a = tr[Math.max(0, tr.length - 3)]!.at;
  const b = tr[tr.length - 1]!.at;
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  return d > 1e-6 ? { x: (b.x - a.x) / d, y: 0, z: (b.z - a.z) / d } : { x: 0, y: -1, z: 0 };
};

/** The paving the picture draws over the ground feet stand on is at most this thick (m; `surfaceLiftAt`'s reach). */
const PAVING = 0.3;

/**
 * Where feet stand at (x, z) under the throw's floor `floor` (`sinkHeightAt`): the track lies on that
 * floor, the paving as drawn (G-130), and feet stand on the ground under it, which the picture lifts
 * by the paving again (ADR-0045). A floor of a set piece's own (Alchemia's P-1) is kept.
 */
const feetUnder = (ctx: SimContext, x: number, floor: number, z: number): number => {
  const feet = ctx.streamer.ground.heightAt(x, z, floor + PAVING);
  return Math.abs(floor - feet) <= PAVING ? feet : floor;
};

/** Plays `e`'s planned throw on by `dt`; true once it stands again (the component is gone then). */
export const stepStrikeRun = (ctx: SimContext, world: World<Entity>, e: Entity, s: Struck, run: StrikeRun, dt: number): boolean => {
  run.t += dt;
  if (run.t >= run.plan.rest.t && run.fatal && !run.dealt) {
    run.dealt = true;
    kill(ctx, e, run.by, runDriver(ctx, run.driver), lastWay(run));
  }
  if (run.up !== null && run.t >= run.up + (GETUP.to - GETUP.from)) {
    const rest = run.plan.rest.at;
    e.position = { x: rest.x, y: feetUnder(ctx, rest.x, rest.y - LYING, rest.z), z: rest.z };
    e.yaw = s.yaw;
    world.removeComponent(e, "struck");
    delete e.carPose;
    return true;
  }
  const c = trackAt(run.plan.track, run.t);
  const at = { x: c.x, y: c.y - LYING, z: c.z };
  e.position = at;
  e.velocity = { x: 0, y: 0, z: 0 };
  s.phase = phaseOf(run) === "getup" ? "getup" : phaseOf(run) === "down" ? "down" : "thrown";
  s.spot = at;
  e.carPose = clipPose(s, run, at);
  return false;
};
