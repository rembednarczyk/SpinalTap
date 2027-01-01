import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { CROWD_LANES } from "../src/content/crowd";
import { BODY_RADIUS } from "../src/content/walker-size";
import { LANE_HALF_GAP } from "../src/world/crowd";
import { laneGeom, lanePoint } from "../src/world/crowd-lanes";
import { solidGaps } from "../src/world/vehicle/beside-car";
import { teleportPlayer } from "./helpers";
import { ctxOf, tenOClock } from "./police-crew-scene";

/*
 * The crowd's routes round Alchemia (G-2316): three of them ran across P-2's cutting behind the market, a pit with walls
 * up to a parapet, along the food hall's wall and through a seat of the plaza's stairs, and whoever walked them stood there pressed against it.
 */
const byAlchemia = CROWD_LANES.filter((l) => l.points.some(([x, z]) => x > 385 && x < 455 && z > 25 && z < 105));

describe("the crowd's routes round Alchemia", () => {
  it("are the market's two and the square's by it", () => {
    expect(byAlchemia.map((l) => l.id)).toEqual(expect.arrayContaining(["targ-square", "targ-stalls"]));
    expect(byAlchemia.length).toBeGreaterThan(2);
  });

  it.each(byAlchemia.map((l) => [l.id, l] as const))("%s: a walker has room on it both ways", (_id, lane) => {
    const g = laneGeom(lane);
    expect(g.length).toBeGreaterThan(48);
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    teleportPlayer(sim, ground(lane.points[0]![0], lane.points[0]![1], 0.05), 0);
    for (let i = 0; i < 60; i++) sim.step();
    const shut: string[] = [];
    for (const dir of [1, -1])
      for (let s = 0; s < g.length; s += 0.5) {
        const p = lanePoint(g, s);
        const at = { x: p.x - p.tz * LANE_HALF_GAP * dir, z: p.z + p.tx * LANE_HALF_GAP * dir };
        const y = sim.streamer.ground.heightAt(at.x, at.z);
        if (solidGaps(ctxOf(sim), at, 1, y).walls.some((gap) => gap(at) < BODY_RADIUS)) shut.push(`${dir} ${at.x.toFixed(1)} ${at.z.toFixed(1)}`);
      }
    expect(shut).toEqual([]);
  });
});
