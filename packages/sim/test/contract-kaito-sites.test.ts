import { describe, expect, it } from "vitest";
import { type Contract, type ContractSiteId, type Vec3, SECONDS_PER_HOUR, contractTag } from "@seki/core";
import { CONTRACT_SITE_SPAWNS, FIXER_SPAWN, SITE_PLANS, Simulation, ground } from "../src";
import { CROUCH_EYE_HEIGHT, EYE_HEIGHT, NPC_EYE_HEIGHT, clearSight } from "../src/world/hitscan";
import { input, metKaito, run, teleportPlayer } from "./helpers";

/**
 * Kaito's jobs behind Neon Koi and at the wreck on Plac Litewski (ADR-0110 stage 3a, G-1014): every
 * character of the yard's crew over 25 m from him (rule 1), and at both sites a quiet way in
 * behind the crew's backs and a front 15-30 m off them with cover crouched (rule 4). The scan
 * (`contract-*` of `tools/glitch-scan`) measures every site; here the two sites' own ways are walked.
 */

/** Rule 1's reach from the giver (m) and rule 4's front (`contract-sites.ts`). */
const GIVER_REACH = 25;
const FRONT_NEAR = 15;
const FRONT_FAR = 30;
const CHEST = 1.25;

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** A plain job of the site (four of the crew, no variation) at noon, the player at `at`, Kaito met. */
const withJob = (siteId: ContractSiteId, at: Vec3): { sim: Simulation; c: Contract } => {
  const c: Contract = { id: "c7", kind: "eliminate", siteId, targets: 4, reward: 500, status: "active" };
  const snap = Simulation.create({ seed: 9 }).snapshot(null, "t", "");
  const player = { ...snap.entities.find((e) => e.key === "player")!, position: at };
  const entities = [...snap.entities.filter((e) => e.key !== "player"), player];
  const sim = metKaito(Simulation.fromSnapshot({ ...snap, entities, domain: { ...snap.domain, clock: { seconds: 12 * SECONDS_PER_HOUR }, contracts: { active: c, completed: 2 } } }));
  run(sim, 2);
  return { sim, c };
};

const crewOf = (sim: Simulation, c: Contract) => [...sim.world].filter((e) => e.tag === contractTag(c.id) && e.ai);

/** Creeps crouched to (x, z), turning to it every step, for at most `n` steps; true once there. */
const creep = (sim: Simulation, to: { x: number; z: number }, n = 1200): boolean => {
  for (let i = 0; i < n; i++) {
    const p = sim.player()!;
    if (flat(to, p.position) < 0.3) return true;
    const want = Math.atan2(to.x - p.position.x, to.z - p.position.z);
    sim.step(input({ crouch: true, moveZ: 1, lookYaw: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }));
  }
  return false;
};

const unalerted = (sim: Simulation, c: Contract) => {
  const crew = crewOf(sim, c);
  expect(crew).toHaveLength(4);
  for (const g of crew) expect({ alerted: g.ai!.alerted, suspicion: g.ai!.suspicion ?? 0 }).toEqual({ alerted: false, suspicion: 0 });
};

/** She crouches at `cover` (feet as the simulation settles them): rule 4's front, the crew in sight standing, nobody's eyes on her crouched. */
const frontAt = (siteId: ContractSiteId, cover: Vec3): void => {
  const { sim, c } = withJob(siteId, cover);
  run(sim, 30, input({ crouch: true }));
  const feet = sim.player()!.position;
  expect(flat(feet, cover)).toBeLessThan(0.3);
  const crew = crewOf(sim, c);
  expect(crew).toHaveLength(4);
  const centre = { x: crew.reduce((s, g) => s + g.position.x, 0) / 4, z: crew.reduce((s, g) => s + g.position.z, 0) / 4 };
  const d = flat(feet, centre);
  expect(d).toBeGreaterThanOrEqual(FRONT_NEAR);
  expect(d).toBeLessThanOrEqual(FRONT_FAR);
  const at = (p: Vec3, up: number): Vec3 => ({ x: p.x, y: p.y + up, z: p.z });
  expect(crew.some((g) => clearSight(sim.world, at(feet, EYE_HEIGHT), at(g.position, CHEST)))).toBe(true);
  for (const g of crew) expect(clearSight(sim.world, at(g.position, NPC_EYE_HEIGHT), at(feet, CROUCH_EYE_HEIGHT)), `${g.key}`).toBe(false);
};

describe("Kaito's jobs behind Neon Koi and at the wreck (ADR-0110 stage 3a)", () => {
  it("keeps every character of the yard's job over 25 m from Kaito at the counter, none of them under a storey off him", () => {
    const plan = SITE_PLANS.koi_back!;
    const all = [...CONTRACT_SITE_SPAWNS.koi_back, ...plan.guards!, plan.twin!, plan.lookout!, ...plan.ambush!];
    const kaito = FIXER_SPAWN.position;
    // Before, six of them stood 19.4-24.6 m off him: the crew's two by the bar's bin, the lookout and the ambush by its wall (G-1014).
    for (const p of all) expect(flat(p, kaito), `${p.x},${p.z}`).toBeGreaterThan(GIVER_REACH);
    for (const p of all) expect(Math.abs(p.y - kaito.y)).toBeLessThan(3);
  });

  it("has a front behind the yard's scooter: the crew 16 m off in sight standing, her head under its seat crouched", () => {
    frontAt("koi_back", ground(300.9, -113.5));
  });

  it("has a front behind the wreck: the crew on the square's edge 16 m off over its floor, her head under it crouched", () => {
    frontAt("south_gate", ground(154.2, -52.6));
  });

  it("lets her creep from the deptak's gap past the second bin to behind the yard's crew unseen", () => {
    const { sim, c } = withJob("koi_back", ground(286, -100));
    expect(creep(sim, { x: 288.5, z: -110 })).toBe(true);
    // North of the bottle bank, then down the yard's middle west of the scooter.
    expect(creep(sim, { x: 295, z: -112 })).toBe(true);
    expect(creep(sim, { x: 298, z: -121 })).toBe(true);
    expect(creep(sim, { x: 301.5, z: -123.5 })).toBe(true);
    run(sim, 180, input({ crouch: true }));
    unalerted(sim, c);
  });

  it("lets her creep along the deptak past the wreck to behind the square's crew unseen", () => {
    const { sim, c } = withJob("south_gate", ground(172, -56));
    expect(creep(sim, { x: 155, z: -53.8 })).toBe(true);
    expect(creep(sim, { x: 143.5, z: -51 })).toBe(true);
    run(sim, 180, input({ crouch: true }));
    unalerted(sim, c);
  });
});
