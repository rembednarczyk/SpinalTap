import { describe, expect, it } from "vitest";
import { WEAPON_CATALOG, type Vec3 } from "@seki/core";
import { SIM_DT, type Simulation, gangerEntity, startSwing, type Entity } from "../src";
import { FIST_REACH } from "../src/world/bare-fists";
import { collect, input, run, streetSim, teleportPlayer } from "./helpers";
import { stallholder } from "./takedown-scenes";

/*
 * NPCs in a fist fight (ADR-0125 stage 4a): the Hebi thug fights with bare fists, and a gunner
 * whose magazine ran dry punches her within its fists' reach. Their blows and guards are hers
 * (one path in `melee-system`): the same reach, the same guard off a blow, no blow through a wall.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
const FISTS = WEAPON_CATALOG.fists.melee;
const NPC = 4000;
/** A brawler's rest after a blow (s), plus up to `REST_JITTER`: the numbers of ADR-0019, written out so a change to them shows. */
const REST = 0.45;
const REST_JITTER = 0.4;

type Hit = { sourceId: number; targetId: number; amount: number };
type Blocked = { attackerId: number; defenderId: number; parried: boolean };
type Swing = { entityId: number; strike: number; windup: number };

/** The street with nobody armed on it, her fists up, facing +Z, tough enough for a long fight. */
const fistsUp = (seed = 5): Simulation => {
  const sim = streetSim({ seed });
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

/** An NPC of `type` `dz` ahead of her, facing her (yaw π) or with its back to her (0). */
const npc = (sim: Simulation, type: "hebi_thug" | "hebi_ganger", dz: number, alerted = true, yaw = Math.PI): Entity => {
  const e = gangerEntity(NPC, { key: "brawl", position: ahead(sim, dz), yaw }, null, 10_000, sim.player()!.chunk ?? "", undefined, type);
  e.ai!.alerted = alerted;
  return sim.world.add(e);
};

/** A gunner `dz` ahead of her, alerted, its magazine empty. */
const dryGunner = (sim: Simulation, dz: number): Entity => {
  const g = npc(sim, "hebi_ganger", dz);
  g.combatant!.loaded = 0;
  return g;
};

const flat = (a: Entity, b: Entity): number => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);

