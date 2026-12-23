import { expect } from "vitest";
import { type InputFrame, contractTag } from "@seki/core";
import { type Entity, SIM_HZ, Simulation, W3_CORE_BLIND_SPOT, W3_WAVE_AIRLOCKS, w3 } from "../../src";
import { input, teleportPlayer } from "../helpers";

/*
 * W-3's hall in a loud sabotage (ADR-0089 stage 7a): the scene the cover tests share, its gunner
 * fighting the player on the production aisle from a point behind belt L1.
 */

/** The player by station S2 on the aisle, the gunner come in by airlock S into the south bay. */
export const HER = w3(2537, 0, 414.5);
/** Where the airlocks' first man comes in. */
export const FROM = W3_WAVE_AIRLOCKS[0]!.at;

export const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
export const cover = (g: Entity) => g.ai?.tactic?.cover;

/** The player kept alive and standing still. */
export const step = (sim: Simulation, frame?: InputFrame): void => {
  const p = sim.player()!;
  p.health = { ...p.health!, current: p.health!.max };
  sim.step(frame);
};

/**
 * W-3's sabotage taken and turned loud (`w3-sabotage-loud.test.ts`): the job's guards knocked out,
 * the charges' case opened in armoury S, the airlocks' three men in and alerted; the player then
 * stands on the aisle by station S2. The first man in comes by airlock S into the south bay.
 */
export const hall = (seed: number): { sim: Simulation; wave: Entity[]; g: Entity } => {
  const sim = Simulation.create({ seed });
  teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
  step(sim);
  sim.enqueue({ type: "accept-contract", kind: "sabotage" });
  step(sim);
  const c = sim.domain.contracts.active!;
  const crew = () => [...sim.world].filter((e) => e.tag === contractTag(c.id) && (e.health?.current ?? 0) > 0);
  // By her hand (G-1969): a death of nobody's doing costs her nothing.
  for (const e of crew()) Object.assign(e, { health: { current: 0, max: e.health!.max }, lastHitBy: sim.player()!.id });
  step(sim);
  teleportPlayer(sim, w3(2555, 0, 402), Math.PI);
  step(sim);
  step(sim, input({ interact: true }));
  teleportPlayer(sim, HER, Math.PI);
  const wave = crew();
  expect(wave).toHaveLength(3);
  const g = wave.find((e) => flat(e.position, FROM) < 0.5)!;
  expect(g.enemy?.type).toBe("tessen_guard");
  return { sim, wave, g };
};

/** Steps until `done` (at most `seconds`), the steps taken. */
export const until = (sim: Simulation, done: () => boolean, seconds: number): number => {
  for (let i = 0; i < seconds * SIM_HZ; i++) {
    if (done()) return i;
    step(sim);
  }
  expect(done(), `reached in ${seconds} s`).toBe(true);
  return seconds * SIM_HZ;
};
