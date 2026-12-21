import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { lanePose, timetable, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * Going round the player standing in its lane a street car leaves her 1 m (art. 24 ust. 2 PoRD by analogy, ADR-0133 P2b),
 * and past her, or with her far ahead beside its way, it comes back to the middle of its lane: whether she is beside its way
 * is read within its reach, not its reaction's way on (G-1850). On Aleja Solidarności's straight lane (no turns over its
 * 805 m), one car alone on the street, 20 m behind its timetable (it hurries after it, to the limit).
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** Rules of `traffic-system.ts` the room is read against. */
const PASS_ROOM = 1;
const BODY = 0.38;
const SIDE_MARGIN = 0.35;
const BRAKE = 6;
const T = 1;
const BACK_RATE = 0.6;

const SEED = 1;
const LANE = "Aleja Solidarności#podzamcze-0-0.1:0";
const route = TRAFFIC_ROWS.findIndex((r) => r.id === LANE);
const lane = TRAFFIC_ROUTES[route]!;

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

let made: Simulation | null = null;
const street = (): Simulation => {
  if (made) return made;
  const sim = Simulation.create({ seed: SEED, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  return (made = sim);
};

/** A car of the lane put 20 m behind its timetable (between 150 and 200 m) at `speed`, `aside` off its middle; `step` keeps it alone. */
const alone = (speed: number, aside = 0) => {
  const sim = street();
  const her = lanePose(lane, 175, 9);
  teleportPlayer(sim, ground(her.x, her.z), her.yaw);
  const due = (v: V) => timetable(vehiclePlan(SEED, route, v.vehicle.index), sim.clock).s;
  let f: V | undefined;
  for (let i = 0; i < 30 / SIM_DT && !f; i++) {
    sim.step();
    f = vehicles(sim).find((v) => v.vehicle.route === route && !v.vehicle.patrol && due(v) > 150 && due(v) < 200);
  }
  expect(f, "a car of the lane on its timetable at 150–200 m").toBeDefined();
  const s = due(f!) - 20;
  const p = lanePose(lane, s, aside);
  Object.assign(f!.vehicle, { route, s, v: speed, aside, blocked: 0, panic: null, damage: 0, guest: false });
  f!.position = f!.prevPosition = { x: p.x, y: f!.position.y, z: p.z };
  f!.yaw = f!.prevYaw = p.yaw;
  const step = (): void => {
    sim.step();
    for (const v of vehicles(sim)) if (v !== f) sim.world.remove(v);
  };
  return { sim, f: f!, step };
};

/** Where the player is off the car's middle: ahead along its heading and across to its right (m). */
const placeOf = (sim: Simulation, f: V): { fwd: number; lat: number } => {
  const p = sim.player()!.position;
  const [tx, tz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  const [dx, dz] = [p.x - f.position.x, p.z - f.position.z];
  return { fwd: dx * tx + dz * tz, lat: dx * tz - dz * tx };
};

/** The player `ahead` m on along the lane from the car's place, `across` m off the lane's middle (her back to it). */
const herAhead = (sim: Simulation, f: V, ahead: number, across: number): void => {
  const p = lanePose(lane, f.vehicle.s + ahead, across);
  teleportPlayer(sim, ground(p.x, p.z), p.yaw);
};

/** How far a car at `v` m/s looks ahead (`reachOf`): its length, a margin and its braking way. */
const reachOf = (f: V, v: number): number => f.vehicle.half.l + 4 + (v * v) / (2 * BRAKE);

describe("going round the player and back to its lane's middle (ADR-0133 P2b, art. 24 ust. 2 PoRD, G-1850)", () => {
  it("going round her standing in its lane it leaves 1 m between its side and her body", () => {
    const { sim, f, step } = alone(8);
    herAhead(sim, f, 40, 0);
    const r = sim.player()!.body!.radius;
    const room: number[] = [];
    for (let i = 0; i < 15 / SIM_DT && placeOf(sim, f).fwd > -f.vehicle.half.l - r; i++) {
      step();
      const at = placeOf(sim, f);
      if (Math.abs(at.fwd) < f.vehicle.half.l + r) room.push(Math.abs(at.lat) - f.vehicle.half.w - r);
    }
    expect(room.length, "it went past her").toBeGreaterThan(0);
    // Its side 1 m off her body all the way past: at 0.5 m it went by at 0.5 (`PASS_ROOM` before ADR-0133 P2b).
    expect(Math.min(...room)).toBeGreaterThan(PASS_ROOM - 0.1);
    expect(Math.max(...room)).toBeLessThan(PASS_ROOM + BODY - r + 0.1);
  });

  // Off its lane's middle 1 m to her side, she 0.3 m inside the room it passes her by: beside its way, she holds it there;
  // 0.3 m back towards its middle it is clear of her.
  const offset = (f: V) => 1 + f.vehicle.half.w + BODY + PASS_ROOM + SIDE_MARGIN - 0.3;

  it.each([
    ["half a metre inside its reach: it keeps off its middle", -0.5, true],
    ["half a metre past its reach: it comes back to its middle", 0.5, false],
  ] as const)("with her beside its way %s", (_, by, held) => {
    const { sim, f, step } = alone(13.5, 1);
    const ahead = reachOf(f, 13.5) + by;
    herAhead(sim, f, ahead, offset(f));
    const at = placeOf(sim, f);
    expect(at.fwd).toBeCloseTo(ahead, 1);
    expect(Math.abs(at.lat)).toBeGreaterThan(f.vehicle.half.w + BODY + SIDE_MARGIN);
    expect(Math.abs(at.lat)).toBeLessThan(f.vehicle.half.w + BODY + PASS_ROOM + SIDE_MARGIN);
    step();
    if (held) expect(f.vehicle.aside).toBe(1);
    else expect(f.vehicle.aside).toBeLessThan(1 - BACK_RATE * SIM_DT * 0.5);
  });

  // Beside its way is within its width, her body, the room it passes her by and its margin (`lookAhead`): 0.1 m inside, 0.1 m out.
  it.each([
    ["0.1 m inside the room it passes her by: it keeps off its middle", -0.1, true],
    ["0.1 m outside it: it comes back to its middle", 0.1, false],
  ] as const)("with her well within its reach and %s", (_, by, held) => {
    const { sim, f, step } = alone(13.5, 1);
    herAhead(sim, f, reachOf(f, 13.5) - 3, 1 + f.vehicle.half.w + BODY + PASS_ROOM + SIDE_MARGIN + by);
    step();
    if (held) expect(f.vehicle.aside).toBe(1);
    else expect(f.vehicle.aside).toBeLessThan(1 - BACK_RATE * SIM_DT * 0.5);
  });

  it("with her beside its way its reaction's way past its reach it is back on its middle in 2 s (over 4 s with her read that far)", () => {
    const { sim, f, step } = alone(13.5, 1);
    herAhead(sim, f, reachOf(f, 13.5) + 13.5 * T - 0.5, offset(f));
    let back = Infinity;
    for (let i = 0; i < 6 / SIM_DT && back === Infinity; i++) {
      step();
      if (Math.abs(f.vehicle.aside) < 0.05) back = (i + 1) * SIM_DT;
    }
    // 1 m at `BACK_RATE` (0.6 m/s) is 1.67 s.
    expect(back).toBeLessThan(2);
  });
});
