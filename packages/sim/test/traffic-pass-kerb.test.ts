import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { onRoad } from "../src/content/lublin/roads";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { CIVIL } from "../src/world/driver-profile";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * Going round the player standing in its lane, a street car keeps to the carriageway and to a way round nobody comes along,
 * as round a wreck (G-1857; art. 23 ust. 1 pkt 2 PoRD, ADR-0133 P2b2); where it has no such way it waits in its lane. On
 * Radziwiłłowska's straight two-way stretch (its kerb 1.6–1.8 m right of the lane's middle, the oncoming lane on its left),
 * one car alone on the street driving its lane's pace (a guest: no timetable to hurry after), and one oncoming.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** Rules of `traffic-yield.ts`, `traffic-drive.ts`, `traffic-wrecks.ts` and `traffic-headway.ts` the way round is read against. */
const PASS_ROOM = 1;
const PASS_LEAST = 0.5;
const BODY = 0.38;
const KERB = 0.2;
const MAX_ASIDE = 2.8;
const ROUND_MAX = 3.5;
/** A home zone's 20 km/h (m/s): how fast it goes by her closer than `PASS_ROOM` (`creepBy`, `traffic-headway.ts`). */
const CREEP = 20 / 3.6;

const SEED = 1;
const route = TRAFFIC_ROWS.findIndex((r) => r.id === "Radziwiłłowska#krakowskie-0-1.2:f");
const back = TRAFFIC_ROWS.findIndex((r) => r.id === "Radziwiłłowska#krakowskie-0-1.2:b");
const lane = TRAFFIC_ROUTES[route]!;
const oncoming = TRAFFIC_ROUTES[back]!;
/** Where she stands along the lane (m): its straight stretch. */
const AT = 200;

/**
 * Lubartowska's straight stretch (60–100 m along its lane): the carriageway's edge 2.699 m right of the lane's middle all
 * the way (to a millimetre), so where the way round on her right reaches the kerb is read to a few centimetres.
 */
const LUBARTOWSKA = TRAFFIC_ROWS.findIndex((r) => r.id === "Lubartowska#podzamcze-0-0.0:0>Lubartowska#podzamcze-0-1.8:f");
const EDGE = 2.699;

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

const put = (v: V, r: number, s: number, speed: number): void => {
  const p = lanePose(TRAFFIC_ROUTES[r]!, s);
  // Index 0: a lane's first vehicle drives it at every hour, so out of her sight it is not taken off as one past the hour's count.
  Object.assign(v.vehicle, { route: r, index: 0, s, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, guest: true, driver: CIVIL });
  v.position = v.prevPosition = { x: p.x, y: v.position.y, z: p.z };
  v.yaw = v.prevYaw = p.yaw;
};

/** A car 40 m behind her at 8 m/s on lane `r`, the player `at` m along it `across` m right of its middle (or as far as the car's size puts her). */
const scene = (across: number | ((f: V) => number), r = route, at = AT) => {
  const sim = street();
  const on = TRAFFIC_ROUTES[r]!;
  const near = lanePose(on, at, 9);
  teleportPlayer(sim, ground(near.x, near.z), near.yaw + Math.PI);
  let found: V[] = [];
  for (let i = 0; i < 30 / SIM_DT && found.length < 2; i++) {
    sim.step();
    found = vehicles(sim).filter((v) => !v.vehicle.patrol);
  }
  const [f, other] = found;
  expect(other, "two cars of the street to drive").toBeDefined();
  put(f!, r, at - 40, 8);
  const her = lanePose(on, at, typeof across === "number" ? across : across(f!));
  teleportPlayer(sim, ground(her.x, her.z), her.yaw + Math.PI);
  const keep = new Set<V>([f!]);
  const step = (): void => {
    sim.step();
    for (const v of vehicles(sim)) if (!keep.has(v)) sim.world.remove(v);
  };
  return { sim, f: f!, other: other!, keep, step };
};

