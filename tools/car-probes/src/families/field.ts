/**
 * `field`: the field of blocks of G-1209 round 2 and the verifier's probe v1644 (`v1644-field.probe.test.ts`). Blocks
 * 0.3 m high and 0.4 m square on a 1.5 m grid, shifted by 9 offsets under 6 models driven at throttle 0.3 for 18 s:
 * the car's turns back onto its wheels, the largest move of its position in one step (17.74 m on v1644's HEAD: a car
 * thrown across the field), the steps with a push no speed explains (the position moved more than 5 cm off its
 * velocity, G-1225), how deep its floor went into a block from its drive's second step on (`SET_DOWN`; `bodyUnder` as
 * its contacts read it, and `floorUnder` over its whole floor, which sees a block between its rows: G-1254, ADR-0120
 * E1), the lowest up and the up at the end.
 * `field64`: the same over 64 offsets (an 8 × 8 grid over the field's cell, ADR-0120 E2), by its name alone.
 */
import { type Case, CARS, DT, type Family, type Headline, type Metric, type Row, axes, median, round, stateHash } from "../family.ts";
import type { CarGround, SimModules, VehicleModel } from "../sim-modules.ts";

interface FieldCase extends Case {
  readonly model: VehicleModel;
  readonly ox: number;
  readonly oz: number;
}

const NINE = [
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
/** The field's 1.5 m cell in 8 steps each way: 64 offsets. */
const SIXTY_FOUR = Array.from({ length: 64 }, (_, i) => [(i % 8) * 0.1875, Math.floor(i / 8) * 0.1875] as const);
const SECONDS = 18;
const QUICK_SECONDS = 9;
const INPUT = { throttle: 0.3, brake: 0, steer: 0, handbrake: false } as const;
/** A push: the position off its velocity's move by more than this in one step (m). */
export const KICK = 0.05;
/** A step's move off its velocity's counted as a push (`KICK`). */
export const isKick = (off: number): boolean => off > KICK;
/** Deep in a block: the floor under the ground by more than this (m). */
const DEEP = 0.02;
/**
 * The first step of the drive whose floor counts (G-1268, the user's decision of 13.12). Step 0 is already a step
 * of the physics, from the car set down at (0, 0) with blocks under it: mostly it tells how it was set down (a
 * datsun at 0.05, 0.9 2.44 cm on main and with the fix alike), but not only (a hatchback there 2.42 cm, 1.86 on main,
 * under the 3 cm of G-1267's E1; verification v1714). The measure leaves it out all the same.
 */
export const SET_DOWN = 1;

/** The field: a block 0.3 m high where both coordinates (shifted) lie within 0.2 m of a 1.5 m cell's middle. */
export const fieldGround = (ox: number, oz: number): CarGround => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  return { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? 0.3 : 0) };
};

const casesOf =
  (offsets: readonly (readonly [number, number])[]) =>
  (quick: boolean): FieldCase[] =>
    CARS.flatMap((model) => (quick ? offsets.slice(0, 3) : offsets).map(([ox, oz]) => ({ key: `${model} ${ox},${oz}${quick ? " quick" : ""}`, model, ox, oz })));

const run = (m: SimModules, c: FieldCase): Row => {
  const g = fieldGround(c.ox, c.oz);
  const spec = m.core.vehicleSpec(c.model);
  const car = m.state.newCar(c.model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = m.body.staticSag(spec);
  let turns = 0;
  let deep = 0;
  let deepSteps = 0;
  let floor = 0;
  let floorSteps = 0;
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
    // The floor from the drive's second step (`SET_DOWN`): the first starts from the car set down on blocks.
    if (i >= SET_DOWN) {
      const u = m.bodyGround.bodyUnder(c.model, spec, car, g, false);
      deep = Math.max(deep, u);
      if (u > DEEP) deepSteps++;
      const f = m.bodyGround.floorUnder(c.model, spec, car, g);
      floor = Math.max(floor, f);
      if (f > DEEP) floorSteps++;
    }
    minUp = Math.min(minUp, axes(m, car).up);
  }
  const v = { turns, jump: round(jump, 3), jumpAt, kicks, kick: round(kick, 3), deep: round(deep, 4), deepSteps, floor: round(floor, 4), floorSteps, minUp: round(minUp, 3), endUp: round(axes(m, car).up, 3), dist: round(Math.hypot(car.pos.x, car.pos.z), 3) };
  return { key: c.key, v, hash: stateHash(car) };
};

/** Rounding of the rows' metres (3-4 digits): a jump or a floor deeper by less is not worse. */
const MM = 1e-3;

/** The verdict's numbers (`Family.headline`, lower better), the floor read as `bodyUnder` reads it. */
const headline = (rows: readonly Row[]): Headline[] => {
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

/** The family's table: the verdict's numbers and the floor read over its whole outline (`floorUnder`, ADR-0120 E1). */
const summary = (rows: readonly Row[]): Metric[] => {
  const sum = (k: string) => rows.reduce((a, r) => a + (r.v[k] as number), 0);
  const max = (k: string) => Math.max(0, ...rows.map((r) => r.v[k] as number));
  const head = headline(rows);
  return [
    ...head.slice(0, -1),
    { label: "najgłębiej podłoga w bloku, floorUnder (m)", value: max("floor") },
    { label: "kroki z podłogą > 2 cm w bloku, floorUnder", value: sum("floorSteps") },
    { label: "mediana najgłębszej podłogi, floorUnder (m)", value: median(rows.map((r) => r.v.floor as number)) },
    head.at(-1)!,
  ];
};

const fieldOf = (name: string, offsets: readonly (readonly [number, number])[]): Family<FieldCase> => ({
  name,
  cases: casesOf(offsets),
  run,
  summary,
  headline,
  outcome: (r) => ((r.v.endUp as number) < 0.5 ? "leży" : (r.v.jump as number) > 0.5 ? "skok" : "–"),
  shown: ["jump", "kicks", "turns", "floor", "deep"],
});

export const fieldFamily = fieldOf("field", NINE);
export const field64Family = fieldOf("field64", SIXTY_FOUR);
