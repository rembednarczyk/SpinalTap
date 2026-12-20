import { describe, expect, it } from "vitest";
import { type Contract, SECURITY_GUARDS, applyVariation, contractAlarmFlag, contractItemKey, contractTag, takenFlag } from "@seki/core";
import { CONTRACT_ITEM_SPOTS, HANA_SPOT, SHELTER, SHELTER_HATCH, SIM_HZ, Simulation, ground } from "../src";
import { input, metKaito, teleportPlayer } from "./helpers";

/**
 * Hebi's stash in a lockdown (ADR-0110 §4, G-1848): the guards sweep their cones once every 8 s
 * (`decorateTarget`), so the quiet way down the hatch has windows to wait for. Crouched on T2 east of
 * the hatch, out of every cone, she waits for the sweep's phase and creeps on in one go: down the
 * flight, along the north wall behind the guard by the flight and over to the crate.
 *
 * The probe of G-1848 (seeds 1-20, the job's own roll with the lockdown forced): 16 of 20 seeds have
 * a window, 0.6 s of every 8 s to set off in (ticks 27-62 of the 480 for each of them), the longest
 * wait 7.4 s; the 4 without one have a paranoid mark, who sweeps once every 3 s.
 */

const HATCH_Z = (SHELTER_HATCH.minZ + SHELTER_HATCH.maxZ) / 2;
const CRATE = CONTRACT_ITEM_SPOTS.hebi_stash!;
/** Where she waits on T2, 4.6 m east of the hatch, out of every cone (the lockdown's lookout's too). */
const WAIT = ground(SHELTER_HATCH.maxX + 4.6, HATCH_Z);
const WAY = [{ x: SHELTER_HATCH.maxX + 1.5, z: HATCH_Z }, { x: SHELTER.maxX - 0.8, z: HATCH_Z }, { x: 428, z: 96.1 }, { x: CRATE.x + 0.9, z: CRATE.z }];
/** One sweep (8 s) in steps, and the steps into it she sets off at: in the window, and half a sweep after it. */
const SWEEP = 8 * SIM_HZ;
const WINDOW = 45;
const OUT_OF_IT = WINDOW + SWEEP / 2 + 120;

/** Hana's retrieval as she rolls it for `seed`'s game after two jobs, its security a lockdown. */
const lockdown = (seed: number): { sim: Simulation; c: Contract } => {
  const base = metKaito(Simulation.create({ seed }));
  teleportPlayer(base, ground(HANA_SPOT.x - 1.5, HANA_SPOT.z), Math.PI / 2);
  base.step();
  const snap = base.snapshot(null, "t", "");
  const domain = { ...snap.domain, contracts: { ...snap.domain.contracts, active: null, completed: 2 } };
  const rolled = Simulation.fromSnapshot({ ...snap, domain });
  rolled.enqueue({ type: "accept-contract", kind: "retrieve" });
  rolled.step();
  const job = rolled.domain.contracts.active!;
  const v = job.variation!;
  const plain = { ...job, targets: job.targets - SECURITY_GUARDS[v.security] };
  const c = applyVariation(plain, { ...v, security: "lockdown" }, 0, SIM_HZ);
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...domain, contracts: { active: c, completed: 2 } } });
  sim.step();
  return { sim, c };
};

interface Way {
  readonly trait: string | undefined;
  readonly guards: number;
  readonly taken: boolean;
  /** The most any of the crew and the bodyguards suspected her on the way, 1 alerted. */
  readonly suspicion: number;
}

/** Waits crouched on T2 till `phase` steps into the sweep, then creeps to the crate and takes it. */
const sneak = (seed: number, phase: number): Way => {
  const { sim, c } = lockdown(seed);
  const crew = [...sim.world].filter((e) => e.ai && e.key?.startsWith(`${c.id}-`));
  teleportPlayer(sim, WAIT, -Math.PI / 2);
  for (let i = 0; i < 30 || (sim.tick - phase) % SWEEP !== 0; i++) sim.step(input({ crouch: true }));
  let suspicion = 0;
  const watch = (): void => {
    for (const g of crew) suspicion = Math.max(suspicion, g.ai!.alerted ? 1 : (g.ai!.suspicion ?? 0));
  };
  for (const to of WAY) {
    for (let i = 0; i < 900; i++) {
      const p = sim.player()!;
      if (Math.hypot(to.x - p.position.x, to.z - p.position.z) < 0.3) break;
      const want = Math.atan2(to.x - p.position.x, to.z - p.position.z);
      sim.step(input({ crouch: true, moveZ: 1, lookYaw: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }));
      watch();
    }
  }
  expect(sim.player()!.position.y).toBeCloseTo(SHELTER.floor, 1);
  sim.step(input({ crouch: true, interact: true }));
  watch();
  const taken = sim.domain.flags.includes(takenFlag(contractItemKey(c.id))) && !sim.domain.flags.includes(contractAlarmFlag(c.id));
  return { trait: c.variation?.trait, guards: crew.filter((g) => g.tag === contractTag(c.id)).length, taken, suspicion };
};

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

describe("Hebi's stash in a lockdown: the quiet way's windows (ADR-0110 §4, G-1848)", () => {
  // A plain mark, a paranoid one (no window: he sweeps once every 3 s) and an armoured one.
  const SEEDS = [2, 3, 4];
  // One test a seed and the median after them (as G-1845): each run is kept for the median; a test run alone (`-t`) runs the seeds it lacks.
  const runs = new Map<number, Way>();
  const runOf = (seed: number): Way => {
    let r = runs.get(seed);
    if (!r) runs.set(seed, (r = sneak(seed, WINDOW)));
    return r;
  };

  it.each(SEEDS)("five guards sweep the shelter and the hatch, she sets off in the window and takes the crate (seed %i)", (seed) => {
    const r = runOf(seed);
    expect(r.guards).toBe(5);
    expect(r.taken).toBe(true);
  });

  it("in the window nobody so much as glimpses her on the way (median of seeds 2, 3, 4)", () => {
    const ways = SEEDS.map(runOf);
    expect(ways.map((w) => w.trait)).toEqual([undefined, "paranoid", "armored"]);
    expect(median(ways.map((w) => w.suspicion)), `suspicion ${ways.map((w) => w.suspicion.toFixed(2)).join(", ")}`).toBe(0);
  });

  it("half a sweep after the window the guard by the hatch's flight sees her come down it (seed 2)", () => {
    // The window is the sweep's: out of it the cone of the guard by the flight takes in its foot.
    expect(sneak(2, OUT_OF_IT).suspicion).toBe(1);
  });
});
