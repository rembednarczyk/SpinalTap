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

describe("a fleeing car on a turn round (ADR-0133 P2b2, audit R6)", () => {
  it("drives the turn no faster than TURN_SPEED, though it flees at 1.7 times its pace", () => {
    // The morning's traffic, without the crowd: each car seen coming up to a turn takes fright (flee) and keeps it.
    const sim = armedSim({ seed: 3, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, TURNS_AT, Math.PI / 2);
    run(sim, 2);
    const coming = new Set<number>();
    const through = new Set<number>();
    let fastest = 0;
    let fled = 0;
    for (let t = 0; t < 600; t++) {
      sim.step();
      for (const v of sim.world) {
        const turn = v.vehicle && turnOf(v.vehicle.route);
        if (!v.vehicle || !turn) continue;
        if (v.vehicle.s < turn[0] - 15) {
          coming.add(v.id);
          v.vehicle.panic = { kind: "flee", left: 60 };
          fled = Math.max(fled, v.vehicle.v);
        }
        if (!coming.has(v.id) || v.vehicle.s < turn[0] + 2 || v.vehicle.s > turn[1]) continue;
        fastest = Math.max(fastest, v.vehicle.v);
        if (v.vehicle.s > turn[1] - 1) through.add(v.id);
      }
    }
    expect(through.size).toBeGreaterThanOrEqual(2);
    // Before the turn they do flee, faster than the turn's speed.
    expect(fled).toBeGreaterThan(TURN_SPEED * 2);
    expect(fastest).toBeLessThanOrEqual(TURN_SPEED + 0.01);
  });
});
