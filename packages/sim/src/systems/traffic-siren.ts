import { bodySpec } from "@seki/core";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
import type { TrafficRoute } from "../content/traffic";
import type { SimContext } from "../world/context";
import type { Entity } from "../world/components";
import { tessenHunts } from "../world/police-chase";
import { poseOn } from "../world/police-driver";
import { sirenOn } from "../world/police-siren";
import type { PoliceUnit } from "../world/police-unit";
import { lanePose } from "../world/traffic";

/*
 * The street's traffic giving way to a Tessen car with its siren on (ADR-0116 §4, stage 5c): a vehicle
 * with one coming up behind it in its lane pulls over to the right, by the same `aside` it goes round
 * the player with (`MAX_ASIDE` at most), as far as its right side stays on the carriageway, as drivers
 * pull over for an emergency vehicle. Where that lets the car by, it slows to a crawl till it has gone
 * past; where the street is too narrow, it keeps its pace on the kerb's side and the car follows it.
 * One whose way ahead the car's way crosses stops short of the crossing till the car is over it, as
 * the traffic gives way at a crossing (`yieldAtCrossing`), but always to the car: one already on the
 * crossing goes on and clears it. Read only while a unit has its siren on.
 */

type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };
type Half = { readonly l: number; readonly w: number };

/**
 * A car with its siren on this far behind a vehicle, or nearer (m, its middle to the vehicle's), makes it pull over;
 * it keeps over till the car is past it by this much more than their half lengths (m). Art. 9 ust. 1 PoRD ("niezwłoczne
 * usunięcie się z jego drogi"), the distances rules of the game.
 */
const BEHIND = 40;
const PAST = 1;
/** It is in the vehicle's lane, within this much of its middle line across it (m), heading its way (the cosine between them at least); reckoning. */
const ACROSS = 1.6;
const ALONG = 0.7;
/** The car on the call needs this much room beside the vehicle's side (m): its own driver's `SIDE_ROOM` and a margin (rule of the game). */
const ROOM = 0.6;
/** Pulled over far enough to let it by, the vehicle crawls at this pace (m/s): art. 9 ust. 1 PoRD lets it stop, rule of the game. */
const CRAWL = 2;
/** How far it pulls over is tried in steps of this much (m), its right side read at its front, middle and back: reckoning. */
const STEP = 0.2;

// Art. 9 ust. 1 PoRD: a vehicle stops for a car on a call crossing its way; the distances below are rules of the game.
/** A car on a call's way ahead is read this far (m) in steps of this much (m) for a crossing; a vehicle's own up to `CROSS_LOOK`, from this near the car (m). */
const SIREN_LOOK = 40;
const LOOK_STEP = 2;
const CROSS_LOOK = 25;
const CROSS_NEAR = 70;
/**
 * A car on a call that has stood on its way this long (s) crosses nobody's way: the traffic goes on over the crossing (G-2143).
 * Else one that stopped for it with its nose on the car's way, or held those the car waits behind, stood with it for good.
 * On Tessen's hunt it waits on as ever.
 */
const STOOD = 3;
/** Margin a vehicle stopping for the car keeps beside its body (m), the gap it stops short with, and its braking (m/s²): the traffic's (rules of the game, `traffic-yield.ts`). */
const CROSS_MARGIN = 0.5;
const STOP_GAP = 1.2;
const BRAKE = 6;

type SirenCar = { readonly u: PoliceUnit; readonly car: Entity; readonly half: { readonly x: number; readonly z: number } };

const onCarriageway = (x: number, z: number): boolean => onRoad(x, z) && !inBuilding(x, z);

/** The cars on calls with their sirens on, with their bodies, on the level of `y`. */
const sirenCars = (ctx: SimContext, y: number): SirenCar[] => {
  const out: SirenCar[] = [];
  for (const u of ctx.session.police.units) {
    if (!sirenOn(u)) continue;
    const car = ctx.world.with("car").entities.find((e) => e.id === u.id);
    if (car?.car && Math.abs(car.position.y - y) <= 2) out.push({ u, car, half: bodySpec(car.car.model).half });
  }
  return out;
};

/** The widest of `cars` coming up behind the vehicle at `pose` in its lane, or not yet past it (half width, m); null with none. */
const sirenBehind = (cars: readonly SirenCar[], pose: Pose, half: Half): number | null => {
  let wide: number | null = null;
  for (const { car: c, half: own } of cars) {
    const [dx, dz] = [c.position.x - pose.x, c.position.z - pose.z];
    const fwd = dx * pose.tx + dz * pose.tz;
    const across = Math.abs(dx * pose.tz - dz * pose.tx);
    if (fwd > half.l + own.z + PAST || fwd < -BEHIND || across > ACROSS || Math.sin(c.yaw) * pose.tx + Math.cos(c.yaw) * pose.tz < ALONG) continue;
    wide = Math.max(wide ?? 0, own.x);
  }
  return wide;
};

