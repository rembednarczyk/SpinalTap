import type { CorpseCause, DomainEvents, EntityId, HitZone, InputFrame, StyleKind, Vec3 } from "@seki/core";
import type { Entity, Simulation } from "../src";
import { chestOf } from "../src/world/hitscan";
import { input } from "./helpers";

/*
 * What a hit leaves behind, in the order it happens (H3): the violence reported, the events, and
 * what is written on the one hit at the moment each event goes out. After the step it is too late
 * to look: the noise of the shot or the swing has alerted the target by then anyway.
 */

/** Who the marks of an earlier hit name: nobody in the world. */
const OTHER: EntityId = 9999;

/** A body's marks as an event finds them. */
export interface Marks {
  readonly left: number | "some";
  readonly killer: Who;
  readonly style: StyleKind | null;
  readonly cause: CorpseCause | undefined;
  readonly alerted: boolean;
  readonly searching: boolean;
  readonly wronged: boolean;
}

export type Who = "her" | "it" | "earlier" | "car" | "other" | "nobody";
/** A place by its name when it is exactly that: the target's chest or feet, the floor straight under it, the end of the last shot or of the last bullet sent back. */
type Place = "chest" | "feet" | "floor" | "shot" | "reflected" | "elsewhere";

export type Entry =
  | { readonly on: "crime"; readonly crime: string; readonly victim: Who; readonly body: Who; readonly at: Place }
  | {
      readonly on: "DamageDealt";
      readonly by: Who;
      readonly critical: boolean;
      readonly zone: HitZone;
      readonly at: Place;
      /** The way of the blow; "none" when the event has no such key at all. */
      readonly dir: "none" | "down" | "along";
      /** The health fell by exactly the event's amount (or to zero). */
      readonly exact: boolean;
      /** She was hit, and her clothes were worn by it by the time of the event. */
      readonly worn: boolean;
      readonly marks: Marks;
    }
  | { readonly on: "EntityKilled"; readonly by: Who; readonly marks: Marks }
  | { readonly on: "AttackBlocked" | "ProjectileReflected" | "Staggered" | "Landed" | "BodyHidden" | "TakedownDone" }
  | { readonly on: "step" };

export interface Recorder {
  readonly log: Entry[];
  readonly amounts: number[];
  /** Puts another hit's marks on the target: what the next hit sets, clears or leaves shows against them. */
  mark(over?: { lastHitBy?: EntityId }): void;
  /** Steps until `done`, at most `most` times. */
  go(done: () => boolean, most: number, frame?: InputFrame): void;
  /** Events of a kind so far. */
  count(on: Entry["on"]): number;
}

const same = (a: Vec3, b: Vec3 | null): boolean => !!b && a.x === b.x && a.y === b.y && a.z === b.z;

/** The wear of everything she has, all told. */
const wearOf = (sim: Simulation): number => sim.domain.inventory.items.reduce((s, i) => s + (100 - (i.condition ?? 100)), 0);

/** Records everything told of `target` from now on; `car` names a car. */
export const recordHits = (sim: Simulation, target: Entity, car?: EntityId): Recorder => {
  const log: Entry[] = [];
  const amounts: number[] = [];
  let health = target.health?.current ?? 0;
  let wear = wearOf(sim);
  let shot: Vec3 | null = null;
  let reflected: Vec3 | null = null;
  let stirred = false;
  const who = (id: EntityId | undefined): Who =>
    id === undefined ? "nobody" : id === sim.player()?.id ? "her" : id === target.id ? "it" : id === OTHER ? "earlier" : id === car ? "car" : "other";
  const under = (): Vec3 => ({ ...target.position, y: sim.streamer.ground.heightAt(target.position.x, target.position.z, target.position.y) });
  const place = (at: Vec3): Place => (same(at, shot) ? "shot" : same(at, reflected) ? "reflected" : same(at, chestOf(target)) ? "chest" : same(at, target.position) ? "feet" : same(at, under()) ? "floor" : "elsewhere");
  const marks = (): Marks => ({
    left: target.health!.current > 0 ? "some" : 0,
    killer: who(target.lastHitBy),
    style: target.lastHitStyle ?? null,
    cause: target.lastHitCause,
    alerted: target.ai?.alerted ?? false,
    searching: (target.ai?.search ?? 0) > 0,
    wronged: target.wronged ?? false,
  });
  const add = (e: Entry): void => {
    log.push(e);
    stirred = true;
  };
  const list = sim.session.street.offences;
  const push = list.push.bind(list);
  list.push = (...offences) => {
    for (const o of offences) if (o.victim === target.id) add({ on: "crime", crime: o.crime, victim: who(o.victim), body: who(o.body), at: place(o.at) });
    return push(...offences);
  };
  sim.bus.on("ShotFired", (e) => void (shot = e.to));
  sim.bus.on("ProjectileReflected", (e) => {
    reflected = e.to;
    if (e.hitEntity === target.id) add({ on: "ProjectileReflected" });
  });
  sim.bus.on("DamageDealt", (e: DomainEvents["DamageDealt"]) => {
    if (e.targetId !== target.id) return;
    const left = target.health!.current;
    amounts.push(e.amount);
    const dir = !("dir" in e) ? "none" : e.dir!.y === -1 ? "down" : "along";
    add({ on: "DamageDealt", by: who(e.sourceId), critical: e.critical, zone: e.zone, at: place(e.at), dir, exact: left === Math.max(0, health - e.amount), worn: !!target.player && wearOf(sim) > wear, marks: marks() });
    health = left;
    wear = wearOf(sim);
  });
  sim.bus.on("EntityKilled", (e) => void (e.entityId === target.id && add({ on: "EntityKilled", by: who(e.killerId), marks: marks() })));
  sim.bus.on("AttackBlocked", (e) => void (e.defenderId === target.id && add({ on: "AttackBlocked" })));
  sim.bus.on("Staggered", (e) => void (e.entityId === target.id && add({ on: "Staggered" })));
  sim.bus.on("Landed", (e) => void (e.entityId === target.id && add({ on: "Landed" })));
  sim.bus.on("BodyHidden", (e) => void (e.body === target.id && add({ on: "BodyHidden" })));
  sim.bus.on("TakedownDone", (e) => void (e.target === target.id && add({ on: "TakedownDone" })));
  return {
    log,
    amounts,
    mark: ({ lastHitBy = OTHER } = {}) => {
      target.lastHitBy = lastHitBy;
      target.lastHitStyle = "pistol";
      target.lastHitCause = "unknown";
    },
    go: (done, most, frame = input()) => {
      for (let i = 0; i < most && !done(); i++) {
        if (stirred) log.push({ on: "step" });
        stirred = false;
        health = target.health?.current ?? 0;
        wear = wearOf(sim);
        sim.step(frame);
      }
      if (!done()) throw new Error(`nothing of the kind in ${most} steps: ${JSON.stringify(log)}`);
    },
    count: (on) => log.filter((e) => e.on === on).length,
  };
};

/** The simulation's dice stopped on `value`: 0 is a shot down the middle of its cone and a critical hit, just under 1 no critical one. */
export const loadDice = (sim: Simulation, value: number): void => {
  // The class keeps its generator to itself; every draw of the step from `ctx.rng` comes from it.
  (sim as unknown as { rng: { next: () => number } }).rng.next = () => value;
};
