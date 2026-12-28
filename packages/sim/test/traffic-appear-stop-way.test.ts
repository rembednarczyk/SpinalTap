import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { stopWay } from "../src/systems/traffic-headway";
import { halfSize, lanePose, timetable, vehicleCount, vehicleId, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A vehicle of the traffic appears out of her sight only where it could stop short of one going its way that stands ahead
 * of it: its reaction's and braking way and s0 (art. 19 ust. 2 pkt 3 PoRD, ADR-0133 P2b2), as it lands back on its
 * timetable (G-1849). The verifier's probe of P2b1 (Ruska by Lwowska, seed 5, 39.5 s): one came at 11 m/s 7 m behind a car
 * standing in its lane, braked at 9 m/s² and drove into it at 1.4 m/s; appearing it read only `crowded`'s 9 m.
 * On Aleja Solidarności's straight lane: a vehicle standing ahead of where the timetable brings another of the lane in, 1 m
 * past `crowded`'s reach (its half length and 9 m) and, farther, 0.6 of the way into the other's stopping way (beyond
 * the half of it), the player beside the lane looking away from it.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const SEED = 1;
const S0 = 2.2;
const BRAKE = 6;
const route = TRAFFIC_ROWS.findIndex((r) => r.id === "Aleja Solidarności#podzamcze-0-0.1:0");
const lane = TRAFFIC_ROUTES[route]!;

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

describe("appearing behind a vehicle standing in its lane (ADR-0133 P2b2, art. 19 ust. 2 pkt 3 PoRD)", () => {
  // How far ahead of the one coming in the car stands, centre to centre (`half` its half length, a car's as the other's).
  it.each([
    ["just past `crowded`'s 9 m", (half: number) => half + 9 + 1, false],
    ["0.6 of its stopping way", (half: number, speed: number) => 2 * half + S0 + 0.6 * stopWay(speed, BRAKE), false],
    ["1.5 × its stopping way", (half: number, speed: number) => 2 * half + S0 + 1.5 * stopWay(speed, BRAKE), true],
  ] as const)("one whose timetable brings it in %s behind it appears only as far back as it could stop", (_, ahead, behind) => {
    const sim = Simulation.create({ seed: SEED, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    const count = vehicleCount(SEED, route, "high", sim.clock);
    const due = (i: number) => timetable(vehiclePlan(SEED, route, i), sim.clock).s;
    // A car of the lane its timetable puts between 200 and 600 m, the player 25 m right of it looking away from the lane.
    const i = Array.from({ length: count }, (_, k) => k).find((k) => due(k) > 200 && due(k) < 600)!;
    expect(i, "a car of the lane between 200 and 600 m").toBeDefined();
    const id = vehicleId(route, i);
    // Far from the lane yet (where the game starts): none of its cars is in, one of the street there stands in for the car standing.
    expect(vehicles(sim).some((v) => v.vehicle.route === route), "none of the lane's cars in yet").toBe(false);
    const blocker = vehicles(sim).find((v) => !v.vehicle.patrol)!;
    expect(blocker, "a vehicle to stand in the lane").toBeDefined();
    for (const v of vehicles(sim)) if (v !== blocker) sim.world.remove(v);
    // Ahead of where the timetable is a step on.
    const speed = vehiclePlan(SEED, route, i).speed;
    const s = due(i) + ahead(blocker.vehicle.half.l, speed) + speed * SIM_DT;
    const p = lanePose(lane, s);
    Object.assign(blocker.vehicle, { route, index: 0, s, v: 0, aside: 0, blocked: 0, panic: { kind: "stop", left: 60 }, damage: 0, guest: true });
    blocker.position = blocker.prevPosition = { x: p.x, y: blocker.position.y, z: p.z };
    blocker.yaw = blocker.prevYaw = p.yaw;
    const side = lanePose(lane, due(i), 25);
    teleportPlayer(sim, ground(side.x, side.z), Math.atan2(side.tz, -side.tx));
    let first: number | null = null;
    let came = false;
    for (let k = 0; k < 2 / SIM_DT && first === null; k++) {
      sim.step();
      came ||= vehicles(sim).some((x) => x.vehicle.route === route && x !== blocker);
      for (const v of vehicles(sim)) if (v !== blocker && v.id !== id) sim.world.remove(v);
      const v = vehicles(sim).find((x) => x.id === id);
      if (v) first = v.vehicle.s > blocker.vehicle.s ? Infinity : blocker.vehicle.s - v.vehicle.s - v.vehicle.half.l - blocker.vehicle.half.l - (S0 + stopWay(v.vehicle.v, BRAKE));
    }
    // Not at all while its timetable runs on behind the car standing (before ADR-0133 P2b2 it came in at once, well within it), or only past it.
    expect(first === null || first > -0.1, `appeared ${first?.toFixed(1)} m within its stopping way`).toBe(true);
    // Farther back than it could stop it comes in at once, behind the car standing (not its whole way's worth held back).
    if (behind) expect(first !== null && first < 1e6, "it came in behind the car standing").toBe(true);
    expect(came, "the lane's cars came in round her").toBe(true);
    expect(sim.world.has(blocker)).toBe(true);
    expect(blocker.vehicle.v).toBe(0);
  });
});

/*
 * A wreck by the place another comes in at (ADR-0130 §3, G-2036): stood across from its own, oncoming lane into the side
 * margin of the other's way, as it was hit going round something. No rule of the vehicle ahead reads it (it faces the
 * other way) nor of lanes and bodies (they pass 0.3 m apart): only the wrecks' own check keeps the place empty. She
 * comes to the street at once and looks at the wreck, so it stays and the street round it fills in the same step.
 */
describe("appearing by a wreck of the oncoming lane (ADR-0130 §3)", () => {
  const mine = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith("Zesłańców Sybiru#krakowskie-0-0.7:f"));
  const theirs = TRAFFIC_ROWS.findIndex((r) => r.id.endsWith("Zesłańców Sybiru#krakowskie-0-0.7:b"));

  /** Does the lane's car between 250 and 330 m come in with a wreck of the lane beside `ahead` m further on, their sides `apart` m from each other? */
  const comesIn = (ahead: number, apart: number): boolean => {
    const sim = Simulation.create({ seed: SEED, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    const [way, beside] = [TRAFFIC_ROUTES[mine]!, TRAFFIC_ROUTES[theirs]!];
    const due = (i: number) => timetable(vehiclePlan(SEED, mine, i), sim.clock).s;
    const i = Array.from({ length: vehicleCount(SEED, mine, "high", sim.clock) }, (_, k) => k).find((k) => due(k) > 250 && due(k) < 330)!;
    expect(i, "a car of the lane between 250 and 330 m").toBeDefined();
    const wreck = vehicles(sim).find((v) => !v.vehicle.patrol && v.vehicle.route !== mine)!;
    expect(wreck, "a vehicle to wreck").toBeDefined();
    for (const v of vehicles(sim)) if (v !== wreck) sim.world.remove(v);
    // Along and across as the car coming in has it ahead of it.
    const from = lanePose(way, due(i));
    const off = (s: number, aside = 0) => {
      const p = lanePose(beside, s, aside);
      const [dx, dz] = [p.x - from.x, p.z - from.z];
      return { fwd: dx * from.tx + dz * from.tz, side: Math.abs(dx * from.tz - dz * from.tx) };
    };
    const least = (n: number, of: (k: number) => number): number => Array.from({ length: n }, (_, k) => k).reduce((a, b) => (of(b) < of(a) ? b : a));
    const s = least(beside.length * 4, (k) => Math.abs(off(k / 4).fwd - ahead) + off(k / 4).side) / 4;
    const side = halfSize(vehiclePlan(SEED, mine, i).model).w + wreck.vehicle.half.w + apart;
    const aside = least(400, (k) => Math.abs(off(s, k / 100 - 2).side - side)) / 100 - 2;
    expect(off(s, aside).side, "the wreck's side").toBeCloseTo(side, 1);
    const p = lanePose(beside, s, aside);
    Object.assign(wreck.vehicle, { route: theirs, index: 0, s, v: 0, aside, blocked: 0, panic: null, damage: 1, guest: false });
    wreck.position = wreck.prevPosition = { x: p.x, y: wreck.position.y, z: p.z };
    wreck.yaw = wreck.prevYaw = p.yaw;
    const her = lanePose(way, due(i), 15);
    teleportPlayer(sim, ground(her.x, her.z), Math.atan2(p.x - her.x, p.z - her.z));
    sim.step();
    expect(sim.world.has(wreck), "the wreck in her sight stands").toBe(true);
    return vehicles(sim).some((v) => v.id === vehicleId(mine, i));
  };

  it.each([
    ["beside the place", 3, 0.3, false],
    ["within its stopping way", 12.5, 0.3, false],
    ["past its stopping way", 15, 0.3, true],
    ["further off its side than the margin (0.35 m)", 3, 0.45, true],
  ] as const)("%s: comes in or not", (_, ahead, apart, comes) => {
    expect(comesIn(ahead, apart)).toBe(comes);
  });
});
