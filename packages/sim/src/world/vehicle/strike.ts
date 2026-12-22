import { type EntityId, type Vec3, applyDamage, bodySpec } from "@seki/core";
import { deriveRandom } from "../../rng/derive-random";
import { type Hold, foothold } from "../../systems/movement-system";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { dealDamage } from "../deal-damage";
import { sinkHeightAt } from "../drive-surface";
import { solidIndexOf } from "../solid-index";
import { type Collider, closestXZ, colliderTop, overCollider, pushCircleOut } from "../solids";
import { isEngaged, noteViolence } from "../street";
import { DAMAGE_ENERGY, takeHit } from "./damage";
import type { CarState } from "./state";
import { PEDESTRIAN, type StrikeSide, frontOf, strikeKind } from "./strike-front";
import { deathRisk, either, harmShare, wallRisk } from "./strike-risk";
import { BODY_R, DUCK, FLOOR_FROM, LYING, type StrikeWorld, planStrike } from "./strike-track";

/*
 * A car with physics against someone on foot (ADR-0118): the contact's class and track
 * (`strike-front.ts`, `strike-track.ts`), the exchange of momentum with the car, the blow's harm
 * and the risk of death from the strike's own stream (`strike-risk.ts`), the crime as for any
 * blow of hers. The figure then follows the track (`struck.ts`) and dies, or gets up, where it rests.
 */

/** Faster than this into someone (m/s) a car strikes them; slower it only pushes them aside. */
export const RUN_OVER = 4;
/** A background figure a car hits gets this health (a resident's, as the content's civilians). */
const BACKGROUND_HP = 100;
/** Lying after the rest before getting up: from `from` at `RUN_OVER`, `per` more a m/s over it, at most `most` (s). */
const DOWN = { from: 0.8, per: 0.08, most: 4 } as const;
/** The car's controls that count as braking at the contact (the somersault against the roof vault). */
const BRAKING = 0.3;

/** The player when she is at the wheel of `self`: the blows are hers. */
export const driverOf = (ctx: SimContext, self: EntityId): Entity | undefined => (self === ctx.session.driving ? ctx.world.with("player").first : undefined);

/** A solid's top more than this over the lying body's back is a wall to it, no more its floor (G-1205). */
const OVER = 0.1;
/** A solid's underside this little under the crown is still over it (m): the crown stopped at a slab's underside rounds a hair over it (G-1218). */
const HAIR = 1e-6;
/** How far round a point a thin top's neighbours are felt for its foothold (m): past a sill or two to the floor beside them. */
const BESIDE = 1;
/**
 * What holds the lying body on a top over a walker's foothold (G-1215): one as wide as the body, else a floor beside it, on
 * which it lies across both (two buckets side by side), within the body's thickness under the top (a stair's tread the next
 * one down) and `OVER` over it (higher, it is a wall to the body there, and a wall holds no lying body). A chair's seat with
 * the square a walker's step under it and a table rising by it holds no lying body: it slides off onto the square.
 */
const LIES: Hold = { width: 2 * BODY_R, step: 2 * LYING, up: OVER, pairs: true };

/**
 * Room over a top at (x, z) for the body's `height` (G-1216): no solid's underside over the point between the top and the body's
 * crown on it (one resting on the top is a wall or a step of its own). A stair house's roof 0.39 m under the storey's slab over
 * it has none for a body 0.45 m thick: stepped up onto it, its crown in the slab, the body was pushed out of the slab in plan,
 * metres to the slab's edge.
 */
const roomOver = (solids: readonly Collider[], x: number, z: number, top: number, height: number): boolean => {
  for (const c of solids) if (c.box.min.y > top + HAIR && c.box.min.y < top + height - HAIR && overCollider(c, x, z)) return false;
  return true;
};

/**
 * A solid's underside within `DUCK` under the body's crown `high` at (x, z), the ceiling over the body at most `DUCK` over it
 * (G-1221): an inner edge of one ceiling in steps, a ramp's cover, which the body flies on under where it fits over the floor
 * there (pressed down by the flight, `hitCeiling`), as a step offset's mirror. A slab's edge met from under the open sky, or a
 * beam deeper than that under the ceiling, stays a wall.
 */
