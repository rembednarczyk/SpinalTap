import { beforeAll, describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose, timetable, vehicleCount, vehiclePlan } from "../src/world/traffic";
import { reactionOf } from "../src/world/driver-profile";
import { teleportPlayer } from "./helpers";

/**
 * A vehicle jumps back onto its timetable only where the one driving up behind can still keep behind it (G-2341): a
 * trolleybus landed at its stop on Aleja Tysiąclecia 13 m before a car at 11.7 m/s, which drove into it. What the one behind
 * needs is Gipps's gap (art. 19 ust. 2 pkt 3 PoRD): s0, its reaction's and braking way, less the landing one's braking way.
 * The scene is built as `traffic-landing-gap` builds it, each gap read inside it and outside, a step of the
 * bodies' sweep (1 m) and half a metre off.
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const FOLLOW_GAP = 2.2;
const BRAKE = 6;
const LAG = 45;
const JUMP = 5;
const STEPS = 20;

const all = (sim: Simulation) => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

describe("a vehicle landing on its timetable leaves the one behind it room to stop (G-2341)", () => {
  let sim: Simulation;
  let v: V;
  let o: V;
  const due = () => timetable(vehiclePlan(sim.seed, v.vehicle.route, v.vehicle.index), sim.clock);

  beforeAll(() => {
    sim = Simulation.create({ seed: 3, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(820, 352), 0);
    for (let i = 0; i < 12; i++) sim.step();
    const straight = (e: V) => {
      const lane = TRAFFIC_ROUTES[e.vehicle.route]!;
      const s = due0(e).s;
      if (e.vehicle.patrol || e.vehicle.guest || lane.use !== "cars" || lane.ring || lane.ownWay || s < 2 * LAG || s > lane.length - 120) return false;
      const [a, b] = [lanePose(lane, s - LAG), lanePose(lane, s + 15)];
      return a.tx * b.tx + a.tz * b.tz > 0.999;
    };
    const due0 = (e: V) => timetable(vehiclePlan(sim.seed, e.vehicle.route, e.vehicle.index), sim.clock);
    v = all(sim).filter(straight).sort((a, b) => a.id - b.id)[0]!;
    o = all(sim).find((e) => e !== v && !e.vehicle.patrol && e.vehicle.index < vehicleCount(sim.seed, v.vehicle.route, "high", sim.clock))!;
  });

  /** Does `v`, held `LAG` behind its timetable at `mine` m/s, land with `o` `gap` m behind where it would, `aside` m off its lane, at `theirs` m/s? */
  const lands = (gap: number, mine: number, theirs: number, aside = 0): boolean => {
    const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
    for (let i = 0; i < STEPS; i++) {
      for (const e of all(sim)) if (e !== v && e !== o) sim.world.remove(e);
      const s = due().s;
      const from = lanePose(lane, s - LAG);
      Object.assign(v.vehicle, { s: s - LAG, v: mine, aside: 0, blocked: 0, panic: null });
      [v.position, v.yaw] = [{ ...v.position, x: from.x, z: from.z }, from.yaw];
      const there = lanePose(lane, s - gap, aside);
      Object.assign(o.vehicle, { route: v.vehicle.route, s: s - gap, v: theirs, aside, guest: true, panic: null });
      [o.position, o.yaw] = [{ ...o.position, x: there.x, z: there.z }, there.yaw];
      const her = lanePose(lane, s - 20, 9);
      teleportPlayer(sim, ground(her.x, her.z), Math.atan2(her.tz, -her.tx));
      const was = v.vehicle.s;
      sim.step();
      if (v.vehicle.s - was > JUMP) return true;
    }
    return false;
  };
  const bodies = () => v.vehicle.half.l + o.vehicle.half.l;
  const needs = (mine: number, theirs: number) => bodies() + FOLLOW_GAP + theirs * reactionOf(o.vehicle) + (theirs * theirs - mine * mine) / (2 * BRAKE);

  it.each([
    ["standing where it lands", 0, 10],
    ["driving on, slower than the one behind", 6, 8],
  ])("%s, only past that one's gap", (_, mine, theirs) => {
    const gap = needs(mine, theirs);
    expect(lands(gap - 1.5, mine, theirs), "within the gap").toBe(false);
    expect(lands(gap + 0.5, mine, theirs), "past the gap").toBe(true);
  });

  it("with one standing behind it or one in the lane beside, it lands as before", () => {
    const near = needs(0, 10) - 4;
    expect(lands(near, 0, 10)).toBe(false);
    expect(lands(near, 0, 0), "standing").toBe(true);
    expect(lands(near, 0, 10, 3.3), "in the lane beside").toBe(true);
  });
});
