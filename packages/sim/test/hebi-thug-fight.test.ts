import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { SIM_DT, ground } from "../src";
import { byKey, input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * The Rynek's thug is no wall for a new player (ADR-0125 4b2b2, "Czego nie wiadomo"): at level 1, with
 * bare fists and no guard, the median of what the fight costs her is at most 60 health on seeds 1-5.
 */

/** She punches this often (s): a press of a button, not a machine's. */
const PACE = 0.7;
/** Her fist reaches him from here (m); she comes as near as `NEAR`. */
const REACH = 1.5;
const NEAR = 1.1;

/** The fight at noon from 3 m, everybody else of the Rynek about: the health it cost her, all of it when she lost. */
const cost = (seed: number): number => {
  const sim = streetSim({ seed });
  sim.enqueue({ type: "wait", minutes: (hm(12) - Math.floor((sim.clock.seconds % 86400) / 60) + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(566, -34));
  run(sim, 3);
  const walking = byKey(sim, "hebi-rynek")!.position;
  teleportPlayer(sim, { ...walking, x: walking.x + 3 }, -Math.PI / 2);
  run(sim, 3);
  const [p, thug] = [sim.player()!, byKey(sim, "hebi-rynek")!];
  run(sim, 60, input({ weaponSlot: 3 }));
  const full = p.health!.current;
  thug.ai!.alerted = true;
  let last = -Infinity;
  for (let t = 0; t < 60 / SIM_DT && thug.health!.current > 0 && p.health!.current > 0; t++) {
    const [dx, dz] = [thug.position.x - p.position.x, thug.position.z - p.position.z];
    const d = Math.hypot(dx, dz);
    p.yaw = Math.atan2(dx, dz);
    const fire = d < REACH && (t - last) * SIM_DT >= PACE;
    if (fire) last = t;
    sim.step(input({ moveZ: d > NEAR ? 1 : 0, fire }));
  }
  expect(thug.health!.current, `seed ${seed}: beaten`).toBeLessThanOrEqual(0);
  return full - p.health!.current;
};

describe("a fist fight with the Rynek's thug at level 1 (ADR-0125 4b2b2)", () => {
  const lost: number[] = [];
  it.each([1, 2, 3, 4, 5])("seed %s: she beats him", (seed) => void lost.push(cost(seed)));

  it("costs her at most 60 health, the median of the five, and something at all", () => {
    lost.sort((a, b) => a - b);
    expect(lost.length).toBe(5);
    expect(lost[2]).toBeLessThanOrEqual(60);
    expect(lost[4]).toBeGreaterThan(0);
  });
});
