import { describe, expect, it } from "vitest";
import { type Contract, type ContractVariation, type DomainEvents, type Vec3, contractAlarmFlag, contractItemKey, contractTag, findItem, takenFlag, updateItem } from "@seki/core";
import { CONTRACT_ITEM_SPOTS, HANA_SPOT, SHELTER, SHELTER_HATCH, SITE_PLANS, Simulation, ground } from "../src";
import { ambushFlag } from "../src/world/contract-plan";
import { chestOf, clearSight } from "../src/world/hitscan";
import { byKey, collect, input, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";

/**
 * The ambush of a retrieval (ADR-0110 §3, G-1014): once the crate is taken the crew waits by the
 * way back, not yet alerted, so she goes round it crouched or walks into it. Patterns: an
 * immersive sim's fight of many approaches (Deus Ex, Dishonored), telegraphing (the brief says
 * someone waits), and the AI Director's spawn out of sight (Left 4 Dead).
 */

const HATCH_Z = (SHELTER_HATCH.minZ + SHELTER_HATCH.maxZ) / 2;
const CRATE = CONTRACT_ITEM_SPOTS.hebi_stash!;

/** Hana's retrieval with `variation`, accepted at her cart and loaded again with it (the streamer lays out its plan). */
const retrieval = (variation: ContractVariation): { sim: Simulation; c: Contract } => {
  const first = Simulation.create({ seed: 4 });
  teleportPlayer(first, ground(HANA_SPOT.x - 1.5, HANA_SPOT.z), Math.PI / 2);
  first.step();
  first.enqueue({ type: "accept-contract", kind: "retrieve" });
  first.step();
  const snap = first.snapshot(null, "t", "");
  const c: Contract = { ...snap.domain.contracts.active!, variation };
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, contracts: { ...snap.domain.contracts, active: c } } });
  sim.step();
  return { sim, c };
};

/**
 * The stash's own guards see nothing (their optics rebooted, every step: the guard of the rotation
 * gap comes back in its time). They see her at the crate (`contract-no-quiet-way`, the stash's part
 * of ADR-0110's stage 2) and their shots would call the ambush: here only the ambush is measured.
 */
const blindStash = (sim: Simulation): void => {
  const tag = contractTag(sim.domain.contracts.active?.id ?? "");
  for (const e of sim.world) if (e.tag === tag) e.hackFx = { pinged: 0, blind: 60, crippled: 0 };
};

/** Creeps (crouched unless `stand`) to (x, z), turning to it every step, for at most `n` steps. */
const creep = (sim: Simulation, to: { x: number; z: number }, n = 900, stand = false): void => {
  for (let i = 0; i < n; i++) {
    const p = sim.player()!;
    if (Math.hypot(to.x - p.position.x, to.z - p.position.z) < 0.3) return;
    const want = Math.atan2(to.x - p.position.x, to.z - p.position.z);
    blindStash(sim);
    sim.step(input({ crouch: !stand, moveZ: 1, lookYaw: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }));
  }
};

/** Down the hatch from T2 (`alchemia-stash.test.ts`), the crate taken without the alarm. */
const takeIt = (sim: Simulation, c: Contract): void => {
  teleportPlayer(sim, ground(SHELTER_HATCH.maxX + 1.5, HATCH_Z), -Math.PI / 2);
  for (let i = 0; i < 30; i++) sim.step(input({ crouch: true }));
  creep(sim, { x: SHELTER.maxX - 0.8, z: HATCH_Z });
  creep(sim, { x: 428, z: 96.1 });
  creep(sim, { x: CRATE.x + 0.9, z: CRATE.z });
  sim.step(input({ crouch: true, interact: true }));
  expect(sim.domain.flags).toContain(takenFlag(contractItemKey(c.id)));
  expect(sim.domain.flags).not.toContain(contractAlarmFlag(c.id));
  sim.step(input({ crouch: true }));
  expect(sim.domain.flags).toContain(ambushFlag(c.id));
};

const crewOf = (sim: Simulation, c: Contract, n: number) => Array.from({ length: n }, (_, i) => byKey(sim, `${c.id}-a${i}`));
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Back up the hatch and round its shaft's north side, west to the stairs up to T1 and to Hana: out of the ambush's cones. */
const QUIET_WAY_BACK = [
  { x: 428, z: 96.1 },
  { x: SHELTER.maxX - 0.8, z: HATCH_Z },
  { x: SHELTER_HATCH.maxX + 0.6, z: HATCH_Z },
  { x: SHELTER_HATCH.maxX + 0.2, z: SHELTER_HATCH.minZ - 0.6 },
  { x: 436, z: 93.4 },
  { x: 431, z: 93 },
  { x: 431, z: 77 },
  { x: HANA_SPOT.x + 1, z: HANA_SPOT.z + 1.8 },
];

