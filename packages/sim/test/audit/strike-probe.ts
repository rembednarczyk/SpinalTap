import { type EntityId, bodySpec, mitigate } from "@seki/core";
import type { Entity, Simulation } from "../../src";
import type { SimContext, System } from "../../src/world/context";
import { deathRisk, harmShare } from "../../src/world/vehicle/strike-risk";

/*
 * ADR-0136 stage 0: what would a car driving into Seki do to her? A read-only observer in the simulation's own
 * step: it reads where she is after the movement and where every car is after the traffic, before anything of
 * hers is written back, and answers by the ADR's rules (§1.1, §1.3-1.10, §5.1, §6.1). The rules are written here
 * a second time on purpose: the game has none of them yet, and stage 15 checks the game's against these.
 * With `playerStrikes` on the hits are the game's own events (`VehicleBumped`, `VehicleRanOver`).
 */

/** ADR-0136 §1.5: no harm under it; from the second one a throw, by the car's own speed (§1.4) (m/s). */
export const HARM_FROM = 5;
export const THROW_FROM = 30 / 3.6;
/** §1.7: the overlap a contact through the bumper may have on top of one step's closing (m). */
const DEPTH_SLACK = 0.15;
/** §1.9: a car of the traffic strikes only after this long in the world without a jump (s). */
const BORN = 1.5;
/** §1.10: a police car hit by another car strikes nobody for this long (s). */
const SHOVED = 1;
/** §5.1: a dodge: at the contact at most this much of her width inside (m), and this fast away from the axis (m/s). */
const DODGE_IN = 0.5;
const DODGE_SPEED = 1;
/** The clothes a new game starts in, the armour of ADR-0136's table (§6). */
const START_ARMOR = 3;

export type Contact = "throw" | "stumble" | "touch" | "dodge" | "side" | "deep" | "young" | "shoved";

export interface Hit {
  readonly kind: Contact;
  readonly tick: number;
  readonly car: EntityId;
  readonly police: boolean;
  /** The impact's speed of §1.3 (seen, never over the car's own) and of §1.4 (with the car's own) (m/s). */
  readonly speed: number;
  readonly own: number;
  /** Health lost at 100 HP, the normal difficulty and the starting clothes (off), or as the game took it (on). */
  readonly hp: number;
  /** A car running from a shot (ADR-0050's fright). */
  readonly fleeing: boolean;
}

/** §6.1: the points of an impact at `speed` (m/s); a throw takes at least 19 of them (§1.4). */
export const pointsOf = (speed: number, thrown: boolean): number => {
  const kmh = speed * 3.6;
  const points = kmh < 30 ? 5 + ((kmh - 18) / 12) * 14 : 100 * harmShare(deathRisk(kmh));
  return Math.round(thrown ? Math.max(19, points) : Math.max(0, points));
};
export const hpOf = (speed: number, thrown: boolean): number => Math.min(80, Math.round(mitigate(pointsOf(speed, thrown), START_ARMOR)));

interface Flat {
  readonly x: number;
  readonly z: number;
}
/** A car that may strike her: its footprint now, the way it moved in the step, its own speed (m/s). */
interface Mover {
  readonly e: Entity;
  readonly half: { readonly w: number; readonly l: number };
  readonly moved: Flat;
  readonly own: number;
}

export interface StrikeProbe {
  /** Every contact read so far, the hits (`throw`, `stumble`) and the ones that are none. */
  readonly contacts: Hit[];
  hits(): Hit[];
  /** Seconds a car has driven in the world since it came or jumped. */
  age(id: EntityId): number;
  /** Seconds a police car on a call drove at `HARM_FROM` or more within 30 m of her, and its nearest pass (m). */
  readonly near: { seconds: number; least: number };
}

const flat = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);
const isHit = (h: Hit): boolean => h.kind === "throw" || h.kind === "stumble";

/** Is there anybody at the wheel (§1.1)? A wreck and a patrol car whose crew is out have nobody. */
const driven = (e: Entity): boolean => (e.vehicle ? e.vehicle.damage < 1 : e.police !== undefined && e.police.crew.length === 0 && e.police.acts.length === 0);

const halfOf = (e: Entity): { w: number; l: number } => {
  if (e.vehicle) return e.vehicle.half;
  const h = bodySpec(e.car!.model).half;
  return { w: h.x, l: h.z };
};
const ownSpeed = (e: Entity): number => (e.vehicle ? e.vehicle.v : Math.hypot(e.car!.vel.x, e.car!.vel.z));

