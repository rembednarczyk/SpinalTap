import { type EntityId, type Vec3, vehicleSpec } from "@seki/core";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { sinkHeightAt } from "../drive-surface";
import { cross, toWorld } from "./frame";
import { type CarState, mountOf } from "./state";
import { blow, driverOf, kill, laterDraw } from "./strike";
import { phaseOf } from "./strike-run";
import { WHEEL_RISK } from "./strike-risk";
import type { CarGround } from "./car-ground";

/*
 * A car's wheels over someone lying on the road (ADR-0118): struck and down, knocked out, or a
 * corpse. The body is a low bump in the ground its wheels see, so the springs lift the car over it
 * (a short jolt, no roll-over); each wheel strikes it once a pass, as it rolls onto it, never the
 * car's body every step. The car's body passes over the lying (`collideBodies` leaves them be).
 * A standing car does not strike a body by or under its wheels (verifier of #1427): only a wheel
 * rolling onto it does (`runOverLying`).
 */

/** The lying body as a bump: its top over the road and its half thickness across (m), the tyre's half width. */
export const BUMP = { height: 0.2, radius: 0.22 } as const;
const TYRE_HALF = 0.12;
/** A wheel on a body is off it only this much farther than it came on (m). */
const RELEASE = 0.3;
/** Half the lying body's length along its heading (m): from the feet to the head. */
const HALF_LENGTH = 0.85;
/** Bodies this far from the car's centre are looked at (m). */
const REACH = 6;
/** A wheel slower than this over the road (m/s) rolls onto a body without a blow: a car creeping, settling or rocking on its springs. */
export const ROLLING = 0.3;
/** A body lying farther than this over or under a wheel's floor (m) is on another floor: a deck over or under the road, the bed under open water. */
const LEVEL = 0.5;
/** The steepest fall a body lies along with the ground (m a m), steeper than W-3's brink (1.13): its ends lie at most this over or under its middle a m off. */
const STEEP = 1.5;

/** Someone lying where a wheel may go over them, with their axis on the ground: from `a` (`ya` high) by the middle (`y`) to `b` (`yb`). */
export interface Lying {
  readonly e: Entity;
  readonly a: { readonly x: number; readonly z: number };
  readonly b: { readonly x: number; readonly z: number };
  readonly y: number;
  readonly ya: number;
  readonly yb: number;
}

/**
 * Lying on the road: a car's struck from its landing till it starts to get up (rising, the car's body
 * strikes it anew, `collideBodies`), knocked out or dead (not carried nor hidden); never the player
 * nor a taken car's driver.
 */
export const isLying = (e: Entity): boolean => {
  if (!e.body || e.player || e.ejected) return false;
  const run = e.struck?.run;
  if (run) return run.t >= run.plan.landT && phaseOf(run) !== "getup";
  if (e.struck) return false;
  return !!e.unconscious && !e.downed?.carried && !e.downed?.hidden;
};

const yawOf = (e: Entity): number => {
  const run = e.struck?.run;
  return run ? run.plan.rest.yaw : e.yaw;
};

/**
 * The lying bodies within reach of `car`, in id order. Their head and feet lie on the floor under
 * them (G-1199), the one a thrown body falls to (`sinkHeightAt`, seen from over the middle), up or
 * down a fall with the ground, but never farther off the middle than the steepest fall: past a
 * deck's edge an end hangs, it does not lie on the road under it.
 */
export const lyingNear = (ctx: SimContext, car: CarState): Lying[] => {
  const out: Lying[] = [];
  const g = ctx.streamer.ground;
  for (const e of ctx.world.with("body")) {
    if (!isLying(e) || Math.abs(e.position.x - car.pos.x) > REACH || Math.abs(e.position.z - car.pos.z) > REACH) continue;
    const yaw = yawOf(e);
    const { x, y, z } = e.position;
    const [sx, sz] = [Math.sin(yaw) * HALF_LENGTH, Math.cos(yaw) * HALF_LENGTH];
    const end = (ex: number, ez: number): number => {
      const off = sinkHeightAt(g, ex, ez, y + HALF_LENGTH) - y;
      return y + Math.max(-STEEP * HALF_LENGTH, Math.min(STEEP * HALF_LENGTH, off));
    };
    out.push({ e, a: { x: x - sx, z: z - sz }, b: { x: x + sx, z: z + sz }, y, ya: end(x - sx, z - sz), yb: end(x + sx, z + sz) });
  }
  return out.sort((p, q) => p.e.id - q.e.id);
};

