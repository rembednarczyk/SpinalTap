import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { ground } from "../src";
import { TRAFFIC_ROUTES, TURN_SPEED, pointAt } from "../src/content/traffic";
import { armedSim, run, teleportPlayer } from "./helpers";

/** The turns round by Mełgiewska (as in `traffic.test.ts`). */
const TURNS_AT = ground(2510, 260);
const turns = new Map<number, readonly [number, number] | undefined>();
const turnOf = (route: number) => {
  if (!turns.has(route)) {
    const r = TRAFFIC_ROUTES[route]!;
    turns.set(route, r.turns?.find(([a, b]) => {
      const p = pointAt(r.points, (a + b) / 2);
      return Math.hypot(p.x - TURNS_AT.x, p.z - TURNS_AT.z) < 150;
    }));
  }
  return turns.get(route);
};

/**
 * The morning's traffic by the turns round, without the crowd, for `steps`: each car seen coming up to a turn
 * (15 to 60 m short of it) takes fright and flees, for `left` s from then (6 s: a shot's fright in the game,
 * `PANIC_SECONDS`), or for as long as it is short of the turn (`left` null). The fastest it is seen before the
 * turn, 19 to 23 m short of it (at 18 m/s it slows from 17 m: `turnBrakeWay`), in it (from 2 m in), and how many drove through.
 */
const fleeToTurn = (seed: number, steps: number, left: number | null) => {
  const sim = armedSim({ seed, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, TURNS_AT, Math.PI / 2);
  run(sim, 2);
  const scared = new Set<number>();
  const through = new Set<number>();
  let [fled, early, fastest] = [0, 0, 0];
  for (let t = 0; t < steps; t++) {
    sim.step();
    for (const v of sim.world) {
      const turn = v.vehicle && turnOf(v.vehicle.route);
      if (!v.vehicle || !turn) continue;
      const short = turn[0] - v.vehicle.s;
      if (short > 15 && short < 60 && (left === null || !scared.has(v.id))) v.vehicle.panic = { kind: "flee", left: left ?? 60 };
      if (short > 15 && short < 60) scared.add(v.id);
      if (short > 0) fled = Math.max(fled, scared.has(v.id) ? v.vehicle.v : 0);
      if (short > 19 && short < 23) early = Math.max(early, scared.has(v.id) ? v.vehicle.v : 0);
      if (!scared.has(v.id) || v.vehicle.s < turn[0] + 2 || v.vehicle.s > turn[1]) continue;
      fastest = Math.max(fastest, v.vehicle.v);
      if (v.vehicle.s > turn[1] - 1) through.add(v.id);
    }
  }
  return { fled, early, fastest, through: through.size };
};

describe("a fleeing car on a turn round (ADR-0133 P2b2, audit R6)", () => {
  // Seeds 7, 1 and 5 took the turn at 8.8, 7.8 and 9.1 m/s, slowing only from 12 m before it (verification of R6).
  it.each([
    [3, null],
    [7, null],
    [1, 6],
    [5, 6],
  ] as const)("seed %i, fleeing for %s s: no faster than TURN_SPEED in the turn, fast till its braking way", (seed, left) => {
    const r = fleeToTurn(seed, 420, left);
    expect(r.through).toBeGreaterThanOrEqual(1);
    expect(r.fled).toBeGreaterThan(14);
    // It slows for the turn only as late as its braking lets it, not from further back (braking half as hard: 0.80 of it on seed 3).
    expect(r.early).toBeGreaterThan(0.8 * r.fled);
    expect(r.fastest).toBeLessThanOrEqual(TURN_SPEED + 0.01);
  });
});