/** Where she and a car touch: how deep, on which face, and the way the push goes; null when apart. */
const touch = (m: Pick<Mover, "e" | "half">, her: Entity, at: Flat, grown = 0) => {
  const [tx, tz] = [Math.sin(m.e.yaw), Math.cos(m.e.yaw)];
  const [dx, dz] = [at.x - m.e.position.x, at.z - m.e.position.z];
  const [fwd, lat] = [dx * tx + dz * tz, dx * tz - dz * tx];
  const r = her.body!.radius + grown;
  const [inFwd, inLat] = [m.half.l + r - Math.abs(fwd), m.half.w + r - Math.abs(lat)];
  if (inFwd <= 0 || inLat <= 0 || Math.abs(her.position.y - m.e.position.y) >= her.body!.height) return null;
  const s = Math.sign(fwd || 1);
  return { inFwd, inLat, lat, push: { x: tx * s, z: tz * s }, across: { x: tz * Math.sign(lat || 1), z: -tx * Math.sign(lat || 1) } };
};

/**
 * The contact of a step by the ADR's rules; null when they do not touch. `her` moves at `v` (m/s). A contact is the
 * bumper's (§1.6) where the shorter way out is along the car, or where she was before the bumper when the step began: at
 * 50 km/h a step brings the front 0.23 m into her, so a corner over 0.1 m of her read by the shorter way alone is a side.
 */
const judge = (m: Mover, her: Entity, at: Flat, v: Flat, dt: number, age: number, shoved: boolean): { kind: Contact; speed: number; own: number } | null => {
  const t = touch(m, her, at);
  if (!t) return null;
  const seen = { x: m.moved.x / dt, z: m.moved.z / dt };
  // Her way out along the car as the step began: hers and the car's moves of the step taken back.
  const began = t.inFwd - ((seen.x - v.x) * t.push.x + (seen.z - v.z) * t.push.z) * dt;
  if (t.inLat < t.inFwd && began > 1e-6) return { kind: "side", speed: 0, own: 0 };
  const pace = Math.hypot(seen.x, seen.z);
  const into = (k: number): number => {
    const car = (seen.x * t.push.x + seen.z * t.push.z) * k;
    return Math.max(0, Math.min(car, car - (v.x * t.push.x + v.z * t.push.z)));
  };
  // §1.3: the seen way, never over the car's own speed; §1.4: the same at its own speed.
  const speed = into(pace > m.own && pace > 0 ? m.own / pace : 1);
  const own = into(pace > 0 ? m.own / pace : 1);
  const closing = Math.max(0, (seen.x - v.x) * t.push.x + (seen.z - v.z) * t.push.z);
  if (t.inFwd > closing * dt + DEPTH_SLACK) return { kind: "deep", speed, own };
  if (t.inLat <= DODGE_IN && v.x * t.across.x + v.z * t.across.z >= DODGE_SPEED) return { kind: "dodge", speed, own };
  // §1.4: whether she is thrown reads the car's own speed; no harm at all where what is seen is under the first threshold.
  if (speed < HARM_FROM) return { kind: "touch", speed, own };
  if (age < BORN) return { kind: "young", speed, own };
  if (shoved) return { kind: "shoved", speed, own };
  return { kind: own >= THROW_FROM ? "throw" : "stumble", speed, own };
};

/** The game's own strikes, once `playerStrikes` is on: `VehicleBumped` is stage 2's, not in the types before it. */
const listen = (sim: Simulation, note: (kind: Contact, e: { vehicleId: EntityId; victim: EntityId; speed: number }) => void): void => {
  sim.bus.on("VehicleRanOver", (e) => note("throw", e));
  const bus = sim.bus as unknown as { on(type: string, f: (e: { vehicleId: EntityId; victim: EntityId; speed: number }) => void): void };
  bus.on("VehicleBumped", (e) => note("stumble", e));
};