/** How far right of its lane (m, up to `most`) the vehicle `half` at arc length `s` keeps its right side on the carriageway. */
const roomRight = (lane: TrafficRoute, s: number, half: Half, most: number): number => {
  let room = 0;
  for (let a = STEP; a <= most + 1e-9; a += STEP) {
    const fits = [-half.l, 0, half.l].every((d) => {
      const p = lanePose(lane, Math.max(0, Math.min(lane.length, s + d)), a + half.w);
      return onCarriageway(p.x, p.z);
    });
    if (!fits) break;
    room = a;
  }
  return room;
};

type Way = { readonly path: PoliceUnit["path"]; readonly along: number; readonly back: number; readonly way: readonly Pose[]; readonly box: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number } };

/** Each car's way ahead as `crossingAhead` reads it, from its back on, with the box round it: once a step, not once for every vehicle near it (G-1771). */
const sirenWays = new WeakMap<PoliceUnit, Way>();
const sirenWay = (u: PoliceUnit, back: number): Way => {
  const known = sirenWays.get(u);
  if (known && known.path === u.path && known.along === u.along && known.back === back) return known;
  const way: Pose[] = [];
  for (let d = -back; d <= SIREN_LOOK; d += LOOK_STEP) way.push(poseOn(u.path, Math.min(u.path.length, Math.max(0, u.along + d))));
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const q of way) [box.minX, box.maxX, box.minZ, box.maxZ] = [Math.min(box.minX, q.x), Math.max(box.maxX, q.x), Math.min(box.minZ, q.z), Math.max(box.maxZ, q.z)];
  const out = { path: u.path, along: u.along, back, way, box };
  sirenWays.set(u, out);
  return out;
};

/**
 * How far along its lane the vehicle at `s` may drive before a crossing of `cars`' ways ahead (m from its middle); Infinity
 * with none. A crossing is where its way first comes within both half widths and `CROSS_MARGIN` of a car's way, read from
 * the car's back on: across it, or into it (a merge), not against it (the lane beside it the other way). Its front already
 * that near, it is on the crossing, or in the car's lane, and goes on (pulling over for it, `sirenBehind`).
 */
const crossingAhead = (cars: readonly SirenCar[], lane: TrafficRoute, s: number, at: Pose, half: Half): number => {
  let most = Infinity;
  for (const { u, car, half: own } of cars) {
    if (Math.abs(car.position.x - at.x) > CROSS_NEAR || Math.abs(car.position.z - at.z) > CROSS_NEAR) continue;
    const reach = own.x + half.w + CROSS_MARGIN;
    const { way, box } = sirenWay(u, own.z);
    for (let d = 0; d <= Math.min(CROSS_LOOK, most); d += 1) {
      const p = lanePose(lane, Math.min(lane.length, s + d));
      // Farther from the box round the way than the reach, a metre to spare, it meets none of it; nor a point farther along
      // one axis (the distance is never under it): the same hits, without the roots (G-1771).
      const far = reach + 1;
      if (p.x < box.minX - far || p.x > box.maxX + far || p.z < box.minZ - far || p.z > box.maxZ + far) continue;
      const hit = way.find((q) => Math.abs(q.x - p.x) < reach && Math.abs(q.z - p.z) < reach && Math.hypot(q.x - p.x, q.z - p.z) < reach);
      if (!hit) continue;
      if (hit.tx * p.tx + hit.tz * p.tz > -ALONG && d > half.l + CROSS_MARGIN) most = d - half.l;
      break;
    }
  }
  return most;
};

/**
 * A vehicle of the traffic at `s` on `lane` (`pose` its lane's middle there) giving way to the cars on calls with their
 * sirens on: how far right it pulls over (one coming up behind it) and the most it drives meanwhile (m/s; a crawl
 * where it lets the car by, a stop short of the car's way across its own); null with none.
 */
export const giveWayToSirens = (ctx: SimContext, lane: TrafficRoute, s: number, pose: Pose, y: number, half: Half, most: number): { aside: number; cap: number } | null => {
  if (!ctx.session.police.units.some(sirenOn)) return null;
  const cars = sirenCars(ctx, y);
  if (cars.length === 0) return null;
  const wide = sirenBehind(cars, pose, half);
  if (wide !== null) {
    const aside = roomRight(lane, s, half, most);
    return { aside, cap: aside >= wide + half.w + ROOM ? CRAWL : Infinity };
  }
  const crossing = tessenHunts(ctx.state.domain.heat) ? cars : cars.filter(({ u }) => u.stuck <= STOOD);
  const gap = crossingAhead(crossing, lane, s, pose, half);
  if (gap === Infinity) return null;
  return { aside: 0, cap: gap <= STOP_GAP ? 0 : Math.sqrt(2 * BRAKE * (gap - STOP_GAP)) };
};
