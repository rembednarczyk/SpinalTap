/**
 * `ledge`: the verifier's probe v1644 (`v1644-land.probe.test.ts`, land). A car dropped from 1.5 m and 3 m on level
 * ground, and driven off a ledge 1.5 m down at 10 m/s and 3 m down at 15 m/s, 7 models (the trolleybus too) from 4
 * seeds, 3 s at throttle 0.3: the fastest fall (vy), once landed the fastest rise (vy up, the bounce) and the highest
 * the body rose over the ground, the lowest up and whether it overturned.
 */
import { type Case, DT, FLAT, type Family, type Headline, type Metric, type Row, axes, round, startCar, stateHash } from "../family.ts";
import type { CarGround, SimModules, VehicleModel } from "../sim-modules.ts";
import { ledgeGround } from "./save.ts";

interface LedgeCase extends Case {
  readonly scene: string;
  readonly model: VehicleModel;
  readonly seed: number;
}

interface Scene {
  readonly ground: CarGround;
  readonly speed: number;
  readonly y0: number;
}

const SCENES: Readonly<Record<string, Scene>> = {
  "drop1.5": { ground: FLAT, speed: 0, y0: 1.5 },
  drop3: { ground: FLAT, speed: 0, y0: 3 },
  "ledge1.5@10": { ground: ledgeGround(1.5), speed: 10, y0: 0 },
  "ledge3@15": { ground: ledgeGround(3), speed: 15, y0: 0 },
};
const MODELS: readonly VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun", "trolleybus"];
const SEEDS = [
  [0, 0],
  [0.013, 0.02],
  [-0.021, -0.011],
  [0.15, 0.1],
] as const;
const SECONDS = 3;
const INPUT = { throttle: 0.3, brake: 0, steer: 0, handbrake: false } as const;
/** Overturned: the car's up below this. */
const OVER = 0.5;

const cases = (quick: boolean): LedgeCase[] =>
  Object.keys(SCENES).flatMap((scene) => MODELS.flatMap((model) => (quick ? SEEDS.slice(0, 2) : SEEDS).map((_, seed) => ({ key: `${scene} ${model} s${seed}`, scene, model, seed }))));

const run = (m: SimModules, c: LedgeCase): Row => {
  const s = SCENES[c.scene]!;
  const [dx, yaw] = SEEDS[c.seed]!;
  const car = startCar(m, c.model, dx, yaw, s.speed, s.y0);
  let landed = false;
  let minVy = 0;
  let upAfter = -Infinity;
  let highAfter = -Infinity;
  let minUp = 1;
  for (let i = 0; i < SECONDS * 60; i++) {
    m.step.driveCar(car, INPUT, s.ground, DT);
    const vy = car.vel.y;
    minVy = Math.min(minVy, vy);
    // Landed: a wheel on the ground after a fall faster than 2 m/s, the fall all but stopped.
    if (!landed && car.wheels.some((w) => w.contact) && i > 0 && vy > -0.5 && minVy < -2) landed = true;
    if (landed) {
      upAfter = Math.max(upAfter, vy);
      highAfter = Math.max(highAfter, car.pos.y - s.ground.heightAt(car.pos.x, car.pos.z, car.pos.y));
    }
    minUp = Math.min(minUp, axes(m, car).up);
  }
  const v = { scene: c.scene, minVy: round(minVy, 4), upAfter: landed ? round(upAfter, 4) : null, highAfter: landed ? round(highAfter, 4) : null, minUp: round(minUp, 4) };
  return { key: c.key, v, hash: stateHash(car) };
};

/** Per scene one line: the fastest fall, the bounce (vy up once landed), the highest over the ground once landed, overturns, runs never landed. */
const summary = (rows: readonly Row[]): Metric[] =>
  Object.keys(SCENES).flatMap((scene) => {
    const rs = rows.filter((r) => r.v.scene === scene);
    if (rs.length === 0) return [];
    const max = (k: string) => Math.max(...rs.map((r) => (typeof r.v[k] === "number" ? (r.v[k] as number) : -Infinity)));
    const parts = [Math.min(...rs.map((r) => r.v.minVy as number)), max("upAfter"), max("highAfter"), rs.filter((r) => (r.v.minUp as number) < OVER).length, rs.filter((r) => r.v.upAfter === null).length];
    return [{ label: `${scene}: spadek vy / odbicie vy / wys. / wywrotki / bez lądowania`, value: parts.join(" / ") }];
  });

/** The rows' rounding (4 digits) and then some: a bounce or a height larger by less is not worse. */
const ROUNDING = 1e-3;

/** Over all the scenes: overturns, runs never landed, the largest bounce (vy up once landed) and height once landed. */
const headline = (rows: readonly Row[]): Headline[] => {
  const max = (k: string) => Math.max(0, ...rows.map((r) => (typeof r.v[k] === "number" ? (r.v[k] as number) : 0)));
  return [
    { label: "wywrotki po zrzucie i zjeździe", value: rows.filter((r) => (r.v.minUp as number) < OVER).length },
    { label: "przebiegi bez lądowania", value: rows.filter((r) => r.v.upAfter === null).length },
    { label: "największe odbicie vy po lądowaniu (m/s)", value: max("upAfter"), tol: ROUNDING },
    { label: "największa wysokość po lądowaniu (m)", value: max("highAfter"), tol: ROUNDING },
  ];
};

export const ledgeFamily: Family<LedgeCase> = {
  name: "ledge",
  cases,
  run,
  summary,
  headline,
  outcome: (r) => ((r.v.minUp as number) < OVER ? "wywrotka" : r.v.upAfter === null ? "bez lądowania" : "–"),
  shown: ["upAfter", "highAfter", "minUp"],
};