/** Where along the segment a-b (0 at a, 1 at b) its point nearest (x, z) on the ground is. */
const along = (x: number, z: number, a: Lying["a"], b: Lying["b"]): number => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const len = dx * dx + dz * dz;
  return len > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len)) : 0;
};

/** Distance from (x, z) to the segment a-b on the ground. */
const toSegment = (x: number, z: number, a: Lying["a"], b: Lying["b"]): number => {
  const k = along(x, z, a, b);
  return Math.hypot(x - a.x - (b.x - a.x) * k, z - a.z - (b.z - a.z) * k);
};

/** Distance between the segments p0-p1 and a-b on the ground (their ends against the other, or 0 crossing). */
const betweenSegments = (p0: Lying["a"], p1: Lying["a"], a: Lying["a"], b: Lying["b"]): number => {
  const cross = (o: Lying["a"], u: Lying["a"], w: Lying["a"]): number => (u.x - o.x) * (w.z - o.z) - (u.z - o.z) * (w.x - o.x);
  const d1 = cross(a, b, p0);
  const d2 = cross(a, b, p1);
  const d3 = cross(p0, p1, a);
  const d4 = cross(p0, p1, b);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  return Math.min(toSegment(p0.x, p0.z, a, b), toSegment(p1.x, p1.z, a, b), toSegment(a.x, a.z, p0, p1), toSegment(b.x, b.z, p0, p1));
};

/**
 * Someone lying on the floor at height `floor` under a wheel at (x, z), not on a floor over or under
 * it (G-1196): the body's axis at its point nearest the wheel, between the middle and an end
 * (G-1199), is within `LEVEL` of it.
 */
const onFloor = (l: Lying, x: number, z: number, floor: number): boolean => {
  const k = 2 * along(x, z, l.a, l.b);
  const y = k < 1 ? l.ya + (l.y - l.ya) * k : l.y + (l.yb - l.y) * (k - 1);
  return Math.abs(y - floor) <= LEVEL;
};

/** Does a body's bump reach into the box [x0, x1] x [z0, z1]: its axis's box, `BUMP.radius` wider, meets it? */
const bumpIn = (l: Lying, x0: number, z0: number, x1: number, z1: number): boolean =>
  Math.min(l.a.x, l.b.x) - BUMP.radius < x1 && Math.max(l.a.x, l.b.x) + BUMP.radius > x0 && Math.min(l.a.z, l.b.z) - BUMP.radius < z1 && Math.max(l.a.z, l.b.z) + BUMP.radius > z0;

/**
 * The ground with the lying bodies on it as bumps (a raised cosine across each), for the wheels' springs. Its
 * highest in a box (ADR-0120 D1) is the ground's and a bump's height where one reaches into it: the ground's own
 * bound, carried over with the rest, would be too low over a body.
 */
export const bumpyGround = (g: CarGround, lying: readonly Lying[]): CarGround => {
  if (lying.length === 0) return g;
  const highestIn = g.highestIn?.bind(g);
  return {
    ...g,
    ...(highestIn && {
      highestIn: (x0: number, z0: number, x1: number, z1: number, from: number, need?: number) =>
        highestIn(x0, z0, x1, z1, from, need) + (lying.some((l) => bumpIn(l, x0, z0, x1, z1)) ? BUMP.height : 0),
    }),
    heightAt: (x, z, from) => {
      const h = g.heightAt(x, z, from);
      let bump = 0;
      for (const l of lying) {
        const d = toSegment(x, z, l.a, l.b);
        if (d < BUMP.radius && onFloor(l, x, z, h)) bump = Math.max(bump, BUMP.height * Math.cos((Math.PI * d) / (2 * BUMP.radius)) ** 2);
      }
      return h + bump;
    },
  };
};

