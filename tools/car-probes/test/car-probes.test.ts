import { describe, expect, it } from "vitest";
import { REPO } from "../../osm-import/src/paths.ts";
import { mergeShards } from "../src/car-probe.ts";
import { compareFamily, familyReport } from "../src/compare.ts";
import { dipCounts, dipFamily } from "../src/families/dips.ts";
import { fieldFamily, isKick } from "../src/families/field.ts";
import { FAMILIES, familiesOf } from "../src/families/index.ts";
import { ledgeFamily } from "../src/families/ledge.ts";
import { mirrorFamily } from "../src/families/mirror.ts";
import { saveFamily } from "../src/families/save.ts";
import { type Case, type Family, type Row, startCar } from "../src/family.ts";
import { type CarState, type SimModules, loadSim } from "../src/sim-modules.ts";

/**
 * The car physics' probes as a tool (decision of 12.12). The tests check the tool, not the game's numbers, so a change
 * of the car's physics (ADR-0120) leaves them green: the comparison and the counts' thresholds on fixtures, and on the
 * game's code the rows' shape, their determinism and that a change planted in the car's modules (a "ref" whose step,
 * substep or load is altered on purpose) is found where it was planted. The numbers of main live in the README.
 */

const dip = dipFamily("dip");
const row = (key: string, minUp: number, roll: number, hash = "h", seed = 0): Row => ({ key, v: { layout: key.split(" s")[0]!, seed, minUp, maxPitch: 0.2, maxRoll: roll }, hash });

describe("car:probe comparison", () => {
  it("lists an overturn gained before a larger change of roll, stars the table and counts the bits", () => {
    const ref = [row("dip a s0", 0.9, 0.3, "a"), row("dip b s0", 0.9, 0.1, "b"), row("dip c s0", 0.9, 0.2, "c")];
    const head = [row("dip a s0", 0.2, 0.9, "a2"), row("dip b s0", 0.9, 0.5, "b2"), row("dip c s0", 0.9, 0.2, "c2")];
    const c = compareFamily(dip, ref, head);
    expect([c.bits, c.outcomes, c.missing]).toEqual([3, 1, 0]);
    // The third differs to the bit only: counted, not listed.
    expect(c.changes.map((x) => [x.key, x.outcome])).toEqual([
      ["dip a s0", ["–", "bok"]],
      ["dip b s0", ["–", "–"]],
    ]);
    const lines = familyReport("dip", c, ["origin/main", "HEAD"], 1);
    expect(lines[0]).toBe("dip: 3 przebiegów; zmienione co do bitu 3, wynik inny 1");
    expect(lines.find((l) => l.includes("przewrotki na bok"))).toMatch(/ 0 {2}1 {2}\*$/);
    expect(lines.at(-2)).toBe("  - dip a s0: – → bok; maxRoll 0.3→0.9, minUp 0.9→0.2, maxPitch 0.2→0.2");
    expect(lines.at(-1)).toBe("  - … i 1 więcej (pełna lista w --out)");
    expect(compareFamily(dip, ref, ref)).toMatchObject({ bits: 0, outcomes: 0, changes: [] });
    expect(compareFamily(dip, ref, head.slice(1)).missing).toBe(1);
  });

  it("counts overturns below an up of 0.5, pairs split by more than 0.4 of roll and layouts whose median run overturns", () => {
    const at = (layout: string, seed: number, minUp: number, roll: number): Row => row(`dip ${layout} s${seed}`, minUp, roll, "", seed);
    const rows = [
      // Overturned on its side at 0.49, not at 0.5; over its nose when it pitched more than it rolled.
      at("x", 0, 0.49, 0.9),
      at("x", 1, 0.5, 0.9),
      at("x", 2, 0.49, 0.1),
      // Pairs (3, 4) 0.4 apart: not split; (5, 6) 0.41 apart: split; (1, 2) 0.8 apart: split.
      at("x", 3, 0.9, 0.5),
      at("x", 4, 0.9, 0.9),
      at("x", 5, 0.9, 0.5),
      at("x", 6, 0.9, 0.91),
      // A layout whose median run overturns (0.49 of 0.49, 0.49, 0.9), and one at the boundary (0.5).
      at("y", 0, 0.49, 0.9),
      at("y", 1, 0.49, 0.9),
      at("y", 2, 0.9, 0.9),
      at("z", 0, 0.5, 0.9),
      at("z", 1, 0.5, 0.9),
      at("z", 2, 0.1, 0.9),
    ];
    expect(dipCounts(rows)).toEqual({ side: 4, nose: 1, layouts: 1, splits: 2 });
  });

  it("merges the shards in the cases' order and unfolds the families' names", () => {
    const [a, b, c] = ledgeFamily.cases(true).map((x) => x.key);
    const r = (key: string): Row => ({ key, v: {}, hash: key });
    expect(mergeShards([{ ledge: [r(c!), r(a!)] }, { ledge: [r(b!)] }], ["ledge"], true).ledge!.map((x) => x.key)).toEqual([a, b, c]);
    expect(familiesOf("mirror,dips")).toEqual(["dip", "ditch", "hump", "mirror"]);
    // `field64` by its name alone: seven times `field`'s runs, out of `all`.
    expect(familiesOf("all")).toEqual(Object.keys(FAMILIES).filter((n) => n !== "field64"));
    expect(familiesOf("field64,field")).toEqual(["field", "field64"]);
    expect(FAMILIES.field64!.cases(false)).toHaveLength(6 * 64);
    expect(new Set(FAMILIES.field64!.cases(false).map((c) => c.key)).size).toBe(6 * 64);
    expect(() => familiesOf("dipx")).toThrow(/no such family/);
    expect(dip.cases(false)).toHaveLength(4320);
    expect(dip.cases(true)).toHaveLength(1440);
  });
});

