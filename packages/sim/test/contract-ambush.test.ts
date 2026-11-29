import { describe, expect, it } from "vitest";
import { type Contract, type ContractVariation, type Vec3, contractAlarmFlag, contractItemKey, contractTag, takenFlag } from "@seki/core";
import { CONTRACT_ITEM_SPOTS, HANA_SPOT, SHELTER, SHELTER_HATCH, SITE_PLANS, Simulation, ground } from "../src";
import { ambushFlag } from "../src/world/contract-plan";
import { byKey, input, teleportPlayer } from "./helpers";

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
