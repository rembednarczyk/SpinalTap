import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { carOf, tenOClock, unitOf } from "./police-crew-scene";
import { teleportPlayer } from "./helpers";

/*
 * A unit on a call to two streets with cars parked by them (G-2150), its way the game's: at Biernackiego its way's end is
 * pulled over to the kerb where one is parked (3.1 kJ), on Narutowicza it comes out of a corner 1.1 m off its line beside one (2.1 kJ).
 */

/** The street's lane, the call along it (m) and she 60 m short of it, right of the lane (m), off the carriageway; how long the drive is watched (s). */
const CALLS = [
  { street: "Biernackiego", route: 70, s: 500, lat: 5, seconds: 27 },
  { street: "Narutowicza", route: 8, s: 250, lat: 5, seconds: 14 },
] as const;

describe("a unit on a call by the parked cars of a street (G-2150)", () => {
  it.each(CALLS)("$street: it touches none", ({ route, s, lat, seconds }) => {
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 11 }, undefined, "off", "low");
    const her = lanePose(lane, s - 60, lat);
    const spot = ground(her.x, her.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 300; i++) sim.step();
    const hits = hitsOf(sim);
    const at = lanePose(lane, s, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 90 });
    let drove = 0;
    for (let i = 0; i < seconds * 60; i++) {
      const p = carOf(sim)?.position;
      teleportPlayer(sim, spot, p ? Math.atan2(p.x - spot.x, p.z - spot.z) : 0);
      sim.step();
      if (carOf(sim)) drove += 1 / 60;
    }
    const { id } = unitOf(sim)!;
    expect(drove).toBeGreaterThan(8);
    expect(hits.filter((h) => h.vehicleId === id || h.other === id)).toEqual([]);
  });
});