/** Puts the observer into `sim`'s step; `on`: the game strikes her itself, so the hits are its events. */
export const watchStrikes = (sim: Simulation, on = false): StrikeProbe => {
  const systems = (sim as unknown as { systems: System[] }).systems;
  const contacts: Hit[] = [];
  const near = { seconds: 0, least: Infinity };
  const before = new Map<EntityId, Flat>();
  const ages = new Map<EntityId, number>();
  /** Touched and judged: not judged again until they part. */
  const done = new Set<EntityId>();
  const shovedAt = new Map<EntityId, number>();
  let start: Flat | null = null;
  let hers: Flat | null = null;
  let health = 0;
  const cars = (): Entity[] => [...sim.world.with("vehicle").entities, ...sim.world.with("car", "police").entities];
  const pushed = (id: EntityId): boolean => sim.tick - (shovedAt.get(id) ?? -Infinity) < SHOVED * 60;
  sim.bus.on("VehicleHit", (e) => {
    if (e.other !== null) for (const id of [e.vehicleId, e.other]) shovedAt.set(id, sim.tick);
  });
  if (on)
    listen(sim, (kind, e) => {
      const p = sim.player();
      const car = cars().find((c) => c.id === e.vehicleId);
      if (!p || e.victim !== p.id) return;
      contacts.push({ kind, tick: sim.tick, car: e.vehicleId, police: car?.police !== undefined, speed: e.speed, own: car ? ownSpeed(car) : e.speed, hp: Math.max(0, health - (p.health?.current ?? 0)), fleeing: car?.vehicle?.panic?.kind === "flee" });
    });
  const read = (ctx: SimContext, p: Entity, at: Flat, v: Flat, e: Entity): void => {
    const was = before.get(e.id);
    const own = ownSpeed(e);
    const moved = was ? { x: e.position.x - was.x, z: e.position.z - was.z } : { x: 0, z: 0 };
    // A car just come, or jumped back onto its timetable: farther than twice its own way in the step.
    const jumped = !was || (e.vehicle !== undefined && Math.hypot(moved.x, moved.z) > 2 * own * ctx.dt + 0.1);
    ages.set(e.id, jumped ? 0 : (ages.get(e.id) ?? 0) + ctx.dt);
    const half = halfOf(e);
    if (e.police && own >= HARM_FROM && flat(e.position, at) < 30) {
      near.seconds += ctx.dt;
      near.least = Math.min(near.least, flat(e.position, at));
    }
    if (on || !driven(e)) return;
    if (done.has(e.id)) {
      if (!touch({ e, half }, p, at, 0.3)) done.delete(e.id);
      return;
    }
    const c = judge({ e, half, moved, own }, p, at, v, ctx.dt, e.vehicle ? (ages.get(e.id) ?? 0) : Infinity, !e.vehicle && pushed(e.id));
    if (!c) return;
    contacts.push({ kind: c.kind, tick: ctx.tick, car: e.id, police: e.police !== undefined, speed: c.speed, own: c.own, hp: c.kind === "throw" || c.kind === "stumble" ? hpOf(c.speed, c.kind === "throw") : 0, fleeing: e.vehicle?.panic?.kind === "flee" });
    // Off to the side she may still come under its front in the next step; anything else is this contact's last word.
    if (c.kind !== "side" && c.kind !== "dodge") done.add(e.id);
  };
  const first: System = {
    name: "strike-probe:start",
    run: () => {
      const p = sim.player();
      start = p ? { x: p.position.x, z: p.position.z } : null;
      health = p?.health?.current ?? 0;
      before.clear();
      for (const e of cars()) before.set(e.id, { x: e.position.x, z: e.position.z });
    },
  };
  const moved: System = {
    name: "strike-probe:her",
    run: () => {
      const p = sim.player();
      hers = p ? { x: p.position.x, z: p.position.z } : null;
    },
  };
  const last: System = {
    name: "strike-probe:cars",
    run: (ctx) => {
      const p = sim.player();
      if (!p || !start || !hers || ctx.session.driving !== null) return;
      const v = { x: (hers.x - start.x) / ctx.dt, z: (hers.z - start.z) / ctx.dt };
      for (const e of cars()) read(ctx, p, hers, v, e);
    },
  };
  const place = (name: string): number => {
    const i = systems.findIndex((s) => s.name === name);
    if (i < 0) throw new Error(`strike probe: no system "${name}"`);
    return i;
  };
  systems.splice(place("traffic") + 1, 0, last);
  systems.splice(place("vehicle"), 0, moved);
  systems.unshift(first);
  return { contacts, hits: () => contacts.filter(isHit), age: (id) => ages.get(id) ?? 0, near };
};

/**
 * One strike is one: hers in the air, lying, getting up and in her grace are not counted again. Off, nothing throws
 * her, so the time the game would hold her for is taken out here (s): §9.6's throw and rise some 4 s and §3.1's 2 s.
 */
export const strikesOf = (hits: readonly Hit[]): Hit[] => {
  const out: Hit[] = [];
  let free = -Infinity;
  for (const h of hits) {
    if (h.tick < free) continue;
    out.push(h);
    free = h.tick + (h.kind === "throw" ? 6 : 2) * 60;
  }
  return out;
};
