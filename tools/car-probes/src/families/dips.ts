/**
 * `dip`, `ditch`, `hump`: the hand probe of G-1232 and G-1235 (`g1235-dipx.probe.test.ts`). A car rolls at a speed
 * straight over a dip (a sine trough), a ditch (a trough with steep sides and a flat bottom) or a hump across its way,
 * at z 10 m, for 4 s at half throttle: 4 depths × 5 lengths × 4 speeds × 6 models = 480 layouts, each from the 9 seeds
 * (a straight start and four mirror pairs, a slight shift and skew). Each run gives the lowest up (overturned below
 * 0.5), the largest pitch and roll; the table counts the overturned runs by side and by nose, the layouts whose median
 * run overturns, and the mirror pairs whose roll differs by more than 0.4.
 */
import { type Case, CARS, DT, type Family, type Headline, type Metric, type Row, SEEDS, axes, median, num, round, startCar, stateHash } from "../family.ts";
import type { CarGround, SimModules, VehicleModel } from "../sim-modules.ts";

export type DipKind = "dip" | "ditch" | "hump";

interface DipCase extends Case {
  readonly kind: DipKind;
  readonly depth: number;
  readonly len: number;
  readonly speed: number;
  readonly model: VehicleModel;
  readonly seed: number;
}

const DEPTHS = [0.2, 0.3, 0.45, 0.6] as const;
const LENGTHS = [4, 5, 6, 7, 8] as const;
const SPEEDS = [10, 15, 20, 25] as const;
/** `--quick`: the straight start and the first mirror pair. */
const QUICK_SEEDS = 3;
const STEPS = 240;
const INPUT = { throttle: 0.5, brake: 0, steer: 0, handbrake: false } as const;
/** Overturned: the car's up below this. */
export const OVER = 0.5;
/** A mirror pair split: their largest rolls further apart than this. */
export const SPLIT = 0.4;
const PAIRS = [
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
] as const;

/** The ground of a layout: the trough or hump from z 10 m for `len` m. */
export const dipGround = (kind: DipKind, depth: number, len: number): CarGround => ({
  heightAt: (_x, z) => {
    if (z < 10 || z > 10 + len) return 0;
    const s = Math.sin(((z - 10) / len) * Math.PI);
    return kind === "dip" ? -depth * s : kind === "hump" ? depth * s : -depth * Math.min(1, 3 * s);
  },
});

const cases =
  (kind: DipKind) =>
  (quick: boolean): DipCase[] => {
    const out: DipCase[] = [];
    const seeds = quick ? QUICK_SEEDS : SEEDS.length;
    for (const depth of DEPTHS)
      for (const len of LENGTHS)
        for (const speed of SPEEDS)
          for (const model of CARS) for (let seed = 0; seed < seeds; seed++) out.push({ key: `${kind} ${depth}x${len}@${speed} ${model} s${seed}`, kind, depth, len, speed, model, seed });
    return out;
  };

const run = (m: SimModules, c: DipCase): Row => {
  const g = dipGround(c.kind, c.depth, c.len);
  const [dx, yaw] = SEEDS[c.seed]!;
  const car = startCar(m, c.model, dx, yaw, c.speed);
  let minUp = 1;
  let maxPitch = 0;
  let maxRoll = 0;
  for (let i = 0; i < STEPS; i++) {
    m.step.driveCar(car, INPUT, g, DT);
    const a = axes(m, car);
    minUp = Math.min(minUp, a.up);
    maxPitch = Math.max(maxPitch, Math.abs(a.pitch));
    maxRoll = Math.max(maxRoll, Math.abs(a.roll));
  }
  const v = { layout: `${c.kind} ${c.depth}x${c.len}@${c.speed} ${c.model}`, seed: c.seed, minUp: round(minUp, 4), maxPitch: round(maxPitch, 3), maxRoll: round(maxRoll, 3) };
  return { key: c.key, v, hash: stateHash(car) };
};

/** A run overturned: on its side (rolled at least as far as pitched) or over its nose. */
export const overturn = (r: Row): "bok" | "maska" | null => (num(r, "minUp") >= OVER ? null : num(r, "maxRoll") >= num(r, "maxPitch") ? "bok" : "maska");

/** The counts of the hand probes' counter (`g1232/cnt.py`) over one kind's rows. */
export const dipCounts = (rows: readonly Row[]): { side: number; nose: number; layouts: number; splits: number } => {
  const layouts = new Map<string, Row[]>();
  for (const r of rows) {
    const k = String(r.v.layout);
    layouts.set(k, [...(layouts.get(k) ?? []), r]);
  }
  let side = 0;
  let nose = 0;
  let over = 0;
  let splits = 0;
  for (const rs of layouts.values()) {
    if (median(rs.map((r) => num(r, "minUp"))) < OVER) over++;
    for (const r of rs) {
      const o = overturn(r);
      if (o === "bok") side++;
      else if (o === "maska") nose++;
    }
    const bySeed = new Map(rs.map((r) => [num(r, "seed"), r]));
    for (const [a, b] of PAIRS) {
      const ra = bySeed.get(a);
      const rb = bySeed.get(b);
      if (ra && rb && Math.abs(num(ra, "maxRoll") - num(rb, "maxRoll")) > SPLIT) splits++;
    }
  }
  return { side, nose, layouts: over, splits };
};

const summary = (rows: readonly Row[]): Metric[] => {
  const c = dipCounts(rows);
  return [
    { label: "przewrotki na bok", value: c.side },
    { label: "przewrotki przez maskę", value: c.nose },
    { label: "układy z medianą przewrotki", value: c.layouts },
    { label: "pary lustrzane z różnicą przechyłu > 0,4", value: c.splits },
  ];
};

/** The family of one kind of ground. */
export const dipFamily = (kind: DipKind): Family<DipCase> => ({
  name: kind,
  cases: cases(kind),
  run,
  summary,
  headline: (rows) => summary(rows) as Headline[],
  outcome: (r) => overturn(r) ?? "–",
  shown: ["maxRoll", "minUp", "maxPitch"],
});
