/**
 * `field`: the field of blocks of G-1209 round 2 and the verifier's probe v1644 (`v1644-field.probe.test.ts`). Blocks
 * 0.3 m high and 0.4 m square on a 1.5 m grid, shifted by 9 offsets under 6 models driven at throttle 0.3 for 18 s:
 * the car's turns back onto its wheels, the largest move of its position in one step (17.74 m on v1644's HEAD: a car
 * thrown across the field), the steps with a push no speed explains (the position moved more than 5 cm off its
 * velocity, G-1225), how deep its floor went into a block (`bodyUnder`), the lowest up and the up at the end.
 */
import { type Case, CARS, DT, type Family, type Headline, type Row, axes, round, stateHash } from "../family.ts";
import type { CarGround, SimModules, VehicleModel } from "../sim-modules.ts";

interface FieldCase extends Case {
  readonly model: VehicleModel;
  readonly ox: number;
  readonly oz: number;
}

const OFFSETS = [
  [0, 0],
  [0.1, 0.1],
  [0.1, 0],
  [0.3, 0.2],
  [0.5, 0.7],
  [0.05, 0.9],
  [1.1, 0.4],
  [0.7, 0.05],
  [0.2, 1.3],
] as const;
const SECONDS = 18;
const QUICK_SECONDS = 9;
const INPUT = { throttle: 0.3, brake: 0, steer: 0, handbrake: false } as const;
/** A push: the position off its velocity's move by more than this in one step (m). */
export const KICK = 0.05;
/** A step's move off its velocity's counted as a push (`KICK`). */
export const isKick = (off: number): boolean => off > KICK;
/** Deep in a block: the floor under the ground by more than this (m). */
const DEEP = 0.02;

/** The field: a block 0.3 m high where both coordinates (shifted) lie within 0.2 m of a 1.5 m cell's middle. */
export const fieldGround = (ox: number, oz: number): CarGround => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  return { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? 0.3 : 0) };
};

const cases = (quick: boolean): FieldCase[] => CARS.flatMap((model) => (quick ? OFFSETS.slice(0, 3) : OFFSETS).map(([ox, oz]) => ({ key: `${model} ${ox},${oz}${quick ? " quick" : ""}`, model, ox, oz })));

const run = (m: SimModules, c: FieldCase): Row => {
  const g = fieldGround(c.ox, c.oz);
  const spec = m.core.vehicleSpec(c.model);
  const car = m.state.newCar(c.model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = m.body.staticSag(spec);
  let turns = 0;
  let deep = 0;
  let deepSteps = 0;
  let minUp = 1;
  let jump = 0;
  let jumpAt = -1;
  let kicks = 0;
  let kick = 0;
  const steps = (c.key.endsWith(" quick") ? QUICK_SECONDS : SECONDS) * 60;
  for (let i = 0; i < steps; i++) {
    const turning = car.righting !== undefined;
    const p0 = { ...car.pos };
    m.step.driveCar(car, INPUT, g, DT);
    if (!turning && car.righting) turns++;
    const d = Math.hypot(car.pos.x - p0.x, car.pos.z - p0.z);
    if (d > jump) [jump, jumpAt] = [d, i];
    if (!turning && !car.righting) {
      const off = Math.hypot(car.pos.x - p0.x - car.vel.x * DT, car.pos.y - p0.y - car.vel.y * DT, car.pos.z - p0.z - car.vel.z * DT);
      kick = Math.max(kick, off);
      if (isKick(off)) kicks++;
    }
    const u = m.bodyGround.bodyUnder(c.model, spec, car, g, false);
    deep = Math.max(deep, u);
    if (u > DEEP) deepSteps++;
    minUp = Math.min(minUp, axes(m, car).up);
  }
  const v = { turns, jump: round(jump, 3), jumpAt, kicks, kick: round(kick, 3), deep: round(deep, 4), deepSteps, minUp: round(minUp, 3), endUp: round(axes(m, car).up, 3), dist: round(Math.hypot(car.pos.x, car.pos.z), 3) };
  return { key: c.key, v, hash: stateHash(car) };
};

/** Rounding of the rows' metres (3-4 digits): a jump or a floor deeper by less is not worse. */
const MM = 1e-3;

const summary = (rows: readonly Row[]): Headline[] => {
  const sum = (k: string) => rows.reduce((a, r) => a + (r.v[k] as number), 0);
  const max = (k: string) => Math.max(0, ...rows.map((r) => r.v[k] as number));
  return [
    { label: "obroty na koła (razem)", value: sum("turns") },
    { label: "największy skok pozycji w kroku (m)", value: max("jump"), tol: MM },
    { label: "przebiegi ze skokiem > 0,5 m", value: rows.filter((r) => (r.v.jump as number) > 0.5).length },
    { label: "kroki z wypchnięciem > 5 cm", value: sum("kicks") },
    { label: "najgłębiej podłoga w bloku (m)", value: max("deep"), tol: MM },
    { label: "kroki z podłogą > 2 cm w bloku", value: sum("deepSteps") },
    { label: "przebiegi leżące na końcu (up < 0,5)", value: rows.filter((r) => (r.v.endUp as number) < 0.5).length },
  ];
};

export const fieldFamily: Family<FieldCase> = {
  name: "field",
  cases,
  run,
  summary,
  headline: summary,
  outcome: (r) => ((r.v.endUp as number) < 0.5 ? "leży" : (r.v.jump as number) > 0.5 ? "skok" : "–"),
  shown: ["jump", "kicks", "turns", "deep"],
};
