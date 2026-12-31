import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { lanePath } from "../src/world/police-lanes";
import { heldAtTurn } from "../src/world/police-turn";
import type { PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { teleportPlayer } from "./helpers";
import { carOn } from "./police-corner-scene";
import { carOf, ctxOf, hunted, tenOClock, unitOf } from "./police-crew-scene";
import { unitOf as sent } from "./police-way-scene";

/*
 * A unit on a call held up for good where its way turns back, somebody standing there or one of the traffic come up behind it as it
 * turned (G-2290): it stood there for as long as they did. Near its call its crew gets out there and walks the rest.
 */

/** North 40 m off the map and back down a lane 3 m to the right. */
const points = [...Array.from({ length: 41 }, (_, k): [number, number] => [4000, 4000 + k]), ...Array.from({ length: 35 }, (_, k): [number, number] => [4003, 4034 - k])];
const PATH = lanePath(points, points.map(() => 10));

describe("a unit held up where its way turns back (G-2290)", () => {
  /** Standing `s` m along its way, `stuck` s, its call `far` m to the east, its car turning at `turning` rad/s. */
  const held = ({ s = 40, stuck = 10.1, far = 40, turning = 0 }): boolean => {
    const car = carOn(PATH, s, 0);
    car.ang.y = turning;
    return heldAtTurn(car, PATH, s, stuck, { x: car.pos.x + far, z: car.pos.z });
  };

  it("after 10 s, its call within 70 m, not turning yet, and only there", () => {
    expect([9.9, 10.1].map((stuck) => held({ stuck }))).toEqual([false, true]);
    expect([69, 71].map((far) => held({ far }))).toEqual([true, false]);
    expect([-0.11, -0.09, 0.09, 0.11].map((turning) => held({ turning }))).toEqual([false, true, true, false]);
    // From half a metre short of the point to 2 m past it.
    expect([39.4, 39.6, 41.9, 42.1].map((s) => held({ s }))).toEqual([false, true, true, false]);
    const north = carOn(PATH, 40, 0);
    expect([69, 71].map((far) => heldAtTurn(north, PATH, 40, 11, { x: north.pos.x, z: north.pos.z - far }))).toEqual([true, false]);
  });

  /** A step of a unit `stuck` s at the point, on `stage`: the stage it is on after it, "gone" with its car off the board (back on its beat, nobody looking). */
  const after = (stage: PoliceUnit["stage"], stuck: number, hunt = false): string => {
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    teleportPlayer(sim, ground(4060, 4000, 0.05), 0);
    if (hunt) hunted(sim, { x: 4060, y: 0, z: 4000 });
    const ctx = ctxOf(sim);
    const u = sent(0, { at: { x: 4003, y: 0, z: 4005 }, kind: "secure", seconds: 60 }, stage, 40, PATH);
    u.stuck = stuck;
    const body = embody(ctx, u, 0);
    const { pos, q, vel } = carOn(PATH, 40, 0);
    Object.assign(body.car, { pos: { ...pos, y: ground(pos.x, pos.z, 0).y }, q, vel });
    stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
    return ctx.world.with("car").entities.some((e) => e.id === u.id) ? u.stage : "gone";
  };

  it("it stops there as at its call's place, on its way to a call alone, not on its way back nor on Tessen's hunt", () => {
    expect([after("respond", 9.9), after("respond", 10.1), after("return", 10.1), after("respond", 10.1, true)]).toEqual(["respond", "arrive", "return", "respond"]);
  });

  it("by her stepping up to it half way round at (-304, -226) its crew is out within 20 s, neither touched nor pushed", () => {
    const lane = TRAFFIC_ROUTES[118]!;
    const on = (s: number, side: number) => {
      const p = lanePose(lane, s, side);
      return ground(p.x, p.z, 0.05);
    };
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 2101 }, undefined, "off", "off");
    const home = on(lane.length - 15, 8);
    teleportPlayer(sim, home, 0);
    for (let i = 0; i < 180; i++) sim.step();
    const call = on(20, 6);
    sim.session.police.calls.push({ at: { x: call.x, y: 0, z: call.z }, kind: "secure", seconds: 60 });
    const hits = hitsOf(sim);
    const her = sim.player()!;
    const spot = ground(-304 + 3.2 * Math.sin((240 * Math.PI) / 180), -226 + 3.2 * Math.cos((240 * Math.PI) / 180), 0.05);
    let [stood, out] = [-1, -1];
    for (let i = 0; i < 25 * 60 && out < 0; i++) {
      const c = carOf(sim)?.position;
      if (stood < 0 && c && Math.hypot(c.x + 304, c.z + 226) <= 1.5) {
        teleportPlayer(sim, spot, Math.atan2(c.x - spot.x, c.z - spot.z));
        stood = i / 60;
      } else if (stood < 0) teleportPlayer(sim, home, c ? Math.atan2(c.x - home.x, c.z - home.z) : 0);
      sim.step();
      if (unitOf(sim)?.stage === "dismount") out = i / 60;
    }
    expect(stood).toBeGreaterThan(0);
    expect(out - stood).toBeGreaterThan(10);
    expect(out - stood).toBeLessThan(20);
    expect(hits).toEqual([]);
    expect(Math.hypot(her.position.x - spot.x, her.position.z - spot.z)).toBeLessThan(0.05);
  });
});
