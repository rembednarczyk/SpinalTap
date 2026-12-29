import { describe, expect, it } from "vitest";
import { PASS_ROOM } from "../src/content/lane-room";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { offWay, poseOn } from "../src/world/police-driver";
import { pullOver } from "../src/world/police-kerb";
import { clearOfMap } from "../src/world/police-solids";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { carOf, tenOClock, unitOf } from "./police-crew-scene";
import { HALF_W, way } from "./police-way-scene";
import { teleportPlayer } from "./helpers";

/*
 * A unit on a call pulls over to the kerb no nearer a tree, a post or a wall than its lane's line runs by one (G-2185): before, by
 * the parked cars and the buildings alone, it drove into the trunk at Szkolna's kerb with up to 33 kJ, at Niecała's with 6 kJ.
 */

const PATH = way(190);
/** A trunk standing there and nothing else: its middle and its half width (m). */
const trunk = (x: number, z: number, r = 0.2) => (px: number, pz: number, room: number): boolean => Math.hypot(px - x, pz - z) - r >= room;
/** How far right of the way's end it stops. */
const over = (clear: typeof clearOfMap): number => {
  const path = pullOver(PATH, HALF_W, [], clear);
  const [on, end] = [poseOn(PATH, PATH.length), poseOn(path, path.length)];
  return (end.x - on.x) * on.tz - (end.z - on.z) * on.tx;
};
const free = over(() => true);
/** One whose side is `edge` m right of the way `at` m past its end (negative: short of it). */
const by = (edge: number, at: number): typeof clearOfMap => {
  const p = offWay(PATH, PATH.length + Math.min(0, at), edge + 0.2);
  return trunk(p.x + p.tx * Math.max(0, at), p.z + p.tz * Math.max(0, at));
};

describe("a unit pulling over by what the map has at the kerb (G-2185)", () => {
  it("moves over as far as leaves it the room its lane's line keeps, none with none", () => {
    expect(free).toBeGreaterThan(1);
    expect(over(by(free + PASS_ROOM + 0.05, 0))).toBeCloseTo(free, 6);
    expect(over(by(free + PASS_ROOM - 0.05, 0))).toBeCloseTo(free - 0.2, 6);
    expect(over(by(0.6 + PASS_ROOM + 0.05, 0))).toBeCloseTo(0.6, 6);
    expect(over(by(PASS_ROOM + 0.1, 0))).toBe(0);
  });

  it("reads one it goes by on its way there and one before its nose, not one behind where it starts to move over", () => {
    expect(over(by(PASS_ROOM + 0.1, -6))).toBeLessThan(free);
    expect(over(by(PASS_ROOM + 0.1, -12))).toBeLessThan(free);
    expect(over(by(PASS_ROOM + 0.1, -17))).toBeCloseTo(free, 6);
    expect(over(by(free - 0.2, 2.6))).toBeLessThan(free);
    expect(over(by(free - 0.2, 3))).toBeCloseTo(free, 6);
  });

  it("the map's own: the trunk at (859.5; 602.5), a fence by Słowikowskiego", () => {
    expect([clearOfMap(861.5, 602.1, 1.3), clearOfMap(861.5, 602.1, 1.5)]).toEqual([true, false]);
    // The fence's middle at (882.64; 626.9), 0.32 m wide in all at its turn: no furniture and no wall of a house.
    const off = (d: number): boolean => clearOfMap(882.64, 626.9 + d, 1);
    expect([off(1.2), off(0.8), off(-0.8)]).toEqual([true, false, false]);
  });
});

/** The street's lane, the call along it (m), she short of it (m), the seed and how long the drive is watched (s). */
const CALLS = [
  { street: "Szkolna", route: 74, s: 142, her: 90, seed: 957, seconds: 28 },
  { street: "Szkolna", route: 74, s: 145, her: 90, seed: 911, seconds: 13 },
  { street: "Niecała", route: 29, s: 116, her: 60, seed: 941, seconds: 47 },
] as const;

describe("a unit on a call by a tree at the kerb (G-2185)", () => {
  it.each(CALLS)("$street, S $s, seed $seed: it stops there, hits nothing and lets its crew out", ({ route, s, her, seed, seconds }) => {
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "low");
    const p = lanePose(lane, her, 6);
    const spot = ground(p.x, p.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 180; i++) sim.step();
    const hits = hitsOf(sim);
    const at = lanePose(lane, s, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 90 });
    for (let i = 0; i < seconds * 60 && (unitOf(sim)?.crew.length ?? 0) < 2; i++) {
      const c = carOf(sim)?.position;
      teleportPlayer(sim, spot, c ? Math.atan2(c.x - spot.x, c.z - spot.z) : 0);
      sim.step();
    }
    const { id, crew } = unitOf(sim)!;
    expect(crew.length).toBe(2);
    expect(hits.filter((h) => h.vehicleId === id || h.other === id)).toEqual([]);
  });
});