describe("the ambush of Hana's retrieval (ADR-0110 §3)", () => {
  it.each([
    ["ambush", { modifiers: ["ambush"], security: "standard" }, 2],
    ["setup", { modifiers: [], security: "standard", twist: "setup" }, 3],
  ] as const)("%s: waits unalerted by the way back, and she goes round it crouched to Hana", (_name, variation, size) => {
    const { sim, c } = retrieval(variation);
    takeIt(sim, c);
    const crew = crewOf(sim, c, size);
    for (const e of crew) {
      expect(e).toBeDefined();
      expect(e!.ai!.alerted).toBe(false);
    }
    for (const p of QUIET_WAY_BACK) creep(sim, p, 1500);
    expect(flat(sim.player()!.position, HANA_SPOT)).toBeLessThan(3);
    for (const e of crew) expect(e!.ai!.alerted, e!.key).toBe(false);
    expect(sim.domain.contracts.active?.status).toBe("cleared");
  });

  it("is broken loud: walking up to it upright from the hatch, it sees her itself and fights", () => {
    const { sim, c } = retrieval({ modifiers: ["ambush"], security: "standard" });
    takeIt(sim, c);
    for (const p of QUIET_WAY_BACK.slice(0, 5)) creep(sim, p, 1500);
    const [a0] = crewOf(sim, c, 1);
    let sawHer = false;
    for (let i = 0; i < 600 && !a0!.ai!.alerted; i++) {
      creep(sim, a0!.position, 1, true);
      sawHer ||= (a0!.ai!.suspicion ?? 0) > 0;
    }
    expect(a0!.ai!.alerted).toBe(true);
    expect(sawHer).toBe(true);
  });

  it("stands far from Hana: past 25 m across the plan or a storey off her", () => {
    for (const p of SITE_PLANS.hebi_stash!.ambush!) expect(flat(p, HANA_SPOT) > 25 || Math.abs(p.y - HANA_SPOT.y) >= 3, `${p.x},${p.z}`).toBe(true);
  });
});

/**
 * A shot's noise and the floors (G-1024): it carries on the shooter's level through the walls, as
 * before, and to another storey only along an open line. Pattern: sound propagation of an immersive
 * sim (Thief, Dishonored), here its simplest form: the radius on the level, a line of sight off it.
 */
describe("the ambush and a shot near it, by the storey (G-1024)", () => {
  /** The setup's crate taken: its crew of three out, the two of P-2's cutting (along the shelter's west wall, 3 m over its floor). */
  const scene = () => {
    const { sim, c } = retrieval({ modifiers: [], security: "standard", twist: "setup" });
    takeIt(sim, c);
    const crew = crewOf(sim, c, 3);
    const inCutting = crew.filter((e) => e!.position.x < SHELTER.minX);
    expect(inCutting.length).toBe(2);
    const guards = [...sim.world].filter((e) => e.tag === contractTag(c.id) && e.ai && !crew.includes(e));
    expect(guards.length).toBeGreaterThan(0);
    return { sim, inCutting, guards };
  };

  /** One round in the pistol in hand (a new game's is empty), fired at the floor, from `at` if given. */
  const shoot = (sim: Simulation, at?: Vec3): void => {
    if (at) teleportPlayer(sim, at);
    const uid = sim.player()!.combatant!.uid!;
    patchDomain(sim, (d) => ({ ...d, inventory: updateItem(d.inventory, uid, (i) => ({ ...i, loaded: 1 })) }));
    sim.player()!.pitch = -0.6;
    sim.step(input({ crouch: true, fire: true }));
    expect(findItem(sim.domain.inventory, uid)?.loaded).toBe(0);
  };

  it("a shot at the crate wakes the stash's guards in the room, not the cutting's crew a storey over it within the radius", () => {
    const { sim, inCutting, guards } = scene();
    for (const e of inCutting) expect(flat(e!.position, sim.player()!.position)).toBeLessThan(22);
    shoot(sim);
    for (const g of guards) expect(g.ai!.alerted, g.key).toBe(true);
    for (const e of inCutting) expect(e!.ai!.alerted, e!.key).toBe(false);
  });

  it("on the shooter's level it still carries through a wall: from the room to the passage to the gate", () => {
    const { sim, inCutting } = scene();
    const [moved, stays] = inCutting;
    moved!.position = { x: 421.7, y: SHELTER.floor, z: 80.5 };
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    shoot(sim, { x: 430, y: SHELTER.floor, z: 90 });
    expect(clearSight(sim.world, shots[0]!.from, chestOf(moved!))).toBe(false);
    expect(moved!.ai!.alerted).toBe(true);
    expect(stays!.ai!.alerted).toBe(false);
  });

  it("a shot in a jump by the shelter's hatch does not wake the cutting's crew over it (G-1024's fourth review)", () => {
    const { sim, inCutting } = scene();
    // Under the hatch's flight the terrain of the chunk lies a metre under the shelter's floor.
    teleportPlayer(sim, { x: 435.5, y: SHELTER.floor, z: 95.9 });
    sim.step();
    const uid = sim.player()!.combatant!.uid!;
    patchDomain(sim, (d) => ({ ...d, inventory: updateItem(d.inventory, uid, (i) => ({ ...i, loaded: 1 })) }));
    sim.step(input({ jump: true }));
    for (let i = 0; i < 40 && sim.player()!.position.y - SHELTER.floor < 0.15; i++) sim.step();
    expect(sim.player()!.fall).toBeDefined();
    sim.player()!.pitch = -0.6;
    sim.step(input({ fire: true }));
    expect(findItem(sim.domain.inventory, uid)?.loaded).toBe(0);
    for (const e of inCutting) expect(e!.ai!.alerted, e!.key).toBe(false);
  });

  // Alchemia's floors stand over a terrain that steps by 3-6 m under them (G-1024's second review):
  // the height over the terrain does not tell their storeys, the feet's height does.
  it("in Alchemia it does not carry up a storey through the slab: from P1's gallery to L2 of the front, no open line", () => {
    const { sim, inCutting } = scene();
    const [ganger, other] = inCutting;
    ganger!.position = { x: 396.7, y: 2.3, z: 20.2 };
    other!.position = { x: 380, y: 2.3, z: 60 };
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    shoot(sim, { x: 400.7, y: -2.2, z: 33.5 });
    expect(clearSight(sim.world, shots[0]!.from, chestOf(ganger!))).toBe(false);
    expect(ganger!.ai!.alerted).toBe(false);
  });

  it("in Alchemia it carries on one floor through a wall, over the ramp's open cut below: L2 of the front", () => {
    const { sim, inCutting } = scene();
    const [ganger, other] = inCutting;
    ganger!.position = { x: 413.5, y: 2.3, z: 7 };
    other!.position = { x: 380, y: 2.3, z: 60 };
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    shoot(sim, { x: 396, y: 2.3, z: 20 });
    expect(clearSight(sim.world, shots[0]!.from, chestOf(ganger!))).toBe(false);
    expect(ganger!.ai!.alerted).toBe(true);
  });

  it("on the ground it carries as before however far down: from T1's edge into the open cutting 2.4 m under it, through its wall", () => {
    const { sim, inCutting } = scene();
    const over = ground(421.5, 78);
    for (const e of inCutting) expect(over.y - e!.position.y).toBeGreaterThan(2);
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    shoot(sim, over);
    const [seen, walled] = inCutting.map((e) => ({ e: e!, open: clearSight(sim.world, shots[0]!.from, chestOf(e!)) }));
    expect([seen!.open, walled!.open]).toEqual([true, false]);
    for (const { e } of [seen!, walled!]) expect(flat(e.position, over)).toBeLessThan(22);
    expect(seen!.e.ai!.alerted).toBe(true);
    expect(walled!.e.ai!.alerted).toBe(true);
  });
});

