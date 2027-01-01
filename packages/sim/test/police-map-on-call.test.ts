import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { LANE_GRAPH, TRAFFIC_ROUTES } from "../src/content/traffic";
import { ownEnd } from "../src/content/traffic-lane";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { type LanePath, laneRoute } from "../src/world/police-lanes";
import { offWay } from "../src/world/police-driver";
import { patrolBeats } from "../src/world/police-patrol";
import { clearOfMap, overForSolids } from "../src/world/police-solids";
import type { PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { teleportPlayer } from "./helpers";
import { carOn } from "./police-corner-scene";
import { carOf, ctxOf, hunted, tenOClock, unitOf as sent } from "./police-crew-scene";
import { HALF_W, morningOnGrafa, unitOf } from "./police-way-scene";

/* A unit on a call by what the map has beside its way: off its line, and going round somebody (G-2233, G-2234, G-2235); on Tessen's hunt as ever. */

/** Over the first link of route `a` into `b`, by a lamp (G-2188). */
const over = (a: number, b: number): LanePath => {
  const link = LANE_GRAPH.along(a).flatMap((n) => LANE_GRAPH.out(n).filter((e) => e.arc && LANE_GRAPH.node(e.to).route === b).map((e) => ({ s: LANE_GRAPH.node(n).s, t: LANE_GRAPH.node(e.to).s })))[0]!;
  return laneRoute({ route: a, s: Math.max(0, link.s - 25) }, { route: b, s: Math.min(TRAFFIC_ROUTES[b]!.length, link.t + 35) })!;
};
const PATH = over(51, 104);
/** Where its line leaves the lamp by its nose too little, and the side of it that is on (1 to the right). */
const AT = Array.from({ length: Math.floor(PATH.length) }, (_, s) => s).find((s) => overForSolids(PATH, s) !== 0)! + 1;
const LAMP = -Math.sign(overForSolids(PATH, AT));

/** A step of a unit driving there, its car `side` m off its line at 4 m/s, somebody `lat` m to its right 4 m on that has held it up already. */
const step = (hunt: boolean, side: number, lat?: number, s = AT): PoliceUnit => {
  const sim = morningOnGrafa();
  if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
  const ctx = ctxOf(sim);
  const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", s, PATH);
  const body = embody(ctx, u, 0);
  const { pos, q, vel } = carOn(PATH, s, lat === undefined ? 4 : 0, side);
  Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
  if (lat !== undefined) {
    const p = offWay(PATH, AT + 4, lat);
    const at = ground(p.x, p.z, 0.05);
    sim.world.add({ id: 9_990_040, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.3, height: 1.7 }, health: { current: 100, max: 100 }, faction: "civilians" } as never);
    u.blocked = 3;
  }
  stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
  return u;
};

describe("a unit on a call by what the map has beside its way", () => {
  it("off its line towards the lamp it slows down; on Tessen's hunt it does not (G-2235)", () => {
    // Its nose by the lamp there, 0.8 m off its line: into it.
    const s = Array.from({ length: Math.floor(PATH.length) }, (_, k) => k).find((k) => {
      const p = offWay(PATH, k + 2.8, LAMP * 0.7);
      return !clearOfMap(p.x, p.z, HALF_W);
    })!;
    expect(step(false, LAMP * 0.8, undefined, s).input.throttle).toBe(0);
    expect(step(true, LAMP * 0.8, undefined, s).input.throttle).toBeGreaterThan(0);
  });

  it("it does not go round somebody into the lamp; on Tessen's hunt as ever (G-2234)", () => {
    expect(Math.sign(step(true, 0, -LAMP * 0.2).aside)).toBe(LAMP);
    expect(Math.sign(step(false, 0, -LAMP * 0.2).aside)).not.toBe(LAMP);
  });

  it("back from Kapucyńska's corner, turned back sooner for her there, it straightens out by the kerb's bollard and touches nothing (G-2233)", () => {
    // The seed puts its patrol on the lane 30 m before the corner (2101 till the lane went on into Narutowicza, G-2288).
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 2173 }, undefined, "off", "off");
    const lane = TRAFFIC_ROUTES[9]!;
    const spot = ground(164 + 1.6 * Math.sin(224 / 57.3), -211.1 + 1.6 * Math.cos(224 / 57.3), 0.05);
    teleportPlayer(sim, ground(lanePose(lane, ownEnd(lane) - 25, 8).x, lanePose(lane, ownEnd(lane) - 25, 8).z, 0.05), 0);
    for (let i = 0; i < 180; i++) sim.step();
    const at = lanePose(lane, 20, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 60 });
    const hits = hitsOf(sim);
    let i = 0;
    for (; i < 16 * 60 && sent(sim)?.stage !== "arrive"; i++) {
      const c = carOf(sim)?.position;
      teleportPlayer(sim, spot, c ? Math.atan2(c.x - spot.x, c.z - spot.z) : 0);
      sim.step(EMPTY_INPUT);
    }
    expect(sent(sim)!.stage).toBe("arrive");
    expect(hits).toEqual([]);
  });
});
