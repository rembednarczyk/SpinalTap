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
 * On Plac Zamkowy one stood 1.08 m off its line, nearer than its half width, at S 55; since G-2163 none is laid that near a lane
 * (`lane-room.test.ts`), and the case of one is `police-parked-cars.test.ts`'s, parked by the test. The drive over the square stays.
 */

/** The street's lane, the call along it (m) and she `back` m short of it, right of the lane (m), off the carriageway; how long the drive is watched (s). */
const CALLS = [
  { street: "Biernackiego", route: 70, s: 500, back: 60, lat: 5, seed: 11, seconds: 27 },
  { street: "Narutowicza", route: 8, s: 250, back: 60, lat: 5, seed: 11, seconds: 14 },
  { street: "Plac Zamkowy", route: 60, s: 90, back: 40, lat: 5, seed: 739, seconds: 24 },
] as const;

/**
 * Turning faster than this (rad/s) it does not stand behind one: where its way turns back at a point it turns on the spot (G-2186), by
 * 0.53 rad/s, some 135 degrees in 4.6 s on Plac Zamkowy. Held up by one its car turns by 0.12 rad/s at most and comes to rest.
 */
const TURNS = 0.3;

describe("a unit on a call by the parked cars of a street (G-2150)", () => {
  it.each(CALLS)("$street: it touches none, nor stands behind one", ({ route, s, back, lat, seed, seconds }) => {
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "low");
    const her = lanePose(lane, s - back, lat);
    const spot = ground(her.x, her.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 300; i++) sim.step();
    const hits = hitsOf(sim);
    const at = lanePose(lane, s, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 90 });
    let [drove, stood, longest, yaw] = [0, 0, 0, 0];
    for (let i = 0; i < seconds * 60; i++) {
      const p = carOf(sim)?.position;
      teleportPlayer(sim, spot, p ? Math.atan2(p.x - spot.x, p.z - spot.z) : 0);
      sim.step();
      const e = carOf(sim);
      if (!e?.car) continue;
      const { car } = e;
      const turns = Math.abs(Math.sin(e.yaw - yaw)) * 60 > TURNS;
      yaw = e.yaw;
      drove += 1 / 60;
      stood = unitOf(sim)!.stage === "respond" && Math.hypot(car.vel.x, car.vel.z) < 0.5 && !turns ? stood + 1 / 60 : 0;
      longest = Math.max(longest, stood);
    }
    const { id } = unitOf(sim)!;
    expect(drove).toBeGreaterThan(8);
    expect(longest).toBeLessThan(3);
    expect(hits.filter((h) => h.vehicleId === id || h.other === id)).toEqual([]);
  });
});