const stepDown = (solids: readonly Collider[], c: Collider, x: number, z: number, high: number): boolean => {
  const under = c.box.min.y;
  if (under < high - DUCK) return false;
  for (const d of solids) if (d.box.min.y > under && d.box.min.y <= under + DUCK && overCollider(d, x, z)) return true;
  return false;
};

/**
 * The world a throw flies through: the floor the cars drive on but a set piece's open water, which a body sinks in (G-1185),
 * and the city's solids from the road up. A solid is a wall where its top, sloped or flat, rises more than `OVER` over the
 * body's back there, or less with no room over it for the body (`roomOver`, G-1216), else its floor where it holds a walker's
 * foot (`groundAt`, `foothold`): a podium, a step, a ramp's sloped wedge, not a railing nor a parapet over drops (G-1205), and
 * the lying body (`LIES`), not a chair's seat (G-1215). A wedge's box is as high as its upper end: as a box, a body on the ramp
 * lower down was pushed out of it sideways, the way out shortest in plan, through the ramp's parapet into the trench dug under it.
 * A slab over the body stops its flight at its underside (`ceiling`): flown up through it, the body lay on it a storey higher.
 */
export const strikeWorld = (ctx: SimContext): StrikeWorld => {
  const index = solidIndexOf(ctx.world);
  const spot = { x: 0, z: 0 };
  const world: StrikeWorld = {
    floor: (x, z, from) => {
      const ground = ctx.streamer.ground;
      let floor = sinkHeightAt(ground, x, z, from);
      // A top within `OVER` of the body's back: one it falls onto, not a slab it flies up through.
      const reach = from - FLOOR_FROM - LYING + OVER;
      const solids = index.collidersNear(x, z, x, z);
      let near: Collider[] | null = null;
      /**
       * The floor beside a thin top is off the point, as a walker's is in the solids round her (G-1213, G-1222): a doorway's sill
       * between two podiums with the earth under it lower than a step held no body. Asked for only when the point's own fail.
       */
      const holds = (c: Collider, top: number, hold?: Hold): boolean =>
        foothold(solids, ground, c, x, z, top, hold) || foothold((near ??= index.collidersNear(x - BESIDE, z - BESIDE, x + BESIDE, z + BESIDE)), ground, c, x, z, top, hold);
      for (const c of solids) {
        if (!overCollider(c, x, z)) continue;
        const top = colliderTop(c, x, z);
        if (top > floor && top <= reach && holds(c, top) && holds(c, top, LIES)) floor = top;
      }
      return floor;
    },
    wall: (x, z, r, low, high) => {
      let px = 0;
      let pz = 0;
      const near = index.collidersNear(x - r, z - r, x + r, z + r);
      for (const c of near) {
        if (c.box.max.y <= low + HAIR || c.box.min.y >= high - HAIR) continue;
        const at = closestXZ(c, x + px, z + pz, spot);
        const top = colliderTop(c, at.x, at.z);
        // A top over the back within `OVER` is a step the body goes up onto, as a character controller's, where the body fits on it.
        if (top <= low + OVER && (top <= low + HAIR || roomOver(near, at.x, at.z, top, high - low))) continue;
        // An underside within `DUCK` under the crown, a step down of the ceiling over the body, is one it goes on under (G-1221).
        if (stepDown(near, c, x, z, high) && world.floor(at.x, at.z, c.box.min.y - high + low + LYING + FLOOR_FROM) <= c.box.min.y - high + low) continue;
        const out = pushCircleOut(c, x + px, z + pz, r);
        px = out.x - x;
        pz = out.z - z;
      }
      return Math.hypot(px, pz) > 1e-6 ? { x: px, z: pz } : null;
    },
    ceiling: (x, z, low, high) => {
      let under: number | null = null;
      for (const c of index.collidersNear(x, z, x, z)) {
        const y = c.box.min.y;
        if (y > low && y <= high && (under === null || y < under) && overCollider(c, x, z)) under = y;
      }
      return under;
    },
  };
  return world;
};

