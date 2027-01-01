import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { ground } from "../src/content/lublin/terrain";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { embody } from "../src/systems/police-unit-body";
import { laneRoute } from "../src/world/police-lanes";
import { patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";
import { crewOf, ctxOf, tenOClock, unitOf, until } from "./police-crew-scene";

/*
 * A call's place by a wall (G-2318): a post of the crew's there has no room for a body, and the guard walked at it at his
 * full pace with the wall across his way, ever slower along it, for as long as the unit stood there. He stands by it instead.
 */
const crewAt = (route: number, s: number, t: number, side: number) => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  const lane = TRAFFIC_ROUTES[route]!;
  const [a, place] = [lanePose(lane, s - 6, 0), lanePose(lane, t, side)];
  teleportPlayer(sim, ground(a.x - 30 * a.tx, a.z - 30 * a.tz, 0.05), Math.atan2(-a.tx, -a.tz));
  for (let i = 0; i < 40; i++) sim.step();
  const path = laneRoute({ route, s: s - 6 }, { route, s })!;
  sim.session.police.units.push({ unit: 0, id: patrolId(0), call: { at: ground(place.x, place.z), kind: "secure", seconds: 25 }, stage: "respond", path, along: 1, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] } as never);
  embody(ctxOf(sim), unitOf(sim)!, 0);
  return sim;
};

describe("the crew's posts by a wall", () => {
  it.each([[54, 44.24, 30.68, 9.81], [44, 21.06, 52, 5.6]])("are where a body has room: both stand by the place on route %i, and walk at no wall", (route, s, t, side) => {
    const sim = crewAt(route, s, t, side);
    expect(until(sim, () => unitOf(sim)?.stage === "engage", 30)).toBe(true);
    for (let i = 0; i < 20 * 60; i++) sim.step();
    const crew = crewOf(sim);
    expect(crew).toHaveLength(2);
    for (const e of crew) {
      expect(Math.hypot(e.velocity!.x, e.velocity!.z)).toBeLessThan(0.1);
      expect(Math.hypot(e.position.x - unitOf(sim)!.call.at.x, e.position.z - unitOf(sim)!.call.at.z)).toBeLessThan(2.9);
    }
  });
});
