import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { hunted, tenOClock } from "./police-crew-scene";
import { teleportPlayer } from "./helpers";

/* Tessen's hunt on foot on a street with cars parked by it (G-2225): its driver saw none of them, and drove into two within 4 s (seed 739; with the lane going on into Narutowicza, G-2288, the seed is 775). */

describe("Tessen's hunt by the parked cars of a street (G-2225)", () => {
  it("on Kapucyńska its cars come to her and drive into none", () => {
    const lane = TRAFFIC_ROUTES[9]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 775 }, undefined, "off", "low");
    const p = lanePose(lane, 170, 6);
    const her = ground(p.x, p.z, 0.05);
    teleportPlayer(sim, her, p.yaw);
    for (let i = 0; i < 180; i++) sim.step();
    const hits = hitsOf(sim);
    let there = false;
    for (let i = 0; i < 12 * 60 && !there; i++) {
      hunted(sim, her, 2);
      teleportPlayer(sim, her, (i / 600) % 6.28);
      sim.step();
      there ||= sim.session.police.units.some((u) => u.stage !== "respond");
    }
    const parked = new Set(sim.world.with("parkedCar").entities.map((e) => e.id));
    expect(there).toBe(true);
    expect(hits.filter((h) => parked.has(h.vehicleId) || (h.other !== null && parked.has(h.other)))).toEqual([]);
  });
});