/**
 * A shot on a sloping street (G-1024's review): the gang of Ruska's market stands 17.6-19.5 m down
 * the street, 1.8-1.9 m lower, a stall's block between. All on the ground, it is one level: they hear
 * it as before, not only along an open line.
 */
describe("a shot down a sloping street (G-1024)", () => {
  it("wakes the gang of Ruska's market 1.9 m down the street, a block between", () => {
    const sim = Simulation.create({ seed: 1 });
    const at = ground(829.9, 539.8);
    teleportPlayer(sim, at);
    sim.step();
    const gang = [...sim.world].filter((e) => e.key?.startsWith("hebi-ruska-market") && e.ai);
    expect(gang.length).toBe(3);
    for (const g of gang) expect(at.y - g.position.y).toBeGreaterThan(1.5);
    const uid = sim.player()!.combatant!.uid!;
    patchDomain(sim, (d) => ({ ...d, inventory: updateItem(d.inventory, uid, (i) => ({ ...i, loaded: 1 })) }));
    sim.player()!.pitch = -0.6;
    sim.step(input({ crouch: true, fire: true }));
    expect(findItem(sim.domain.inventory, uid)?.loaded).toBe(0);
    for (const g of gang) expect(g.ai!.alerted, g.key).toBe(true);
  });

  it("wakes them as well when she shoots in a jump, her feet up off the street (G-1024's third review)", () => {
    const sim = Simulation.create({ seed: 1 });
    const at = ground(829.9, 539.8);
    teleportPlayer(sim, at);
    sim.step();
    const gang = [...sim.world].filter((e) => e.key?.startsWith("hebi-ruska-market") && e.ai);
    expect(gang.length).toBe(3);
    const uid = sim.player()!.combatant!.uid!;
    patchDomain(sim, (d) => ({ ...d, inventory: updateItem(d.inventory, uid, (i) => ({ ...i, loaded: 1 })) }));
    sim.step(input({ jump: true }));
    for (let i = 0; i < 40 && sim.player()!.position.y - at.y < 0.6; i++) sim.step();
    expect(sim.player()!.position.y - at.y).toBeGreaterThan(0.6);
    sim.player()!.pitch = -0.6;
    sim.step(input({ fire: true }));
    expect(findItem(sim.domain.inventory, uid)?.loaded).toBe(0);
    for (const g of gang) expect(g.ai!.alerted, g.key).toBe(true);
  });
});
