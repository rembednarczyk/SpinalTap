import { describe, expect, it } from "vitest";
import { ground } from "../src";
import { patrolBeats } from "../src/world/police-patrol";
import { poseOn } from "../src/world/police-driver";
import { type LanePoint, laneRoute } from "../src/world/police-lanes";
import { offIts } from "../src/world/police-round";
import { hitsOf } from "./crash-pace-scene";
import { morningOnGrafa, unitOf } from "./police-way-scene";
import { teleportPlayer } from "./helpers";

/*
 * A unit on a call, and on its way back from one, round the corners of the map it came out of too wide (G-2164, G-2167, G-2150, G-2291):
 * its ways there the game's, nothing on the road but it. Before, it hit what stands beside its lane in each of them.
 */

interface Corner {
  readonly place: string;
  readonly from: LanePoint;
  readonly to: LanePoint;
  readonly stage: "respond" | "return";
  /** Past the corner this far along its way (m), and the most it may be off its line till then (m). */
  readonly past: number;
  readonly wide: number;
}

const CORNERS: readonly Corner[] = [
  // The pole by Hipoteczna's corner: 30 kJ and more.
  { place: "into Hipoteczna (G-2167)", from: { route: 120, s: 98.9 }, to: { route: 119, s: 125 }, stage: "respond", past: 45, wide: 0.8 },
  // The railing across Peowiaków: 14 kJ.
  { place: "round Peowiaków (G-2167)", from: { route: 15, s: 353.3 }, to: { route: 0, s: 60 }, stage: "respond", past: 60, wide: 0.6 },
  // The lamp by the corner of Biernackiego: 14-23 kJ.
  { place: "back from Biernackiego (G-2164)", from: { route: 70, s: 531.9 }, to: { route: 82, s: 0 }, stage: "return", past: 55, wide: 2 },
  // The bollard by Plac Zamkowy: 19 kJ.
  { place: "turned round on Plac Zamkowy (G-2164)", from: { route: 60, s: 152.7 }, to: { route: 60, s: 135 }, stage: "respond", past: 40, wide: 0.6 },
  // The cars parked past Hipoteczna's second corner: 3-5 kJ.
  { place: "down Hipoteczna by its parked cars (G-2150)", from: { route: 119, s: 60 }, to: { route: 119, s: 125 }, stage: "respond", past: 58, wide: 0.6 },
  // Two lanes' ends, (293, 121) and (-176, 229), that turn round in an arc tighter than its car turns, a post or a wall a hand's breadth too near their top: 3.7 and 1.4 m wide of it, into the wall across the street.
  { place: "round route 30's end (G-2291)", from: { route: 30, s: 40 }, to: { route: 30, s: 110 }, stage: "respond", past: 62, wide: 0.6 },
  { place: "round route 27's end (G-2291)", from: { route: 27, s: 116 }, to: { route: 27, s: 186 }, stage: "respond", past: 62, wide: 1 },
];

describe("a unit round the corners it came out of too wide", () => {
  it.each(CORNERS)("$place: it hits nothing and keeps near its line", ({ from, to, stage, past, wide }) => {
    const sim = morningOnGrafa();
    const path = laneRoute(from, to)!;
    const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, stage, 0, path);
    // She stands by the way out of its sight at first: it comes on the board there.
    const by = poseOn(path, past);
    const spot = ground(by.x + 20 * by.tz, by.z - 20 * by.tx, 0.05);
    const away = Math.atan2(spot.x - path.points[0]![0], spot.z - path.points[0]![1]);
    teleportPlayer(sim, spot, away);
    for (let i = 0; i < 30; i++) sim.step();
    sim.session.police.units.push(u);
    const hits = hitsOf(sim);
    let [off, seconds] = [0, 0];
    for (; seconds < 40 && u.along < past; seconds += 1 / 60) {
      teleportPlayer(sim, spot, away);
      sim.step();
      const car = sim.world.with("car").entities.find((e) => e.id === u.id)?.car;
      // Its own way: it makes the arc its lane turns round in on Plac Zamkowy a point it turns at on the spot (G-2203).
      if (car) off = Math.max(off, Math.abs(offIts(car, u.path, u.along).side));
    }
    expect(off).toBeGreaterThan(0);
    expect(u.along).toBeGreaterThanOrEqual(past);
    expect(hits).toEqual([]);
    expect(off).toBeLessThan(wide);
  });
});
