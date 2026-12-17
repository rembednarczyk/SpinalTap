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
 * stolen (`theft`, ADR-0116 stage 8a) once she drives it `DRIVE_OFF` from where it stood, past what it was moved
 * without her (pushed, rammed) while she was out of it. Till then a flag of the domain keeps the car's id, the spot it is
 * measured from, where she left it and whether the break-in was reported (`car-broken:<id>@<x>,<z>[;<x>,<z>][#seen]`),
 * so a save in between keeps it, without a schema change. A save gives her cars new ids in their order (`restoreCars`),
 * so the flags are saved under those (`savedBreakIns`). The theft of a car whose break-in was reported is the same deed
 * carried on: it raises the heat no higher than a theft alone would (`followsBreakIn`).
 */

/** How far from where it stood she drives a car she broke into before it is stolen (m). */
export const DRIVE_OFF = 5;
/** Moved this far while she was out of it (m), the car was moved without her: the spot it is measured from goes with it. */
const MOVED_WITHOUT_HER = 0.3;
const BROKEN_PREFIX = "car-broken:";
const SEEN = "#seen";

interface BreakIn {
  readonly flag: string;
  readonly id: EntityId;
  /** The spot the drive off is measured from. */
  readonly from: { x: number; z: number };
  /** Where the car stood when she got out of it; none while she is in it. */
  readonly left: { x: number; z: number } | null;
  /** The break-in was reported. */
  readonly seen: boolean;
}

const xz = (p: { x: number; z: number }): string => `${p.x.toFixed(1)},${p.z.toFixed(1)}`;

/** The flag of the car `id` broken into, measured from `from`. */
export const brokenFlag = (id: EntityId, from: { x: number; z: number }, left: { x: number; z: number } | null = null, seen = false): string =>
  `${BROKEN_PREFIX}${id}@${xz(from)}${left ? `;${xz(left)}` : ""}${seen ? SEEN : ""}`;

const FLAG = /^car-broken:(\d+)@(-?[\d.]+),(-?[\d.]+)(?:;(-?[\d.]+),(-?[\d.]+))?(#seen)?$/;

/** The break-in into the car `id` not driven off yet; null when there is none. */
const brokenOf = (flags: readonly string[], id: EntityId): BreakIn | null => {
  const head = `${BROKEN_PREFIX}${id}@`;
  const flag = flags.find((f) => f.startsWith(head));
  const m = flag ? FLAG.exec(flag) : null;
  if (!flag || !m) return null;
  const left = m[4] !== undefined && m[5] !== undefined ? { x: Number(m[4]), z: Number(m[5]) } : null;
  return { flag, id, from: { x: Number(m[2]), z: Number(m[3]) }, left, seen: m[6] !== undefined };
};

/** The break-in `b` with its parts changed: its flag swapped. */
const rewrite = (ctx: SimContext, b: BreakIn, change: Partial<Pick<BreakIn, "from" | "left" | "seen">>): void => {
  const next = { ...b, ...change };
  const flag = brokenFlag(b.id, next.from, next.left, next.seen);
  if (flag === b.flag) return;
  lowerFlag(ctx, b.flag);
  raiseFlag(ctx, flag);
};

/** The car `id` is gone or new: a break-in flag left of an earlier car with its id goes too. */
export const forgetBreakIn = (ctx: SimContext, id: EntityId): void => {
  const old = brokenOf(ctx.state.domain.flags, id);
  if (old) lowerFlag(ctx, old.flag);
};

/** She smashed the window of the parked car `p`, now her car `id`: a break-in where it stands, remembered till she drives off. */
export const brokenInto = (ctx: SimContext, p: Entity, id: EntityId): void => {
  offend(ctx, "carBreakIn", p.position, undefined, undefined, { brokenCar: id });
  raiseFlag(ctx, brokenFlag(id, p.position));
};

/** The break-in into the car `id` reached the security: its theft carries it on (`followsBreakIn`). */
export const breakInReported = (ctx: SimContext, id: EntityId): void => {
  const b = brokenOf(ctx.state.domain.flags, id);
  if (b) rewrite(ctx, b, { seen: true });
};

/** She got out of `car`: where it stands, to tell later whether it was moved without her. */
export const leftCar = (ctx: SimContext, car: Entity): void => {
  const b = brokenOf(ctx.state.domain.flags, car.id);
  if (b) rewrite(ctx, b, { left: { x: car.position.x, z: car.position.z } });
};

/** She sat down in `car` (the clip of getting in over): moved without her since she left it, its spot goes with it. */
export const satDown = (ctx: SimContext, car: Entity): void => {
  const b = brokenOf(ctx.state.domain.flags, car.id);
  if (!b?.left) return;
  const dx = car.position.x - b.left.x;
  const dz = car.position.z - b.left.z;
  rewrite(ctx, b, { left: null, ...(Math.hypot(dx, dz) > MOVED_WITHOUT_HER ? { from: { x: b.from.x + dx, z: b.from.z + dz } } : {}) });
};

/** Her car `car` she broke into, now `DRIVE_OFF` from where it stood (past its moves without her): stolen, the theft of stage 8a (`carTheft`). */
export const droveOff = (ctx: SimContext, car: Entity): void => {
  const b = brokenOf(ctx.state.domain.flags, car.id);
  if (!b || Math.hypot(car.position.x - b.from.x, car.position.z - b.from.z) < DRIVE_OFF) return;
  lowerFlag(ctx, b.flag);
  offend(ctx, "theft", car.position, undefined, undefined, { carTheft: true, ...(b.seen ? { followsBreakIn: true as const } : {}) });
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
