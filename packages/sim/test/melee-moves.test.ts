import { describe, expect, it } from "vitest";
import { type CharacterState, WEAPON_CATALOG, enemyScale, type Vec3 } from "@seki/core";
import { SIM_DT, Simulation, gangerEntity, idleMelee, playerStatsOf, type Entity } from "../src";
import { NPC_FISTS, meleeWeaponOf } from "../src/world/bare-fists";
import { kicks } from "../src/systems/melee-system";
import { collect, input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * ADR-0125 4b1: the heavy blow of a held attack button and the kick (a blow on the sprint or in
 * the air) of the fists, harder and slower than a jab; an NPC fist fighter kicks a raised guard
 * through the same `land`; G-1844: the fists of a dry gunner hit as hard as its level.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
const FISTS = WEAPON_CATALOG.fists.melee;
/** The numbers of ADR-0125 4b1, written out so a change to them shows. */
const HEAVY = { damage: 2.4, windup: 0.45, recovery: 0.7 };
const KICK = { damage: 2, windup: 0.3, recovery: 0.65, range: 1.9 };

type Body = Partial<Pick<CharacterState, "cyberware" | "memories">>;
/** The legs and both memories of running: the fastest run there is, 1.2 m/s over the base (ladder-edge's FAST). */
const FAST: Body = { cyberware: { optics: "hitomi_optics_mk1", skeleton: "kitsune_tendons" }, memories: ["street_runner", "crash_night"] };

type Swing = { entityId: number; strike: number; windup: number; recovery: number };
type Hit = { sourceId: number; targetId: number; amount: number; critical: boolean };

/** The street with nobody armed on it, her fists up, facing +Z, tough enough for a long fight. */
const fistsUp = (seed = 5, body?: Body): Simulation => {
  const base = streetSim({ seed });
  const snap = base.snapshot(null, "t", "");
  const sim = body ? Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, character: { ...snap.domain.character, ...body } } }) : base;
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  sim.step(input({ weaponSlot: 3 }));
  run(sim, ticks(0.8));
  const p = sim.player()!;
  teleportPlayer(sim, p.position, 0);
  p.health = { current: 10_000, max: 10_000 };
  return sim;
};

const ahead = (sim: Simulation, dz: number): Vec3 => {
  const p = sim.player()!.position;
  return { x: p.x, y: p.y, z: p.z + dz };
};

/** A bag that only takes blows, `dz` ahead of her. */
const bag = (sim: Simulation, dz: number): Entity => {
  const at = ahead(sim, dz);
  return sim.world.add({ id: 5001, position: at, prevPosition: { ...at }, yaw: Math.PI, prevYaw: Math.PI, pitch: 0, body: { radius: 0.38, height: 1.8 }, health: { current: 10_000, max: 10_000 }, melee: idleMelee() });
};

/** Her blow's damage on an open body without a crit: the weapon's times `mult`, plus her bonus. */
const blow = (sim: Simulation, mult: number): number => Math.round(WEAPON_CATALOG.fists.damage * mult + playerStatsOf(sim.domain).damageBonus);
const amounts = (hits: Hit[]) => hits.map((h) => (h.critical ? "crit" : h.amount));

describe("the heavy blow of a held button (ADR-0125 4b1)", () => {
  it("held through a jab brings the heavy blow: harder than the jab, slower to recover than the cross", () => {
    const sim = fistsUp();
    bag(sim, 1.1);
    const swings = collect<Swing>(sim, "MeleeSwing");
    const hits = collect<Hit>(sim, "DamageDealt");
    run(sim, ticks(0.4), input({ fire: true }));
    expect(sim.player()!.melee!.move).toBe("heavy");
    run(sim, ticks(0.6), input());
    expect(swings.map((s) => [s.strike, s.windup, s.recovery])).toEqual([
      [0, FISTS.combo[0].windup, FISTS.combo[0].recovery],
      [2, HEAVY.windup, HEAVY.recovery],
    ]);
    expect(HEAVY.recovery).toBeGreaterThan(FISTS.combo[2].recovery);
    expect(amounts(hits)).toEqual([blow(sim, 1), blow(sim, HEAVY.damage)]);
  });

  it("a hold behind the guard: 0.3 s from the press brings it as the guard drops, a hold just shorter nothing", () => {
    const charged = (seconds: number): (string | undefined)[] => {
      const sim = fistsUp();
      const swings = collect<Swing>(sim, "MeleeSwing");
      run(sim, ticks(seconds) - 1, input({ fire: true, aim: true }));
      sim.step(input({ fire: true }));
      const move = sim.player()!.melee!.move;
      run(sim, ticks(0.3));
      return swings.map(() => move);
    };
    expect(charged(0.27)).toEqual([]);
    expect(charged(0.33)).toEqual(["heavy"]);
  });
});

