/**
 * `mirror`: the hand probes `g1235-mirror` and `g1235-lock`. A start and its mirror image in x (shift, skew and steer
 * negated) on a ground symmetric in x should stay each other's mirror image: the run gives the largest difference of
 * the whole state (body, wheels with left and right swapped) after `SECONDS`, the largest on the way, and the first
 * substep where it passes 1e-12. That substep is found again inside its 60 Hz step (`easeControls` and the four
 * `substep`s, as `driveCar` steps a car on its wheels); a step in a turn back onto the wheels is given as its first
 * substep.
 */
import { type Case, CARS, DT, FLAT, type Family, type Headline, type Metric, type Row, startCar, stateHash } from "../family.ts";
import type { CarGround, CarState, SimModules, VehicleModel } from "../sim-modules.ts";
import { dipGround } from "./dips.ts";

interface MirrorCase extends Case {
  readonly ground: string;
  readonly model: VehicleModel;
  readonly steer: number;
  readonly speed: number;
  readonly dx: number;
  readonly yaw: number;
}

const SECONDS = 2;
/** The first substep past this difference. */
export const FIRST = 1e-12;
/** A pair counted as apart at the end. */
const APART = 1e-9;

const GROUNDS: Readonly<Record<string, CarGround>> = {
  flat: FLAT,
  "dip0.6x7": dipGround("dip", 0.6, 7),
  "ditch0.6x6": dipGround("ditch", 0.6, 6),
  xsym: { heightAt: (x, z) => 0.05 * Math.sin(z) * Math.cos(x) },
};
const STARTS = [
  [0.013, 0.02],
  [0.021, 0.011],
] as const;

const cases = (quick: boolean): MirrorCase[] => {
  const out: MirrorCase[] = [];
  for (const ground of Object.keys(GROUNDS))
    for (const model of quick ? CARS.slice(0, 3) : CARS)
      for (const steer of [0, 0.3])
        for (const speed of [0, 20])
          for (const [dx, yaw] of quick ? STARTS.slice(0, 1) : STARTS) out.push({ key: `${ground} ${model} steer ${steer} @${speed} ±${dx}`, ground, model, steer, speed, dx, yaw });
  return out;
};

type V = { x: number; y: number; z: number };
/** A vector against its mirror's: x opposite, y and z equal (a position, a velocity, a normal). */
const vec = (a: V, b: V): number => Math.max(Math.abs(a.x + b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
/** A spin against its mirror's: x equal, y and z opposite. */
const spin = (a: V, b: V): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y + b.y), Math.abs(a.z + b.z));

/** The largest difference of two cars' states from each other's mirror image (the wheels' loads in 10 kN). */
export const mirrorDiff = (a: CarState, b: CarState): number => {
  const q = Math.max(Math.abs(a.q.w - b.q.w), Math.abs(a.q.x - b.q.x), Math.abs(a.q.y + b.q.y), Math.abs(a.q.z + b.q.z));
  let d = Math.max(vec(a.pos, b.pos), q, vec(a.vel, b.vel), spin(a.ang, b.ang));
  a.wheels.forEach((w, i) => {
    const o = b.wheels[i ^ 1]!;
    const contact = (w.contact === null) !== (o.contact === null) ? 1 : w.contact && o.contact ? vec(w.contact, o.contact) : 0;
    d = Math.max(d, Math.abs(w.omega - o.omega), Math.abs(w.compression - o.compression), Math.abs(w.alpha + o.alpha), Math.abs(w.load - o.load) / 1e4, contact, vec(w.normal, o.normal));
  });
  return d;
};

const inputOf = (steer: number) => ({ throttle: 0.5, brake: 0, steer, handbrake: false });

/** The substep (from the run's start) where the pair first passes `FIRST`, inside the step from `a0`, `b0`. */
const firstSubstep = (m: SimModules, c: MirrorCase, g: CarGround, a0: CarState, b0: CarState, step: number): number => {
  if (a0.righting || b0.righting) return step * m.step.SUBSTEPS;
  const spec = m.core.vehicleSpec(c.model);
  const [a, b] = [structuredClone(a0), structuredClone(b0)];
  m.step.easeControls(a, inputOf(c.steer), DT);
  m.step.easeControls(b, inputOf(-c.steer), DT);
  for (let k = 0; k < m.step.SUBSTEPS; k++) {
    m.step.substep(a, spec, g, 1, DT / m.step.SUBSTEPS);
    m.step.substep(b, spec, g, 1, DT / m.step.SUBSTEPS);
    if (mirrorDiff(a, b) > FIRST) return step * m.step.SUBSTEPS + k;
  }
  // Past it only after the substeps (the hold or the overturn watch of `driveCar`): the step's last substep.
  return (step + 1) * m.step.SUBSTEPS - 1;
};

const run = (m: SimModules, c: MirrorCase): Row => {
  const g = GROUNDS[c.ground]!;
  const a = startCar(m, c.model, c.dx, c.yaw, c.speed);
  const b = startCar(m, c.model, -c.dx, -c.yaw, c.speed);
  let worst = 0;
  let first = -1;
  for (let i = 0; i < SECONDS * 60; i++) {
    const before = first < 0 ? [structuredClone(a), structuredClone(b)] : null;
    m.step.driveCar(a, inputOf(c.steer), g, DT);
    m.step.driveCar(b, inputOf(-c.steer), g, DT);
    const d = mirrorDiff(a, b);
    worst = Math.max(worst, d);
    if (before && d > FIRST) first = firstSubstep(m, c, g, before[0]!, before[1]!, i);
  }
  const end = mirrorDiff(a, b);
  return { key: c.key, v: { ground: c.ground, end: Number(end.toExponential(3)), worst: Number(worst.toExponential(3)), firstSubstep: first }, hash: `${stateHash(a)}${stateHash(b)}` };
};

/** Per ground one line: the largest difference at the end, the pairs apart, the earliest substep past `FIRST`. */
const summary = (rows: readonly Row[]): Metric[] =>
  Object.keys(GROUNDS).flatMap((ground) => {
    const rs = rows.filter((r) => r.v.ground === ground);
    if (rs.length === 0) return [];
    const firsts = rs.map((r) => r.v.firstSubstep as number).filter((f) => f >= 0);
    const parts = [Math.max(...rs.map((r) => r.v.end as number)).toExponential(2), rs.filter((r) => (r.v.end as number) > APART).length, firsts.length ? Math.min(...firsts) : "brak"];
    return [{ label: `${ground}: różnica po ${SECONDS} s / par > ${APART} / podkrok > ${FIRST}`, value: parts.join(" / ") }];
  });

/** The pairs apart at the end past `APART`, and the pairs parted on the way past `FIRST` (all the grounds). */
const headline = (rows: readonly Row[]): Headline[] => [
  { label: `pary lustrzane z różnicą po ${SECONDS} s > ${APART}`, value: rows.filter((r) => (r.v.end as number) > APART).length },
  { label: `pary lustrzane rozjechane w drodze > ${FIRST}`, value: rows.filter((r) => (r.v.firstSubstep as number) >= 0).length },
];

export const mirrorFamily: Family<MirrorCase> = {
  name: "mirror",
  cases,
  run,
  summary,
  headline,
  // Apart at the end, parted only by rounding on the way (a difference past `FIRST` that stayed under `APART`), or mirrored.
  outcome: (r) => ((r.v.end as number) > APART ? "rozjazd" : (r.v.firstSubstep as number) >= 0 ? "zaokrąglenia" : "lustro"),
  shown: ["end", "firstSubstep"],
};