/** A contact of the car's body with someone: where on the car, the push's way, out from the car's middle, and the closing speed. */
export interface Contact {
  readonly side: StrikeSide;
  /** Across the front, -1 at its left corner .. 1 at its right. */
  readonly across: number;
  readonly push: { readonly x: number; readonly z: number };
  readonly out: { readonly x: number; readonly z: number };
  readonly speed: number;
}

/** A blow's own stream (ADR-0118): the seed, the figure, the step and what struck it; the impact's roll is its first draw, so the plan's draws never shift it. */
const stream = (seed: number, id: EntityId, tick: number, what: string): (() => number) => {
  const rng = deriveRandom(seed, `strike:${id}:${tick}:${what}`);
  return () => rng.next();
};
const streamOf = (ctx: SimContext, b: Entity, what: string): (() => number) => stream(ctx.seed, b.id, ctx.tick, what);

/** The impact's roll against the risk of death (pure; the thousand seeds' test). */
export const impactRoll = (seed: number, id: EntityId, tick: number): number => stream(seed, id, tick, "impact")();

/**
 * A background figure struck (ADR-0118, decision 2 of 5.12): a full character from now, with health,
 * a victim and a witness as any; its system will not make it again this session. A resident of the
 * crowd is drawn from now as a passer-by is (ADR-0040), a civilian of its look: the crowd's puppet
 * knows no throw, no lying and no fall (verifier of #1427).
 */
const promote = (ctx: SimContext, b: Entity): void => {
  if (!b.passerby) return;
  ctx.world.removeComponent(b, "passerby");
  if (b.view?.kind === "crowd") b.view = { kind: "npc", preset: "civilian", look: b.view.look, umbrella: b.view.umbrella };
  if (!b.health) ctx.world.addComponent(b, "health", { current: BACKGROUND_HP, max: BACKGROUND_HP });
  delete b.activity;
  ctx.session.runDown.add(b.id);
};

/**
 * A blow of risk `p` (drawn `u`) on `b`: the survivor's harm now, the usual way (`applyDamage`,
 * `lastHitBy`, `DamageDealt` with `dir`), her assault when she drives. True when it kills: the roll,
 * or harm past the health left; the death itself is `kill`'s, where and when the body rests.
 */
export const blow = (ctx: SimContext, b: Entity, p: number, u: number, by: EntityId, driver: Entity | undefined, dir: Vec3): boolean => {
  if (b.health && b.health.current <= 0) return false;
  if (driver) {
    // As a blow of hers (ADR-0029): a hit-and-run (ADR-0116 stage 8c) on anyone not fighting her (one without health too, as before), its death a murder.
    noteViolence(ctx, b, isEngaged(b), b.position, b.unconscious ? b.id : undefined, true);
    b.lastHitBy = driver.id;
  }
  if (b.ai && !b.unconscious) b.ai.alerted = true;
  if (!b.health) return false;
  b.lastHitCause = "struck";
  const harm = Math.max(1, Math.round(b.health.max * harmShare(p)));
  const fatal = u < p || harm >= b.health.current;
  const amount = Math.min(harm, b.health.current - 1);
  if (amount > 0) {
    b.health = applyDamage(b.health, amount);
    ctx.bus.emit("DamageDealt", { sourceId: by, targetId: b.id, amount, critical: false, zone: "torso", at: { ...b.position }, dir });
  }
  return fatal;
};

/** The death of a blow, dealt now: the rest of the health, so the death system takes it (a murder if it was one). */
export const kill = (ctx: SimContext, b: Entity, by: EntityId, driver: Entity | undefined, dir: Vec3): void => {
  if (!b.health || b.health.current <= 0) return;
  dealDamage(ctx, b, {
    amount: b.health.current,
    critical: true,
    by,
    cause: "struck",
    style: "keep",
    zone: "torso",
    at: { ...b.position },
    dir,
    // The blow reported it, if it was hers (`blow`).
    noteAssault: false,
    alert: false,
    // With nobody of hers at the wheel the last one to hit stays (G-1964).
    keepKiller: !driver,
  });
};