/** The car's modules with `driveCar` followed by `after` (a change planted in a "ref"). */
const withStep = (m: SimModules, after: (car: CarState) => void): SimModules => ({
  ...m,
  step: {
    ...m.step,
    driveCar: (car, input, ground, dt, grip) => {
      const r = m.step.driveCar(car, input, ground, dt, grip);
      after(car);
      return r;
    },
  },
});

/** Steps counted on the car itself (kept by `structuredClone`, so the family's copies count on). */
const stepOf = (car: CarState): number => {
  const c = car as CarState & { probeSteps?: number };
  c.probeSteps = (c.probeSteps ?? 0) + 1;
  return c.probeSteps;
};

describe("car:probe on the game's code", async () => {
  const m = await loadSim(REPO);
  /** On its side at its 30th step: turned 90° about the world's z. */
  const tipped = withStep(m, (car) => {
    if (stepOf(car) === 30) car.q = m.frame.qmul({ w: Math.SQRT1_2, x: 0, y: 0, z: Math.SQRT1_2 }, car.q);
  });

  it.each(Object.keys(FAMILIES).filter((n) => n !== "ditch" && n !== "hump"))("%s: a row of its case, the same twice, and a planted change found", async (name) => {
    const f = FAMILIES[name]! as Family<Case>;
    const c = f.cases(true)[0]!;
    const a = await f.run(m, c);
    expect(a.key).toBe(c.key);
    expect(a.hash).toMatch(/^[0-9a-f]{12,}$/);
    for (const k of f.shown) expect(a.v[k] === null || Number.isFinite(a.v[k])).toBe(true);
    expect(await f.run(m, c)).toEqual(a);
    const changed = compareFamily(f, [a], [await f.run(tipped, c)]);
    expect(changed.bits).toBe(1);
    if (name === "dip" || name === "ledge") expect(changed.outcomes).toBe(1);
  });

  it("mirror: finds the substep of a planted asymmetry inside its step, and a step's own change at its last substep", () => {
    const [c] = mirrorFamily.cases(false).filter((x) => x.key === "flat sedan steer 0 @20 ±0.013");
    const n = m.step.SUBSTEPS;
    // The pair's first car alone, stepped substep by substep as `driveCar` steps it: its z after each substep.
    const spec = m.core.vehicleSpec(c!.model);
    const solo = startCar(m, c!.model, c!.dx, c!.yaw, c!.speed);
    const zs: number[] = [];
    for (let k = 0; k < 4 * n; k++) {
      if (k % n === 0) m.step.easeControls(solo, { throttle: 0.5, brake: 0, steer: 0, handbrake: false }, 1 / 60);
      m.step.substep(solo, spec, { heightAt: () => 0 }, 1, 1 / 60 / n);
      zs.push(solo.pos.z);
    }
    // The planted substep: the second of the fourth step (neither a step's first nor its last).
    const at = 3 * n + 1;
    const past = (zs[at - 1]! + zs[at]!) / 2;
    // A push of 1 µm in x on both cars (not a mirror image) after the substep that takes the car past `past`.
    const pushed = (car: CarState): void => {
      const p = car as CarState & { pushed?: boolean };
      if (p.pushed || car.pos.z <= past) return;
      p.pushed = true;
      car.pos = m.frame.v3(car.pos.x + 1e-6, car.pos.y, car.pos.z);
    };
    const substep: SimModules["step"]["substep"] = (car, spec, ground, grip, h) => {
      const r = m.step.substep(car, spec, ground, grip, h);
      pushed(car);
      return r;
    };
    // `driveCar` as the probe steps a car on its wheels (`easeControls`, the substeps), over the planted substep.
    const bySubsteps: SimModules = {
      ...m,
      step: {
        ...m.step,
        substep,
        driveCar: (car, input, ground, dt) => {
          m.step.easeControls(car, input, dt);
          const spec = m.core.vehicleSpec(car.model);
          for (let k = 0; k < n; k++) substep(car, spec, ground, 1, dt / n);
          return { shifted: false };
        },
      },
    };
    expect((mirrorFamily.run(bySubsteps, c!) as Row).v.firstSubstep).toBe(at);
    // Pushed after the step (in `driveCar`, not a substep): the step's last substep.
    const afterStep = mirrorFamily.run(withStep(m, pushed), c!) as Row;
    expect((afterStep.v.firstSubstep as number) % n).toBe(n - 1);
    expect(afterStep.v.end as number).toBeGreaterThan((mirrorFamily.run(m, c!) as Row).v.end as number);
  });

  it("save: a load that forgets the tyres' slip angles drives apart in a turn", async () => {
    const [c] = saveFamily.cases(true).filter((x) => x.key === "steer0.5@15 sedan quick");
    const forgets: SimModules = {
      ...m,
      saved: async () => {
        const s = await m.saved();
        return { ...s, restoreCars: (world, session, player, cars) => s.restoreCars(world, session, player, cars?.map((x) => ({ ...x, wheels: x.wheels.map((w) => ({ ...w, alpha: 0 })) }))) };
      },
    };
    const real = (await saveFamily.run(m, c!)).v;
    const bad = (await saveFamily.run(forgets, c!)).v;
    expect(bad.cuts).toBe(real.cuts);
    expect(bad.apart as number).toBeGreaterThan(real.apart as number);
    expect(bad.bits as number).toBeGreaterThan(0);
  });

  it("field: a car thrown 2 m in one step is a jump and a push; a push is more than 5 cm off the velocity's move", () => {
    const [c] = fieldFamily.cases(true);
    const thrown = withStep(m, (car) => {
      if (stepOf(car) === 100) car.pos = m.frame.v3(car.pos.x + 2, car.pos.y, car.pos.z);
    });
    const row = fieldFamily.run(thrown, c!) as Row;
    expect(row.v.jump as number).toBeGreaterThanOrEqual(2);
    expect(row.v.jumpAt).toBe(99);
    expect(row.v.kicks as number).toBeGreaterThanOrEqual(1);
    expect([isKick(0.0501), isKick(0.05)]).toEqual([true, false]);
  });

  it("field: a car let down 1 m into the field for a step has its whole floor that deep, its rows' points deep with it", () => {
    const [c] = fieldFamily.cases(true);
    const real = fieldFamily.run(m, c!) as Row;
    const sunk = withStep(m, (car) => {
      if (stepOf(car) === 100) car.pos = m.frame.v3(car.pos.x, car.pos.y - 1, car.pos.z);
    });
    const row = fieldFamily.run(sunk, c!) as Row;
    // Its floor at rest lies some 0.1-0.2 m over the ground: 1 m down, 0.8 m under it at least.
    expect(row.v.floor as number).toBeGreaterThan(0.8);
    expect(row.v.floorSteps as number).toBeGreaterThan(real.v.floorSteps as number);
    expect(row.v.deep as number).toBeGreaterThan(0.8);
  });
});
