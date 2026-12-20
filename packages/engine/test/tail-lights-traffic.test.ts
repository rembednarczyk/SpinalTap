import { describe, expect, it } from "vitest";
import { ABILITY_CATALOG, type DomainState, type EntityId, type RenderPort, SCAN_TIME_SCALE, type Transform } from "@seki/core";
import { RenderSync, SIM_DT, Simulation } from "@seki/sim";
import { input, run, streetSim } from "../../sim/test/helpers";
import { TailLights, type TailState, stepTails, stopLit, tailsAt } from "../src/renderer/tail-lights";

/*
 * G-1790 on the street's own traffic: the scanner (0.6), the Kairos overdrive (0.3) and the traffic's clock catching up after
 * them (HURRY 1.3) as the simulation drives them, one step a frame, the transforms as `RenderSync` gives the renderer. Each
 * car's stops are those of its own motion over its own time: its `ownSpeed`, stepped by the frame's seconds at the pace of
 * the traffic's clock. That pace is the street's, read off all its cars at once (the median of `speed` over `ownSpeed`).
 */

const OVERDRIVE = ABILITY_CATALOG.reflex_overdrive;
const HURRY = 1.3;
const steps = (seconds: number): number => Math.round(seconds / SIM_DT);
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;

/** The last transform the picture got of each entity. */
const port = () => {
  const transforms = new Map<EntityId, Transform>();
  const p = {
    spawn: (id: EntityId, _v: unknown, t: Transform) => transforms.set(id, t),
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
    despawn: (id: EntityId) => transforms.delete(id),
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: () => {},
    playEffect: () => {},
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, transforms };
};

/** Seed 77's street with high traffic and the Kairos overclock fitted (as `kairos-traffic.test.ts`), warmed up for two seconds. */
const street = (): Simulation => {
  const snap = streetSim({ seed: 77, traffic: "high" }).snapshot(null, "t", "");
  const cyberware = { ...snap.domain.character.cyberware, nervous: "kairos_overclock" as const };
  const domain: DomainState = { ...snap.domain, character: { ...snap.domain.character, cyberware } };
  const sim = Simulation.fromSnapshot({ ...snap, domain }, undefined, "high");
  run(sim, 120);
  return sim;
};

/** Per pace of the traffic's clock (rounded to 0.1): frames compared, of them with the reference's stops lit, and where the lamps differ. */
type Tally = Map<number, { frames: number; lit: number; differ: number }>;

/** Drives `frames` (one step each, `frame(i)` its input) and tallies each street car's lamps against its own motion over its own time. */
const drive = (sim: Simulation, frames: number, frame: (i: number) => ReturnType<typeof input>): Tally => {
  const { p, transforms } = port();
  const sync = new RenderSync(p);
  const lights = new TailLights();
  const mine = new Map<EntityId, TailState>();
  // A car put back on its timetable out of sight (tens of metres in a step) moved by no speed of its own: left out after it.
  const landed = new Set<EntityId>();
  const tally: Tally = new Map();
  for (let i = 0; i < frames; i++) {
    sim.step(frame(i));
    sync.sync(sim.world, 1);
    const cars = [...sim.world].flatMap((e) => (e.vehicle ? [{ id: e.id, t: transforms.get(e.id)! }] : []));
    const pace = median(cars.flatMap(({ t }) => (t.ownSpeed !== undefined && t.ownSpeed > 2 ? [t.speed / t.ownSpeed] : [])));
    for (const { id, t } of cars) {
      lights.see(id, t);
      if (t.ownSpeed! > 2 && Math.abs(t.speed / t.ownSpeed! / pace - 1) > 0.01) landed.add(id);
    }
    lights.step(SIM_DT);
    const at = tally.get(Math.round(pace * 10) / 10) ?? { frames: 0, lit: 0, differ: 0 };
    tally.set(Math.round(pace * 10) / 10, at);
    for (const { id, t } of cars) {
      const s = mine.get(id) ?? tailsAt(t.position.x, t.position.z);
      mine.set(id, stepTails(s, t.position.x, t.position.z, t.yaw, t.ownSpeed!, SIM_DT * pace));
      if (landed.has(id)) continue;
      at.frames++;
      at.lit += stopLit(s) ? 1 : 0;
      at.differ += stopLit(s) !== (lights.rear(id, 0).tail === 1) ? 1 : 0;
    }
  }
  return tally;
};

describe("G-1790: a street car's stops over its own time, on the street's traffic slowed and catching up", () => {
  it("lights them as its own motion does while scanning (0.6), catching up (1.3) and after (1)", () => {
    // The scanner held 5 s: the traffic's clock 2 s behind, made up at the hurry in 6.7 s, then the day's.
    const tally = drive(street(), steps(16), (i) => input({ scan: i < steps(5) }));
    for (const pace of [SCAN_TIME_SCALE, HURRY, 1]) {
      const at = tally.get(pace)!;
      expect(at.frames).toBeGreaterThan(steps(1.5) * 10);
      expect(at.differ).toBe(0);
    }
    // Cars braking through it, the scan included.
    expect(tally.get(SCAN_TIME_SCALE)!.lit).toBeGreaterThan(steps(0.5));
  });

  it("lights them as its own motion does in the overdrive (0.3) and catching up after it", () => {
    // Its 4 s window: 2.8 s behind, made up in 9.3 s at the hurry.
    const tally = drive(street(), steps(OVERDRIVE.duration + 10), (i) => input({ ability: i === 0 }));
    for (const pace of [OVERDRIVE.enemyTimeScale, HURRY]) {
      const at = tally.get(pace)!;
      expect(at.frames).toBeGreaterThan(steps(1.5) * 10);
      expect(at.differ).toBe(0);
    }
    expect(tally.get(OVERDRIVE.enemyTimeScale)!.lit).toBeGreaterThan(steps(0.25));
  });
});