describe("NPCs in a fist fight (ADR-0125 stage 4a)", () => {
  it("a Hebi thug closes in and punches her from within its fists' reach, as her own jab", () => {
    const sim = fistsUp();
    const thug = npc(sim, "hebi_thug", 4);
    expect(thug.combatant!.stats?.melee).toEqual(FISTS);
    const p = sim.player()!;
    const swings: { swing: Swing; distance: number }[] = [];
    sim.bus.on("MeleeSwing", (s) => {
      if (s.entityId === NPC) swings.push({ swing: s as Swing, distance: flat(thug, p) });
    });
    const hits = collect<Hit>(sim, "DamageDealt");
    run(sim, ticks(4));
    expect(swings.length).toBeGreaterThan(0);
    expect(swings[0]!.swing.windup).toBe(FISTS.npcWindup);
    // It starts its blow from 80% of the fists' reach (1.2 m), like a gunner gone dry.
    expect(swings[0]!.distance).toBeLessThanOrEqual(FIST_REACH + 0.1);
    expect(hits.filter((h) => h.sourceId === NPC && h.targetId === p.id).length).toBeGreaterThan(0);
  });

  it("her guard blocks its blow, and its guard blocks hers: the same guard, both ways", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    npc(sim, "hebi_thug", 3);
    const blocked = collect<Blocked>(sim, "AttackBlocked");
    // Her guard up well before its first blow: past the parry window, a plain block.
    run(sim, ticks(3), input({ aim: true }));
    expect(blocked.find((b) => b.attackerId === NPC)).toEqual(expect.objectContaining({ defenderId: p.id, parried: false }));

    const calm = fistsUp();
    const thug = npc(calm, "hebi_thug", 1.2, false);
    const mine = collect<Blocked>(calm, "AttackBlocked");
    calm.step(input({ fire: true }));
    // Her jab on its way: it guards, and drops no parry on her.
    expect(thug.melee!.guard).toBe(true);
    expect(thug.melee!.parry).toBe(0);
    run(calm, ticks(FISTS.combo[0]!.windup) + 2);
    expect(mine).toEqual([expect.objectContaining({ attackerId: calm.player()!.id, defenderId: NPC, parried: false, bare: true })]);
  });

  it("its guard does not face a jab from behind: the blow lands in full", () => {
    const sim = fistsUp();
    npc(sim, "hebi_thug", 1.2, false, 0);
    const blocked = collect<Blocked>(sim, "AttackBlocked");
    const hits = collect<Hit>(sim, "DamageDealt");
    sim.step(input({ fire: true }));
    run(sim, ticks(FISTS.combo[0]!.windup) + 2);
    expect(blocked).toEqual([]);
    expect(hits.filter((h) => h.targetId === NPC)).toHaveLength(1);
  });

  // Her fists reach 1.5 m past its body's edge (0.38 m): from 1.85 m her jab reaches it, from 1.95 m not.
  it.each([
    [1.85, true],
    [1.95, false],
  ])("it raises its guard against her jab from %s m: %s", (dz, guards) => {
    const sim = fistsUp();
    const thug = npc(sim, "hebi_thug", dz, false);
    sim.step(input({ fire: true }));
    expect(sim.player()!.melee!.phase).toBe("windup");
    expect(thug.melee!.guard).toBe(guards);
  });

  // FIST_REACH is 1.2 m: a dry gunner 1.1 m from her punches, one 1.3 m away does not.
  it("a gunner gone dry punches her within its fists' reach: the reload stops and starts again after the blow", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    const g = dryGunner(sim, 1.1);
    const swings = collect<Swing>(sim, "MeleeSwing");
    const hits = collect<Hit>(sim, "DamageDealt");
    const reloads = collect<{ entityId: number }>(sim, "ReloadStarted");
    sim.step();
    expect(swings).toEqual([expect.objectContaining({ entityId: NPC, windup: FISTS.npcWindup })]);
    expect(g.combatant!.reloading).toBe(0);
    run(sim, ticks(FISTS.npcWindup));
    expect(hits.filter((h) => h.sourceId === NPC && h.targetId === p.id)).toHaveLength(1);
    // No reload through the blow; once it is over the gun is loaded again.
    expect(reloads.filter((r) => r.entityId === NPC)).toEqual([]);
    run(sim, ticks(FISTS.combo[swings[0]!.strike]!.recovery) + 2);
    expect(reloads.filter((r) => r.entityId === NPC).length).toBeGreaterThan(0);
  });

  it("a gunner gone dry 1.3 m from her (past its fists' reach) reloads and does not punch", () => {
    const sim = fistsUp();
    const g = dryGunner(sim, 1.3);
    const swings = collect<Swing>(sim, "MeleeSwing");
    run(sim, ticks(0.5));
    expect(swings).toEqual([]);
    expect(g.combatant!.reloading).toBeGreaterThan(0);
  });

  // MELEE_REACH_Y is 1.2 m: her 1.1 m above its feet is on its level, 1.3 m above is not.
  it.each([
    [1.1, 1],
    [1.3, 0],
  ])("a gunner gone dry punches her %s m above its feet: %s swings", (dy, count) => {
    const sim = fistsUp();
    dryGunner(sim, 1.1);
    const p = sim.player()!;
    teleportPlayer(sim, { ...p.position, y: p.position.y + dy }, 0);
    const swings = collect<Swing>(sim, "MeleeSwing");
    sim.step();
    expect(swings.filter((s) => s.entityId === NPC)).toHaveLength(count);
  });

  it("a gunner gone dry rests between its punches as a brawler between swings (0.45 s and up to 0.4 s more)", () => {
    const sim = fistsUp();
    const g = dryGunner(sim, 1.1);
    const starts: { tick: number; strike: number }[] = [];
    let tick = 0;
    sim.bus.on("MeleeSwing", (s) => {
      if (s.entityId === NPC) starts.push({ tick, strike: s.strike });
    });
    // She stays 1.1 m in front of it, wherever it steps back to, and does not hit back; its gun stays empty.
    for (; tick < ticks(8) && starts.length < 6; tick++) {
      teleportPlayer(sim, { ...g.position, x: g.position.x + Math.sin(g.yaw) * 1.1, z: g.position.z + Math.cos(g.yaw) * 1.1 }, g.yaw + Math.PI);
      g.combatant!.loaded = 0;
      sim.step();
    }
    expect(starts.length).toBe(6);
    const rests = starts.slice(1).map((s, i) => (s.tick - starts[i]!.tick) * SIM_DT - FISTS.npcWindup - FISTS.combo[starts[i]!.strike]!.recovery);
    for (const r of rests) {
      expect(r).toBeGreaterThanOrEqual(REST - 2 * SIM_DT);
      expect(r).toBeLessThanOrEqual(REST + REST_JITTER + 2 * SIM_DT);
    }
    // The jitter spreads the rests: the shortest under half of it, the longest past half of it.
    expect(Math.min(...rests) - REST).toBeLessThan(REST_JITTER / 2);
    expect(Math.max(...rests) - REST).toBeGreaterThan(REST_JITTER / 2 + 2 * SIM_DT);
  });

  it("a blow she steps out of before it lands, or one with a wall between, hits nothing", () => {
    for (const block of [false, true]) {
      const sim = fistsUp();
      const p = sim.player()!;
      const thug = npc(sim, "hebi_thug", 1.1);
      const strikes = collect<{ entityId: number; hits: number }>(sim, "MeleeStrike");
      const hits = collect<Hit>(sim, "DamageDealt");
      startSwing(sim as never, thug.id, thug.melee!, FISTS, 0, FISTS.npcWindup);
      if (block) {
        const c = ahead(sim, 0.55);
        sim.world.add({
          id: 4900,
          position: { ...c, y: c.y + 2 },
          prevPosition: { ...c, y: c.y + 2 },
          yaw: 0,
          prevYaw: 0,
          pitch: 0,
          view: { kind: "block", size: { x: 4, y: 4, z: 0.1 }, material: "metal" },
          solid: { min: { x: c.x - 2, y: c.y, z: c.z - 0.05 }, max: { x: c.x + 2, y: c.y + 4, z: c.z + 0.05 } },
        });
      } else teleportPlayer(sim, ahead(sim, -1.5), 0);
      run(sim, ticks(FISTS.npcWindup) + 2);
      expect(strikes.filter((s) => s.entityId === NPC)).toEqual([expect.objectContaining({ hits: 0 })]);
      expect(hits.filter((h) => h.targetId === p.id)).toEqual([]);
    }
  });

  it("a civilian she punches does not hit back: it panics (cowers, then runs)", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    const c = stallholder(sim, 4100, ahead(sim, 1.1));
    c.yaw = c.prevYaw = Math.PI;
    const swings = collect<Swing>(sim, "MeleeSwing");
    sim.step(input({ fire: true }));
    run(sim, ticks(1));
    expect(c.health!.current).toBeLessThan(c.health!.max);
    expect(swings.filter((s) => s.entityId !== p.id)).toEqual([]);
    expect(["cowering", "fleeing"]).toContain(c.civilian!.crowd?.state);
  });
  it("a dead thug's fists are no item: nothing falls beside its body, a gunner's pistol does (verification of 4a)", () => {
    for (const [type, falls] of [["hebi_thug", false], ["hebi_ganger", true]] as const) {
      const sim = fistsUp();
      const e = npc(sim, type, 3);
      e.health = { ...e.health!, current: 0 };
      e.lastHitBy = sim.player()!.id;
      sim.step();
      expect(sim.domain.loot.containers.some((c) => c.key === "weapon:brawl"), type).toBe(falls);
      expect(sim.domain.loot.containers.some((c) => c.lines.some((l) => l.kind === "item" && l.item === "fists")), type).toBe(false);
    }
  });
});
