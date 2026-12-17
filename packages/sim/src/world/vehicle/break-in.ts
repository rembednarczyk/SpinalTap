import { type EntityId, VEHICLE_SIZE, isDrivable } from "@seki/core";
import type { Entity, ParkedCarRef } from "../components";
import type { SimContext } from "../context";
import { lowerFlag, raiseFlag } from "../domain-ops";
import { offend } from "../street";

/**
 * Breaking into a parked car (ADR-0097 §3): the street's parked cars (ADR-0050) are static solids
 * drawn by the scenery; she smashes the driver's window, the car becomes one of hers with its
 * physics and its place stays empty for good (`parkedTakenFlag`). As the car theft of the open
 * world games (GTA's "steal a parked car"): a few seconds at the door, a crime if anyone sees it.
 */

/** The prompt of a parked car she can break into (a key of the content catalogs, ADR-0056). */
export const BREAK_IN_PROMPT = "prompt.car.break";
/** How long she works at the door before she gets in (s): the window smashed, the lock forced. */
export const BREAK_IN_WAIT = 2.2;
/** How near the car's side she must stand (m), as to take a street car. */
const BREAK_IN_REACH = 2.4;

export type ParkedEntity = Entity & { parkedCar: ParkedCarRef };

/** The parked car she can break into: drivable, within reach of its side; the nearest. */
export const parkedCarToBreak = (ctx: SimContext, player: Entity): ParkedEntity | null => {
  let best: { e: ParkedEntity; d: number } | null = null;
  for (const e of ctx.world.with("parkedCar")) {
    const p = e.parkedCar;
    if (!isDrivable(p.model)) continue;
    const dx = player.position.x - e.position.x;
    const dz = player.position.z - e.position.z;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || Math.abs(player.position.y - e.position.y) > 2) continue;
    const { width, length } = VEHICLE_SIZE[p.model];
    const [tx, tz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const fwd = Math.abs(dx * tx + dz * tz) - length / 2;
    const lat = Math.abs(dx * tz - dz * tx) - width / 2;
    const d = Math.hypot(Math.max(fwd, 0), Math.max(lat, 0));
    if (d <= BREAK_IN_REACH && (!best || d < best.d)) best = { e, d };
  }
  return best?.e ?? null;
};

/*
 * A break-in is not yet a theft (ADR-0116 stage 8d2): the window smashed at the door is `carBreakIn`, and the car is
 * stolen (`theft`, ADR-0116 stage 8a) once she drives it `DRIVE_OFF` from where it stood when she last sat down in it.
 * Till then a flag of the domain keeps the car's id and that spot (`car-broken:<id>@<x>,<z>`), so a save in between
 * keeps it, without a schema change. A save gives her cars new ids in their order (`restoreCars`), so the flags are
 * saved under those (`savedBreakIns`). The theft of the car broken into is the same deed carried on: it raises the
 * heat no higher than a theft alone would (`followsBreakIn`).
 */

/** How far from where it stood when she sat down in it she drives a car she broke into before it is stolen (m). */
export const DRIVE_OFF = 5;
const BROKEN_PREFIX = "car-broken:";

/** The flag of the car `id` broken into, measured from `at`. */
export const brokenFlag = (id: EntityId, at: { x: number; z: number }): string => `${BROKEN_PREFIX}${id}@${at.x.toFixed(1)},${at.z.toFixed(1)}`;

/** The flag of a break-in into the car `id` not driven off yet, with the spot it is measured from; null when there is none. */
const brokenOf = (flags: readonly string[], id: EntityId): { flag: string; x: number; z: number } | null => {
  const head = `${BROKEN_PREFIX}${id}@`;
  const flag = flags.find((f) => f.startsWith(head));
  if (!flag) return null;
  const [x, z] = flag.slice(head.length).split(",").map(Number);
  return x === undefined || z === undefined || !Number.isFinite(x) || !Number.isFinite(z) ? null : { flag, x, z };
};

/** The car `id` is gone or new: a break-in flag left of an earlier car with its id goes too. */
export const forgetBreakIn = (ctx: SimContext, id: EntityId): void => {
  const old = brokenOf(ctx.state.domain.flags, id);
  if (old) lowerFlag(ctx, old.flag);
};

/** She smashed the window of the parked car `p`, now her car `id`: a break-in where it stands, remembered till she drives off. */
export const brokenInto = (ctx: SimContext, p: Entity, id: EntityId): void => {
  offend(ctx, "carBreakIn", p.position);
  raiseFlag(ctx, brokenFlag(id, p.position));
};

/** She sat down in `car` (the clip of getting in over): a car she broke into is measured from where it stands now, not where it was pushed from. */
export const satDown = (ctx: SimContext, car: Entity): void => {
  const broken = brokenOf(ctx.state.domain.flags, car.id);
  const now = brokenFlag(car.id, car.position);
  if (!broken || broken.flag === now) return;
  lowerFlag(ctx, broken.flag);
  raiseFlag(ctx, now);
};

/** Her car `car` she broke into, now `DRIVE_OFF` from where she sat down in it: stolen, the theft of stage 8a (`carTheft`). */
export const droveOff = (ctx: SimContext, car: Entity): void => {
  const broken = brokenOf(ctx.state.domain.flags, car.id);
  if (!broken || Math.hypot(car.position.x - broken.x, car.position.z - broken.z) < DRIVE_OFF) return;
  lowerFlag(ctx, broken.flag);
  offend(ctx, "theft", car.position, undefined, undefined, { carTheft: true, followsBreakIn: true });
};

/**
 * The domain's flags as saved: each break-in's under the id its car gets back on a load (its place among `ids`, her
 * cars oldest first, past `base`), one whose car is gone dropped.
 */
export const savedBreakIns = (flags: readonly string[], ids: readonly EntityId[], base: EntityId): readonly string[] => {
  if (!flags.some((f) => f.startsWith(BROKEN_PREFIX))) return flags;
  return flags.flatMap((f) => {
    if (!f.startsWith(BROKEN_PREFIX)) return [f];
    const at = f.indexOf("@");
    const i = ids.indexOf(Number(f.slice(BROKEN_PREFIX.length, at)));
    return i < 0 ? [] : [`${BROKEN_PREFIX}${base + i}${f.slice(at)}`];
  });
};