describe("the kick (ADR-0125 4b1)", () => {
  it("a blow on the sprint or in the air is a kick, at any pace without the sprint a jab; never with a baton", () => {
    const at = (speed: number, sprinting: boolean, fall?: number): Entity =>
      ({ id: 1, position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: speed }, posture: { sprinting }, ...(fall !== undefined ? { fall } : {}) }) as unknown as Entity;
    expect(kicks(at(9, false), FISTS)).toBe(false);
    expect(kicks(at(1, true), FISTS)).toBe(true);
    expect(kicks(at(0, false, 0), FISTS)).toBe(true);
    expect(kicks(at(9, true), WEAPON_CATALOG.baton.melee)).toBe(false);
  });

  it("on the sprint her blow is a kick, at the run a jab, the fastest run too", () => {
    const moveOf = (sprint: boolean, body?: Body): string | undefined => {
      const sim = fistsUp(5, body);
      run(sim, ticks(1), input({ moveZ: 1, sprint }));
      const v = sim.player()!.velocity!;
      if (body && !sprint) expect(Math.hypot(v.x, v.z)).toBeGreaterThan(4.6);
      sim.step(input({ moveZ: 1, sprint, fire: true }));
      return sim.player()!.melee!.move;
    };
    expect(moveOf(true)).toBe("kick");
    expect(moveOf(false)).toBeUndefined();
    expect(moveOf(false, FAST)).toBeUndefined();
    expect(moveOf(true, FAST)).toBe("kick");
  });

  it("a blow right after a shove at the run is a jab: the shove is no sprint", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    run(sim, ticks(1), input({ moveZ: 1 }));
    p.melee!.knock = { x: 0, z: 2.6, time: 0.15 };
    sim.step(input({ moveZ: 1 }));
    expect(Math.hypot(p.velocity!.x, p.velocity!.z)).toBeGreaterThan(5);
    p.melee!.knock = { x: 0, z: 2.6, time: 0.15 };
    sim.step(input({ moveZ: 1, fire: true }));
    expect(p.melee!.phase).toBe("windup");
    expect(p.melee!.move).toBeUndefined();
  });

  it(`from a jump it reaches ${KICK.range} m and hits harder than a jab, a body just past it untouched`, () => {
    const kickAt = (dz: number) => {
      const sim = fistsUp();
      const b = bag(sim, dz);
      const swings = collect<Swing>(sim, "MeleeSwing");
      const hits = collect<Hit>(sim, "DamageDealt");
      sim.step(input({ jump: true }));
      run(sim, ticks(0.1));
      sim.step(input({ fire: true }));
      run(sim, ticks(0.5));
      return { sim, recovery: swings[0] && [swings[0].windup, swings[0].recovery], hits: amounts(hits.filter((h) => h.targetId === b.id)) };
    };
    const radius = 0.38;
    const near = kickAt(KICK.range + radius - 0.1);
    expect(near.recovery).toEqual([KICK.windup, KICK.recovery]);
    // From above it may land on the head: at least the kick's damage on the body.
    expect(near.hits).toHaveLength(1);
    expect(near.hits[0]).toBeGreaterThanOrEqual(blow(near.sim, KICK.damage));
    expect(KICK.range).toBeGreaterThan(WEAPON_CATALOG.fists.range + 0.3);
    expect(kickAt(KICK.range + radius + 0.1).hits).toEqual([]);
  });
});

describe("an NPC fist fighter kicks a raised guard (ADR-0125 4b1)", () => {
  /** The swings of a Hebi thug 1.1 m ahead of her in 3 s, her guard up or down, and its blows' damage. */
  const fight = (guard: boolean) => {
    const sim = fistsUp();
    const p = sim.player()!;
    const e = gangerEntity(4000, { key: "brawl", position: ahead(sim, 1.1), yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, "hebi_thug");
    e.ai!.alerted = true;
    sim.world.add(e);
    const swings = collect<Swing>(sim, "MeleeSwing");
    const hits = collect<Hit>(sim, "DamageDealt");
    run(sim, ticks(3), input({ aim: guard }));
    return { swings: swings.filter((s) => s.entityId === e.id), hits: hits.filter((h) => h.sourceId === e.id && h.targetId === p.id) };
  };

  it("kicks her guard, with the blow's own numbers, through the same blow as hers; punches her open", () => {
    const guarded = fight(true);
    expect(guarded.swings.length).toBeGreaterThan(0);
    expect(guarded.swings.every((s) => s.strike === 2 && s.recovery === KICK.recovery)).toBe(true);
    // A kick on her guard: the kick's damage times the fists' guard.
    const open = fight(false);
    // A kick on her guard: the kick's damage times the fists' guard; her clothes take the same off it as off the open jab.
    const kick = NPC_FISTS.damage * KICK.damage * FISTS.block.melee;
    expect(guarded.hits[0]!.amount).toBe(Math.round(open.hits[0]!.amount + kick - NPC_FISTS.damage));
    expect(open.swings.length).toBeGreaterThan(0);
    expect(open.swings.every((s) => s.strike < 2 && s.recovery === FISTS.combo[0].recovery)).toBe(true);
  });
});

describe("G-1844: a dry gunner's fists hit as hard as its level", () => {
  it("an elite gunner's fists take its level's damage, a regular one's the base", () => {
    const sim = fistsUp();
    const g = gangerEntity(4000, { key: "elite", position: ahead(sim, 3), yaw: Math.PI }, null, 100, sim.player()!.chunk ?? "", undefined, "hebi_ganger");
    g.combatant!.loaded = 0;
    expect(meleeWeaponOf(g)).toBe(NPC_FISTS);
    g.enemy = { ...g.enemy!, level: 20 };
    expect(meleeWeaponOf(g)!.damage).toBeCloseTo(NPC_FISTS.damage * enemyScale(20));
    expect(meleeWeaponOf(g)!.damage).toBeGreaterThan(NPC_FISTS.damage);
    expect(meleeWeaponOf(g)!.melee).toBe(NPC_FISTS.melee);
  });
});