/**
 * Strikes `b` (ADR-0118): its throw planned, the car's momentum and body paying for it, the impact's
 * blow and the wall's, the event for the sound and the HUD, and the figure handed to its track.
 */
export const strikeBody = (ctx: SimContext, car: CarState, self: EntityId, b: Entity, c: Contact): void => {
  promote(ctx, b);
  const spec = bodySpec(car.model);
  const draw = streamOf(ctx, b, "impact");
  const roll = draw();
  const front = frontOf(car.model);
  const braking = car.controls.brake > BRAKING || car.controls.handbrake;
  const kind = strikeKind({ speed: c.speed, front, side: c.side, across: c.across, braking });
  const at = { ...b.position };
  const plan = planStrike({ kind, speed: c.speed, at, push: c.push, carVel: { x: car.vel.x, z: car.vel.z }, out: c.out, front, carMass: spec.mass, draw }, strikeWorld(ctx));
  // The momentum the pedestrian takes along the push is the car's (a plastic contact), and its body takes the blow's energy.
  const loss = (PEDESTRIAN.mass * plan.taken) / spec.mass;
  car.vel = { x: car.vel.x - c.push.x * loss, y: car.vel.y, z: car.vel.z - c.push.z * loss };
  const reduced = (PEDESTRIAN.mass * spec.mass) / (PEDESTRIAN.mass + spec.mass);
  // The blow's energy over the 400 kJ as before the crash parameters (ADR-0130 §8: the pedestrians as they were); a
  // blow that wrecks the car tells it as any hit that wrecks it does (G-1543).
  if (takeHit(car, 0.5 * reduced * c.speed * c.speed, DAMAGE_ENERGY)) ctx.bus.emit("VehicleWrecked", { vehicleId: self, at: { ...car.pos } });
  const driver = driverOf(ctx, self);
  const by = driver?.id ?? self;
  const dir = { x: c.push.x, y: 0, z: c.push.z };
  ctx.bus.emit("VehicleRanOver", { vehicleId: self, victim: b.id, speed: c.speed, kind, at });
  // The impact's risk (Tefft) and a wall's after the flight, independent; one harm of the two.
  const risk = plan.wall > 0 ? either(deathRisk(c.speed * 3.6), wallRisk(plan.wall)) : deathRisk(c.speed * 3.6);
  const fatal = blow(ctx, b, risk, roll, by, driver, dir);
  const down = Math.min(DOWN.most, DOWN.from + DOWN.per * Math.max(0, c.speed - RUN_OVER));
  const away = Math.hypot(plan.rest.at.x - at.x, plan.rest.at.z - at.z) > 0.1 ? { x: plan.rest.at.x - at.x, z: plan.rest.at.z - at.z } : c.push;
  // The old clip's figure (the renderer's fallback) faces a quarter turn left of the way it flies.
  const yaw = Math.atan2(away.x, away.z) - Math.PI / 2;
  const run = { plan, t: 0, fatal, dealt: false, up: fatal ? null : plan.rest.t + down, hits: [...plan.hits], by, speed: c.speed, ...(driver ? { driver: driver.id } : {}) };
  if (b.struck) ctx.world.removeComponent(b, "struck");
  ctx.world.addComponent(b, "struck", { phase: "thrown", t: 0, yaw, spot: { ...at }, run });
  b.velocity = { x: 0, y: 0, z: 0 };
};

/** The driver of a run when it is still the player (her kill), from the run's record. */
export const runDriver = (ctx: SimContext, driver: EntityId | undefined): Entity | undefined => {
  if (driver === undefined) return undefined;
  const p = ctx.world.with("player").first;
  return p?.id === driver ? p : undefined;
};

/** The draws of a later blow on `b` (a wheel's), from its own stream. */
export const laterDraw = (ctx: SimContext, b: Entity, what: string): number => streamOf(ctx, b, what)();
