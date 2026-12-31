import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { WRECK_RULES } from "../src/systems/traffic-yield";
import { roundPlayer } from "../src/systems/traffic-wrecks";
import { CIVIL } from "../src/world/driver-profile";
import { halfSize, lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A delivery van going round the player on a pedestrian street reads what stands there (G-2285): between the planters and the
 * bollards it waits for her, where the street is free it goes round.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
const HALF = halfSize("delivery");

let base: SaveSnapshot | null = null;
const at8 = (): SaveSnapshot => {
  if (base) return base;
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  sim.enqueue({ type: "wait", minutes: (hm(8) - Math.floor((sim.clock.seconds % 86400) / 60) + 1440) % 1440 });
  sim.step();
  return (base = sim.snapshot(null, "t", "") as SaveSnapshot);
};

/** The street at 8:00 with one van on it, alone, standing at `s` of its lane held up by the player `ahead` m before it, `off` m to its right. */
const stood = (lane: number, s: number, ahead: number, off: number, blocked = 3): { sim: Simulation; van: V } => {
  const sim = Simulation.fromSnapshot(JSON.parse(JSON.stringify(at8())) as SaveSnapshot, undefined, "off", "high");
  const p = lanePose(TRAFFIC_ROUTES[lane]!, s);
  teleportPlayer(sim, ground(p.x, p.z), 0);
  let van: V | undefined;
  for (let k = 0; k < 20 / SIM_DT && !van; k++) {
    sim.step();
    van = [...sim.world].find((e): e is V => e.vehicle !== undefined && !e.vehicle.patrol);
  }
  if (!van) throw new Error("no vehicle to drive");
  const r = TRAFFIC_ROUTES[lane]!;
  const q = lanePose(r, s);
  for (const e of [...sim.world]) if (e.vehicle && e !== van) sim.world.remove(e);
  Object.assign(van.vehicle, { route: lane, index: 0, s, v: 0, aside: 0, blocked, horn: 5, panic: null, damage: 0, guest: true, driver: CIVIL, bend: null, half: HALF });
  van.position = van.prevPosition = ground(q.x, q.z);
  van.yaw = van.prevYaw = q.yaw;
  teleportPlayer(sim, ground(q.x + q.tx * ahead + q.tz * off, q.z + q.tz * ahead - q.tx * off), q.yaw + Math.PI);
  return { sim, van };
};

/** How far aside the van is a few steps on, she standing `off` m to the right of its line 4.5 m before it (m). */
const aside = (id: string, s: number, off: number): number => {
  const { sim, van } = stood(TRAFFIC_ROUTES.findIndex((r) => r.id === id), s, 4.5, off);
  for (let k = 0; k < 6; k++) sim.step();
  return van.vehicle.aside;
};
/** How far aside it is as `aside`, a box `size` m wide standing `at` = [m ahead, m to the right] of its line. */
const asideBy = (id: string, s: number, off: number, [f, r]: readonly [number, number], size: number, blocked = 3): number => {
  const lane = TRAFFIC_ROUTES.findIndex((q) => q.id === id);
  const { sim, van } = stood(lane, s, 4.5, off, blocked);
  const p = lanePose(TRAFFIC_ROUTES[lane]!, s + f, r);
  const y = van.position.y;
  const h = size / 2;
  sim.world.add({ id: 990001, position: { x: p.x, y, z: p.z }, solid: { min: { x: p.x - h, y, z: p.z - h }, max: { x: p.x + h, y: y + 1, z: p.z + h } } } as unknown as Entity);
  for (let k = 0; k < 6; k++) sim.step();
  return van.vehicle.aside;
};
const PODWALE = "Podwale#stare-miasto-1-1.14:d";

it("stands before her meanwhile", () => {
  const { sim, van } = stood(TRAFFIC_ROUTES.findIndex((r) => r.id === PODWALE), 156, 4.5, 0);
  for (let k = 0; k < 2 / SIM_DT; k++) sim.step();
  expect(van.vehicle.s).toBeLessThan(156.1);
});

it("waits for her where what stands on the street leaves no way round, and goes round on the side that is free", () => {
  expect(TRAFFIC_ROUTES.find((r) => r.id === PODWALE)!.use).toBe("deliveries");
  expect(aside(PODWALE, 156, 0)).toBe(0);
  expect(aside(PODWALE, 160, 0.6)).toBe(0);
  expect(aside(PODWALE, 164, 0)).toBeGreaterThan(0.05);
});

const WROBLEWSKIEGO = "Walerego Wróblewskiego#krakowskie-2-0.4:d";
it("goes round her where the street is free, once she has held it up a while", () => {
  expect(aside(WROBLEWSKIEGO, 36, 0.6)).toBeLessThan(-0.05);
  expect(asideBy(WROBLEWSKIEGO, 36, 0.6, [-20, 9], 0.2, 2)).toBe(0);
});


it("a crate on its way round keeps a delivery van in its lane, as far on as it is aside; a street car reads its carriageway alone", () => {
  // 2.2 m to its left: beside it till it is half way back to its line, some 15 m on.
  expect(asideBy(WROBLEWSKIEGO, 36, 0.6, [6, -2.2], 0.4)).toBe(0);
  expect(asideBy(WROBLEWSKIEGO, 36, 0.6, [15, -2.2], 0.4)).toBe(0);
  expect(asideBy(WROBLEWSKIEGO, 36, 0.6, [17, -2.2], 0.4)).toBeLessThan(-0.05);
  expect(asideBy("Aleja Solidarności#podzamcze-0-0.1:0", 60, 0.6, [6, -1.6], 0.4)).toBeLessThan(-0.05);
});

describe("how far aside a van goes round her", () => {
  const RULES = { ...WRECK_RULES, body: 0.38, most: 2.8 };
  const i = TRAFFIC_ROUTES.findIndex((q) => q.id === "Krakowskie Przedmieście#krakowskie-0-0.3:b");
  const r = TRAFFIC_ROUTES[i]!;
  /** The van `off` m aside where the carriageway is wide on both sides, she `by` m to its right 5 m before it. */
  const round = (off: number, by: number, clear: ((to: number, end: number) => boolean) | null): number => {
    const p = lanePose(r, 230, off);
    const at = (f: number, q: number) => ground(p.x + p.tx * f + p.tz * q, p.z + p.tz * f - p.tx * q);
    const van = { id: 9, position: at(0, 0), yaw: p.yaw, vehicle: { route: i, s: 230, v: 0, aside: off, blocked: 3, half: HALF, damage: 0 } } as unknown as V;
    return roundPlayer(van, { id: 1, position: at(5, by) } as unknown as Entity, by, p, new Map([[van.id, van]]), RULES, null, clear);
  };
  const gone = HALF.w + 0.38;

  it("stepped to a side, on along that side where the way is clear, else no further", () => {
    expect(round(0.5, -0.4, () => true)).toBeCloseTo(0.1 + gone + 1, 6);
    expect(round(-0.5, 0.4, () => true)).toBeCloseTo(-0.1 - gone - 1, 6);
    expect(round(0.5, -0.4, () => false)).toBe(0.5);
    // Not yet stepped to one (`COMMITTED`), it waits on its line.
    expect(round(0.31, -0.4, () => false)).toBe(0.31);
    expect(round(0.29, -0.4, () => false)).toBe(0);
    // A street car goes on aside, no way asked for.
    expect(round(0.5, -2.2, null)).toBeCloseTo(-1.7 + gone + 1, 6);
  });

  it("at a metre from her if that is clear, else at half, and none closer", () => {
    expect(round(0.5, -0.4, (to) => to < 0.1 + gone + 0.9)).toBeCloseTo(0.1 + gone + 0.5, 6);
    // The furthest aside it goes leaves her less than half a metre.
    expect(round(0.5, 0.6, () => true)).toBe(0.5);
  });

  it("asks for the way till its tail is past her", () => {
    const ends: number[] = [];
    round(0.5, -0.4, (_, end) => (ends.push(end), true));
    expect(ends).toEqual([expect.closeTo(5 + 0.38 + HALF.l + WRECK_RULES.follow, 6)]);
  });
});
