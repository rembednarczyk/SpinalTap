/**
 * `save`: the hand probes `g1202 save cuts` (G-1209) and the savers of G-1210, G-1212 and G-1222. A run is saved
 * every few steps the way a game saves the player's cars (`carsSnapshot`, through JSON) and loaded back
 * (`restoreCars`), then driven on to the run's end: the loaded car should end where the unbroken run ends. The row
 * counts the cuts whose end state differs to the bit, those apart by more than 1e-9 m (or with another count of turns
 * back onto the wheels), the farthest apart and the first such cut.
 */
import type { CarSnapshot } from "../../../../packages/core/src/index.ts";
import type { Entity } from "../../../../packages/sim/src/world/components.ts";
import { type Case, CARS, DT, FLAT, type Family, type Headline, type Metric, type Row, stateHash, startCar } from "../family.ts";
import type { CarGround, CarState, SimModules, VehicleModel } from "../sim-modules.ts";
import { dipGround } from "./dips.ts";

interface SaveCase extends Case {
  readonly scene: string;
  readonly model: VehicleModel;
}

interface Scene {
  readonly ground: CarGround;
  readonly speed: number;
  readonly steer: number;
  readonly seconds: number;
  readonly throttle?: number;
  /** The start's shift and skew (a mirror seed of `dips`). */
  readonly seed?: readonly [number, number];
}

/** A step down of `h` m across the way at z 2 m. */
export const ledgeGround = (h: number): CarGround => ({ heightAt: (_x, z) => (z > 2 ? -h : 0) });

const SCENES: Readonly<Record<string, Scene>> = {
  // Down a 1.5 m and a 3 m ledge: a flight, a landing, the springs at their stop.
  "ledge1.5@10": { ground: ledgeGround(1.5), speed: 10, steer: 0, seconds: 3 },
  "ledge3@15": { ground: ledgeGround(3), speed: 15, steer: 0, seconds: 3 },
  // A dip at speed, and a dip that overturns the sedan and the datsun from a skewed start at half throttle (as
  // `dips` seed 1): the overturn, the lying and the turn back onto the wheels in the saves.
  "dip0.6x7@20": { ground: dipGround("dip", 0.6, 7), speed: 20, steer: 0, seconds: 3 },
  "dip0.6x6@20 s1": { ground: dipGround("dip", 0.6, 6), speed: 20, steer: 0, seconds: 10, throttle: 0.5, seed: [0.013, 0.02] },
  // A turn on the level: the tyres' slip and the steering's ease.
  "steer0.5@15": { ground: FLAT, speed: 15, steer: 0.5, seconds: 3 },
};
const EVERY = 5;
const QUICK_EVERY = 15;
/** Apart: farther than this at the end (m). */
const APART = 1e-9;

const cases = (quick: boolean): SaveCase[] =>
  Object.keys(SCENES).flatMap((scene) => (quick ? CARS.slice(0, 3) : CARS).map((model) => ({ key: `${scene} ${model}${quick ? " quick" : ""}`, scene, model })));

/** The car saved as the game saves it and loaded back (a world of its own, nobody at its wheel). */
const reloaded = async (m: SimModules, car: CarState): Promise<CarState> => {
  const saved = await m.saved();
  const e = { id: saved.PLAYER_CAR_ID_BASE, view: { kind: "vehicle", model: car.model, tint: 0 }, car } as unknown as Entity;
  const session = { driving: null, carAct: null };
  const from = { with: () => ({ entities: [e] }) } as unknown as Parameters<typeof saved.carsSnapshot>[0];
  const json = JSON.parse(JSON.stringify(saved.carsSnapshot(from, session))) as CarSnapshot[];
  const added: Entity[] = [];
  const to = { add: (x: Entity) => (added.push(x), x) } as unknown as Parameters<typeof saved.restoreCars>[0];
  saved.restoreCars(to, session, null, json);
  return (added[0] as Entity & { car: CarState }).car;
};

const run = async (m: SimModules, c: SaveCase): Promise<Row> => {
  const s = SCENES[c.scene]!;
  const input = { throttle: s.throttle ?? 0.3, brake: 0, steer: s.steer, handbrake: false };
  const end = s.seconds * 60;
  const every = c.key.endsWith(" quick") ? QUICK_EVERY : EVERY;
  const ref = startCar(m, c.model, s.seed?.[0] ?? 0, s.seed?.[1] ?? 0, s.speed);
  const states: CarState[] = [];
  for (let k = 0; k < end; k++) {
    states.push(structuredClone(ref));
    m.step.driveCar(ref, input, s.ground, DT);
  }
  const hash = stateHash(ref);
  let cuts = 0;
  let bits = 0;
  let apart = 0;
  let worst = 0;
  let first = -1;
  for (let cut = every; cut < end; cut += every) {
    const car = await reloaded(m, states[cut]!);
    for (let k = cut; k < end; k++) m.step.driveCar(car, input, s.ground, DT);
    cuts++;
    if (stateHash(car) !== hash) bits++;
    const d = Math.hypot(car.pos.x - ref.pos.x, car.pos.y - ref.pos.y, car.pos.z - ref.pos.z);
    worst = Math.max(worst, d);
    if (d > APART || (car.rightings?.n ?? 0) !== (ref.rightings?.n ?? 0)) {
      apart++;
      if (first < 0) first = cut;
    }
  }
  return { key: c.key, v: { scene: c.scene, cuts, bits, apart, worst: Number(worst.toExponential(3)), firstCut: first, rightings: ref.rightings?.n ?? 0 }, hash };
};

const summary = (rows: readonly Row[]): Metric[] => {
  const sum = (k: string) => rows.reduce((a, r) => a + (r.v[k] as number), 0);
  const worst = Math.max(0, ...rows.map((r) => r.v.worst as number));
  return [
    { label: "cięcia (zapis i wczytanie)", value: sum("cuts") },
    { label: "koniec różny co do bitu", value: sum("bits") },
    { label: `rozjazd > ${APART} m albo inne obroty`, value: sum("apart") },
    { label: "największy rozjazd na końcu (m)", value: worst.toExponential(2) },
    { label: "przebiegi z obrotem na koła", value: rows.filter((r) => (r.v.rightings as number) > 0).length },
  ];
};

/** Saves that must load to the bit: an end apart to the bit, a run apart past `APART` (or other rightings). */
const headline = (rows: readonly Row[]): Headline[] => [
  { label: "koniec różny co do bitu", value: rows.reduce((a, r) => a + (r.v.bits as number), 0) },
  { label: `rozjazd > ${APART} m albo inne obroty`, value: rows.reduce((a, r) => a + (r.v.apart as number), 0) },
];

export const saveFamily: Family<SaveCase> = {
  name: "save",
  cases,
  run,
  summary,
  headline,
  outcome: (r) => ((r.v.apart as number) > 0 ? `rozjazd od kroku ${String(r.v.firstCut)}` : (r.v.bits as number) > 0 ? "różny bitowo" : "zgodny"),
  shown: ["apart", "worst", "bits"],
};