/** Points of its outer side (every 0.5 m along it) off the carriageway. */
const offRoad = (f: V): number => {
  const [tx, tz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  const lat = Math.sign(f.vehicle.aside) * f.vehicle.half.w;
  let n = 0;
  for (let a = -f.vehicle.half.l; a <= f.vehicle.half.l; a += 0.5) if (!onRoad(f.position.x + tx * a + tz * lat, f.position.z + tz * a - tx * lat)) n++;
  return n;
};

/** Is the way round her at `aside` m off the lane's middle on the carriageway, its outer side `KERB` short of the kerb? */
const roadRound = (f: V, aside: number): boolean => {
  for (let s = AT - 8; s <= AT + 8; s += 1) {
    const p = lanePose(lane, s, aside + Math.sign(aside) * (f.vehicle.half.w + KERB));
    if (!onRoad(p.x, p.z)) return false;
  }
  return true;
};

describe("going round the player only where the carriageway has room and nobody comes (G-1857, art. 23 ust. 1 pkt 2 PoRD)", () => {
  it("with her left of its lane's middle and the kerb close on its right it goes round her on her left, on the carriageway", () => {
    const { f, step } = scene(-0.3);
    const width = f.vehicle.half.w + BODY;
    // Round her on her right it would drive with its outer side off the carriageway, leaving her 1 m or half a metre.
    expect(roadRound(f, -0.3 + width + PASS_ROOM)).toBe(false);
    expect(roadRound(f, -0.3 + width + PASS_LEAST)).toBe(false);
    expect(roadRound(f, -0.3 - width - PASS_ROOM)).toBe(true);
    let [right, left, off, out] = [0, 0, 0, NaN];
    for (let i = 0; i < 15 / SIM_DT; i++) {
      step();
      [right, left] = [Math.max(right, f.vehicle.aside), Math.min(left, f.vehicle.aside)];
      off = Math.max(off, offRoad(f));
      if (Number.isNaN(out) && f.vehicle.aside < -0.05) out = f.vehicle.blocked;
    }
    // It stepped out once held up behind her past the time it waits (`PASS_AFTER`, 2.5 s), not sooner.
    expect(out).toBeGreaterThan(2.4);
    // Before G-1857 it went round her 2.0 m to the right, its side over the kerb; now on her left, into the free oncoming lane.
    expect(right).toBeLessThan(0.05);
    expect(off).toBe(0);
    expect(left).toBeLessThan(-0.3 - width - PASS_ROOM + 0.1);
    expect(f.vehicle.s).toBeGreaterThan(AT);
  });

  it("with her right of its middle it goes round her on its left, in the oncoming lane, once the oncoming car is by", () => {
    const { sim, f, other, keep, step } = scene(0.3);
    const width = f.vehicle.half.w + BODY;
    expect(roadRound(f, 0.3 - width - PASS_ROOM)).toBe(true);
    // An oncoming car 120 m ahead of it at its lane's pace, by it as it would step out round her.
    const ahead = lanePose(lane, AT + 80);
    let level = 0;
    for (let s = 0, best = Infinity; s < oncoming.length; s += 0.5) {
      const p = lanePose(oncoming, s);
      const d = Math.hypot(p.x - ahead.x, p.z - ahead.z);
      if (d < best) [best, level] = [d, s];
    }
    put(other, back, level, 8);
    keep.add(other);
    const fwdOf = () => (other.position.x - f.position.x) * Math.sin(f.yaw) + (other.position.z - f.position.z) * Math.cos(f.yaw);
    let [aside, outWith, held] = [0, NaN, false];
    for (let i = 0; i < 18 / SIM_DT; i++) {
      step();
      // Held past the time it waits (2.5 s) with the oncoming car still ahead of it, within its 6 s drive.
      if (f.vehicle.blocked > 2.6 && fwdOf() > 0 && fwdOf() < 50) held = true;
      if (Number.isNaN(outWith) && f.vehicle.aside < -0.3) outWith = fwdOf();
      aside = Math.min(aside, f.vehicle.aside);
    }
    expect(sim.world.has(other), "the oncoming car drove on").toBe(true);
    expect(held, "the oncoming car came by as it would go round her").toBe(true);
    // It stepped out once the oncoming car was past it (before G-1857 with it still coming), and went round her.
    expect(outWith).toBeLessThan(-(f.vehicle.half.l + other.vehicle.half.l));
    expect(aside).toBeLessThan(-(width + PASS_ROOM - 0.3) + 0.1);
    expect(f.vehicle.s).toBeGreaterThan(AT);
  });

  // Her left of its middle so far that round her on her right, leaving her 1 m, its outer side keeps 5 cm less than `KERB`
  // short of the kerb: it leaves her `PASS_LEAST` instead. With the kerb's room at 0.1 m it left her 1 m; with the least room
  // at 0.25 m it went by her at that.
  it("where 1 m round her leaves it short of the kerb's room by 5 cm it leaves her half a metre, on the carriageway", () => {
    const at = 80;
    const lane80 = TRAFFIC_ROUTES[LUBARTOWSKA]!;
    for (let s = at - 12; s <= at + 12; s += 0.5) {
      const [inside, outside] = [lanePose(lane80, s, EDGE - 0.005), lanePose(lane80, s, EDGE + 0.005)];
      expect(onRoad(inside.x, inside.z) && !onRoad(outside.x, outside.z), `the edge at ${s} m`).toBe(true);
    }
    const across = (f: V) => EDGE + 0.05 - KERB - 2 * f.vehicle.half.w - BODY - PASS_ROOM;
    const { sim, f, step } = scene(across, LUBARTOWSKA, at);
    const r = sim.player()!.body!.radius;
    const room: number[] = [];
    let off = 0;
    for (let i = 0; i < 15 / SIM_DT; i++) {
      step();
      off = Math.max(off, offRoad(f));
      const p = sim.player()!.position;
      const [tx, tz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      const [dx, dz] = [p.x - f.position.x, p.z - f.position.z];
      if (Math.abs(dx * tx + dz * tz) < f.vehicle.half.l + r) room.push(Math.abs(dx * tz - dz * tx) - f.vehicle.half.w - r);
    }
    expect(room.length, "it went past her").toBeGreaterThan(0);
    expect(Math.min(...room)).toBeGreaterThan(PASS_LEAST - 0.1);
    expect(Math.max(...room)).toBeLessThan(PASS_LEAST + BODY - r + 0.1);
    expect(off).toBe(0);
  });
  // Her 1 m left of its middle: 1 m round her on her left would take it 3.3 m off its lane's middle, past the most it goes
  // aside (`MAX_ASIDE`, 2.8 m); it goes round her there, leaving her what is left over half a metre.
  it("never more than 2.8 m off its lane's middle, leaving her less than 1 m but no less than half a metre", () => {
    const { f, step } = scene(-1);
    const width = f.vehicle.half.w + BODY;
    expect(-1 - width - PASS_ROOM).toBeLessThan(-MAX_ASIDE - 0.3);
    let [left, off] = [0, 0];
    for (let i = 0; i < 15 / SIM_DT; i++) {
      step();
      left = Math.min(left, f.vehicle.aside);
      off = Math.max(off, offRoad(f));
    }
    expect(left).toBeGreaterThan(-MAX_ASIDE - 0.01);
    expect(left).toBeLessThan(-1 - width - PASS_LEAST + 0.01);
    expect(off).toBe(0);
    expect(f.vehicle.s).toBeGreaterThan(AT);
  });
  // Stepping out it has gone 0.2 m toward the kerb, less than the 0.3 m that commits it to a side (`COMMITTED`): it still
  // takes the side with the carriageway, on her left, and does not go on round her right with its side over the kerb.
  it("0.2 m toward the kerb as it steps out it is not yet bound to that side and goes round her on her left", () => {
    const { f, step } = scene(-0.3);
    for (let i = 0; i < 15 / SIM_DT && f.vehicle.blocked <= 2.4; i++) step();
    expect(f.vehicle.blocked).toBeGreaterThan(2.4);
    f.vehicle.aside = 0.2;
    let [right, left, off] = [0.2, 0, 0];
    for (let i = 0; i < 15 / SIM_DT; i++) {
      step();
      [right, left] = [Math.max(right, f.vehicle.aside), Math.min(left, f.vehicle.aside)];
      off = Math.max(off, offRoad(f));
    }
    expect(right).toBeLessThan(0.2 + 1e-9);
    expect(left).toBeLessThan(-0.3 - f.vehicle.half.w - BODY - PASS_ROOM + 0.1);
    expect(off).toBe(0);
  });
  // A wreck 0.9 m left of its lane's middle: 1 m round it on its left is 3.7 m off the lane's middle, past the furthest it goes
  // round a wreck (`ROUND_MAX`, 3.5 m, `traffic-wrecks.ts`), though the carriageway has room there; on its right the kerb.
  it("round a wreck it goes no further than 3.5 m off its lane's middle: past that it waits behind it", () => {
    const { sim, f, other, keep, step } = scene(9);
    const clear = f.vehicle.half.w + other.vehicle.half.w + PASS_ROOM;
    const lat = -(ROUND_MAX + 0.2) + clear;
    put(other, route, AT, 0);
    const p = lanePose(lane, AT, lat);
    other.position = other.prevPosition = { x: p.x, y: other.position.y, z: p.z };
    Object.assign(other.vehicle, { damage: 1, aside: lat });
    keep.add(other);
    // She watches it from the pavement 15 m on (out of her sight a wreck goes, ADR-0130 §3).
    const her = lanePose(lane, AT + 15, 9);
    teleportPlayer(sim, ground(her.x, her.z), her.yaw + Math.PI);
    expect(roadRound(f, lat - clear)).toBe(true);
    expect(roadRound(f, lat + clear)).toBe(false);
    let left = 0;
    for (let i = 0; i < 12 / SIM_DT; i++) {
      step();
      left = Math.min(left, f.vehicle.aside);
    }
    expect(sim.world.has(other), "the wreck in her sight stands").toBe(true);
    expect(left).toBeGreaterThan(-ROUND_MAX);
    expect(f.vehicle.s).toBeLessThan(AT);
  });
  // Already going round her at 8 m/s, 6 m behind level with her, `room` m off her right side (1 m does not fit before the kerb
  // with her as in the test above, 0.5 m does; 0.6 m further left of the lane's middle it does): its speed level with her.
  const creeping = (room: number, further: number) => {
    const at = 80;
    const lane80 = TRAFFIC_ROUTES[LUBARTOWSKA]!;
    const across = (f: V) => EDGE + 0.05 - KERB - 2 * f.vehicle.half.w - BODY - PASS_ROOM - further;
    const { sim, f, step } = scene(across, LUBARTOWSKA, at);
    const her = across(f);
    const aside = her + f.vehicle.half.w + BODY + room;
    const s = at - 2 * f.vehicle.half.l - 6;
    put(f, LUBARTOWSKA, s, 8);
    const p = lanePose(lane80, s, aside);
    f.position = f.prevPosition = { x: p.x, y: f.position.y, z: p.z };
    Object.assign(f.vehicle, { aside, blocked: 10 });
    const level: number[] = [];
    let least = Infinity; // the room it leaves her level with her (m)
    for (let i = 0; i < 4 / SIM_DT; i++) {
      step();
      const q = sim.player()!.position;
      const fwd = (q.x - f.position.x) * Math.sin(f.yaw) + (q.z - f.position.z) * Math.cos(f.yaw);
      if (Math.abs(fwd) >= f.vehicle.half.l) continue;
      level.push(f.vehicle.v);
      least = Math.min(least, f.vehicle.aside - her - f.vehicle.half.w - BODY);
    }
    expect(level.length, "it came level with her").toBeGreaterThan(0);
    return { level, least };
  };

  // G-1857 after the night's review: half a metre round her it went by at the lane's pace; under 1 m now at 20 km/h.
  it("going round her 0.6 m off she gets, it goes by her at 20 km/h", () => {
    const { level, least } = creeping(0.6, 0);
    expect(least).toBeLessThan(PASS_ROOM - 0.1);
    expect(Math.max(...level)).toBeLessThan(CREEP + 0.05);
    expect(Math.min(...level)).toBeGreaterThan(CREEP - 0.3);
  });

  it("going round her 1.1 m off (1 m where it has room) it goes by her at its pace", () => {
    const { level, least } = creeping(1.1, 0.6);
    expect(least).toBeGreaterThan(PASS_ROOM - 0.02);
    expect(Math.min(...level)).toBeGreaterThan(CREEP + 1);
  });
});
