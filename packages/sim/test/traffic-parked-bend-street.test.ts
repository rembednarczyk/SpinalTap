import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePath } from "../src/world/police-lanes";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { teleportPlayer } from "./helpers";
import { tenOClock } from "./police-crew-scene";

/*
 * Grafa's bend, a unit parked at a call 1.5 m right of its lane, the traffic of a high density behind it (G-2136): each of the
 * traffic stops behind it or drives by. Before, the first one round the bend ran into it (route 90, 5-23 kJ).
 */

const ROUTE = 91;
const STREET = TRAFFIC_ROUTES[ROUTE]!;
/** The joules at which a hit is one: a touch below it leaves no mark. */
const TOUCH = 200;

/** The unit parked `s` m along the street, 1.5 m right of its lane at the end of its way, its call by the kerb. */
const parkedAt = (s: number): PoliceUnit => {
  const points = Array.from({ length: 61 }, (_, k) => lanePose(STREET, s - 60 + k, k > 45 ? (1.5 * (k - 45)) / 15 : 0)).map((p) => [p.x, p.z] as const);
  const path = lanePath(points, points.map(() => STREET.speed));
  const call = lanePose(STREET, s, 7);
  const { unit } = patrolBeats()[0]!;
  return { unit, id: patrolId(unit), call: { at: { x: call.x, y: 0, z: call.z }, kind: "secure", seconds: 600 }, stage: "engage", path, along: path.length, left: 600, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] };
};

describe("the traffic by a unit parked in Grafa's bend (G-2136)", () => {
  it.each([[180, 1], [190, 2], [270, 2]] as const)("%i m along it, seed %i: nobody drives into it", (s, seed) => {
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "high");
    const by = lanePose(STREET, s - 10, 9);
    teleportPlayer(sim, ground(by.x, by.z, 0.05), 0);
    const place = lanePose(STREET, s);
    const taken = (): boolean => sim.world.with("vehicle").entities.some((e) => Math.hypot(e.position.x - place.x, e.position.z - place.z) < 14);
    for (let i = 0; i < 120 || (taken() && i < 1800); i++) sim.step();
    const u = parkedAt(s);
    sim.session.police.units.push(u);
    const hits = hitsOf(sim);
    for (let i = 0; i < 10 * 60; i++) sim.step();
    expect(sim.world.with("car").entities.some((e) => e.id === u.id)).toBe(true);
    expect(hits.filter((h) => (h.vehicleId === u.id || h.other === u.id) && h.energy > TOUCH)).toEqual([]);
  });
});
