/**
 * `roof`: a car let down on its roof across an edge and turned back onto its wheels (`righting*`; the verifiers'
 * probes v1681b and v1703, G-1269, G-1271). Across a ditch 0.4 × 1 m, a bank 0.4 × 1 m and 0.8 × 2 m, a kerb 0.3 m
 * and a 30% slope down from level, the edge at 7 places along it (under its rear, its middle, its front), both ways across, 6 models,
 * its driver on the brake and the handbrake for 14 s: how many times it is turned, and whether it stands at the end.
 * More than one turn means the spot it was set down on did not hold it.
 */
import { type Case, CARS, DT, type Family, type Headline, type Row, axes, round, stateHash } from "../family.ts";
import type { CarGround, SimModules, VehicleModel } from "../sim-modules.ts";

interface RoofCase extends Case {
  readonly model: VehicleModel;
  readonly ground: string;
  readonly edge: number;
  readonly way: number;
}

/** The grounds by name: the edge's place `e` along x, the car lying across them along x. */
const GROUNDS: Readonly<Record<string, (e: number) => CarGround>> = {
  "ditch0.4x1": (e) => ({ heightAt: (x) => (x >= e && x < e + 1 ? -0.4 : 0) }),
  "bank0.4x1": (e) => ({ heightAt: (x) => (x >= e && x < e + 1 ? 0.4 : 0) }),
  "bank0.8x2": (e) => ({ heightAt: (x) => (x >= e && x < e + 2 ? 0.8 : 0) }),
  "kerb0.3": (e) => ({ heightAt: (x) => (x >= e ? 0.3 : 0) }),
  "slope30": (e) => ({ heightAt: (x) => -0.3 * Math.max(0, x - e) }),
};
const EDGES = [-1.2, -0.6, -0.3, 0, 0.3, 0.6, 1.2];
const QUICK_EDGES = [-0.3, 0, 0.6];
const SECONDS = 14;
const HELD = { throttle: 0, brake: 1, steer: 0, handbrake: true } as const;
/** Standing at the end: its up past this. */
const STANDS = 0.9;

const cases = (quick: boolean): RoofCase[] =>
  (quick ? CARS.slice(0, 3) : CARS).flatMap((model) =>
    Object.keys(GROUNDS).flatMap((ground) =>
      [1, -1].flatMap((way) => (quick ? QUICK_EDGES : EDGES).map((edge) => ({ key: `${ground} ${model} ${way > 0 ? "+" : "-"}@${edge}`, model, ground, edge, way }))),
    ),
  );

const run = (m: SimModules, c: RoofCase): Row => {
  const g = GROUNDS[c.ground]!(c.edge);
  const spec = m.core.vehicleSpec(c.model);
  const yaw = (c.way * Math.PI) / 2;
  const car = m.state.newCar(c.model, 0, 2.3, 0, yaw);
  car.q = m.frame.qmul(m.frame.fromYaw(yaw), { w: 0, x: 0, y: 0, z: 1 });
  for (const w of car.wheels) w.compression = m.body.staticSag(spec);
  let turns = 0;
  let first = -1;
  for (let i = 0; i < SECONDS * 60; i++) {
    const turning = car.righting !== undefined;
    m.step.driveCar(car, HELD, g, DT);
    if (!turning && car.righting) [turns, first] = [turns + 1, first < 0 ? i : first];
  }
  const v = { turns, first, endUp: round(axes(m, car).up, 3), dist: round(Math.hypot(car.pos.x, car.pos.z), 3) };
  return { key: c.key, v, hash: stateHash(car) };
};

/** The verdict's numbers (`Family.headline`, lower better). */
const headline = (rows: readonly Row[]): Headline[] => [
  { label: "przebiegi z więcej niż jednym obrotem", value: rows.filter((r) => (r.v.turns as number) > 1).length },
  { label: "przebiegi bez obrotu", value: rows.filter((r) => r.v.turns === 0).length },
  { label: "przebiegi nie na kołach na końcu (up < 0,9)", value: rows.filter((r) => (r.v.endUp as number) < STANDS).length },
];

export const roofFamily: Family<RoofCase> = {
  name: "roof",
  cases,
  run,
  summary: (rows) => [...headline(rows), { label: "obroty na koła (razem)", value: rows.reduce((a, r) => a + (r.v.turns as number), 0) }],
  headline,
  outcome: (r) => ((r.v.endUp as number) < STANDS ? "nie stoi" : (r.v.turns as number) > 1 ? "obroty > 1" : "–"),
  shown: ["turns", "first", "dist"],
};