/**
 * Each wheel rolling onto a lying body this step strikes it once (ADR-0118): the event, and for the
 * living a blow of `WHEEL_RISK` from its own stream; a struck figure's run takes the blow and, killed,
 * stays down. Rolling onto it: this step's way of the wheel comes within the bump's reach of the
 * body's axis from out of it, its tread (the car's velocity at the wheel, the turn included) at
 * `ROLLING` or faster. A wheel on the body when the car first sees it there (it fell, was put down or
 * landed by a standing car), or creeping onto it slower, is on it without a blow, so the jolt of
 * the bump appearing under a standing car strikes nobody. A wheel stays on the body till it is a
 * margin farther off than it came on; off it, it may strike it again on another pass. A wheel over
 * a body on another floor of `ground` (G-1196) is not on it, as its springs feel no bump there. `dt`: the car's own
 * step (`carPace`); `counts`: what its speed counts at for the blow (`crashPace`).
 */
export const runOverLying = (ctx: SimContext, car: CarState, self: EntityId, lying: readonly Lying[], ground: CarGround, dt: number, counts = 1): void => {
  if (car.wheels.length === 0 || lying.length === 0) {
    delete car.marks?.under;
    return;
  }
  const spec = vehicleSpec(car.model);
  const speed = Math.hypot(car.vel.x, car.vel.z) * counts;
  // By the body's id: someone killed under a wheel is a corpse of the same id after the step, and the wheel stays on it.
  const under = car.marks?.under ?? new Map<EntityId, number>();
  const seen = new Set<EntityId>();
  for (const l of lying) {
    const known = under.get(l.e.id);
    const was = known ?? 0;
    seen.add(l.e.id);
    let mask = 0;
    for (let i = 0; i < car.wheels.length; i++) {
      const m = toWorld(car.q, mountOf(spec, i));
      const turn = cross(car.ang, m);
      const v = { x: car.vel.x + turn.x, z: car.vel.z + turn.z };
      const now = { x: car.pos.x + m.x, z: car.pos.z + m.z };
      const before = { x: now.x - v.x * dt, z: now.z - v.z * dt };
      // On it from within the bump's reach; off it only past a margin more (hysteresis: a wheel at the body's end does not strike twice).
      const on = was & (1 << i);
      if (betweenSegments(before, now, l.a, l.b) >= BUMP.radius + TYRE_HALF + (on ? RELEASE : 0)) continue;
      // Its floor as its spring sees it from the mount: a deck over the body or open water over the bed is not the body's floor.
      if (!onFloor(l, now.x, now.z, ground.heightAt(now.x, now.z, car.pos.y + m.y))) continue;
      mask |= 1 << i;
      if (!on && known !== undefined && Math.hypot(v.x, v.z) * counts >= ROLLING) wheelOver(ctx, self, l.e, i, speed, { x: now.x, y: l.y, z: now.z });
    }
    // Every body in reach is kept, the wheels off it too: one seen first is told from one rolled onto.
    under.set(l.e.id, mask);
  }
  for (const id of [...under.keys()]) if (!seen.has(id)) under.delete(id);
  car.marks = { ...car.marks, under };
};

const DOWN: Vec3 = { x: 0, y: -1, z: 0 };

/** Wheel `wheel` of `self` rolls onto `e`: the event, the blow, the death if it kills. */
const wheelOver = (ctx: SimContext, self: EntityId, e: Entity, wheel: number, speed: number, at: Vec3): void => {
  ctx.bus.emit("VehicleRanOverBody", { vehicleId: self, body: e.id, wheel, speed, at });
  const run = e.struck?.run;
  run?.hits.push({ t: run.t, part: "wheel", at, dir: DOWN, speed });
  if (!e.health || e.health.current <= 0) return;
  const driver = driverOf(ctx, self);
  const by = driver?.id ?? self;
  const fatal = blow(ctx, e, WHEEL_RISK, laterDraw(ctx, e, `wheel${wheel}`), by, driver, DOWN);
  if (!fatal) return;
  if (run) {
    run.fatal = true;
    run.by = by;
    run.up = null;
    // Still sliding, it dies where it stops (`strike-run.ts`); at rest already, now.
    if (run.t < run.plan.rest.t || run.dealt) return;
    run.dealt = true;
  }
  kill(ctx, e, by, DOWN);
};
