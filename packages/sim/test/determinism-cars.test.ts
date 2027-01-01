import { type DomainEvents } from "@seki/core";
import { describe, expect, it } from "vitest";
import { PIT_PREFIX } from "../src/world/police-pit";
import type { CarState } from "../src/world/vehicle/state";
import { pitScene } from "./police-pit-scene";
import { collect } from "./helpers";

/*
 * Determinism of the cars with physics on the road (G-1826): the golden hash's floor (`determinism.test.ts`) has no
 * car, so neither the crash of two cars' bodies (`collideCars`, `car-pair.ts`) nor Tessen's PIT (`police-pit.ts`) moved
 * any hash. Here the PIT's scene on Grafa (`police-pit-scene.ts`, seed 3, traffic and crowd off) is played through the
 * whole PIT: the unit's turn into her car, the bodies' crash, and its 20 s out to its flag's lowering.
 *
 * The hash is of the cars' and the units' state and the domain's flags, not of the save: the floor's golden hash already
 * guards the save, and a save's version alone (each bump moves it) would move this one with no rule of the cars changed.
 * Update it only by hand (`vitest -u`), with the rule that changed it in the commit, as the floor's golden hash.
 */

/** 20 s of the PIT at 60 steps a second, and the step its flag goes in. */
const STEPS = 20 * 60 + 1;
/** Its turn into her car: 0.6 s, the steps at 0 .. 0.583 s (`police-pit.test.ts`). */
const STEER_STEPS = 36;

/** FNV-1a of the JSON, numbers to 1e-4 (as `stateHash`). */
const hashOf = (value: unknown): string => {
  const json = JSON.stringify(value, (_k, v: unknown) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v));
  let h = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    h ^= json.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};

interface PitRun {
  readonly hash: string;
  /** The car-into-car hits of her car and the unit's, each way (`VehicleHit` with the other car). */
  readonly pairHits: number;
  readonly theirHits: number;
  /** The steps the unit drove with the PIT's wheel (its assists off). */
  readonly steer: number;
  /** Every PIT flag seen, and the last step one was up. */
  readonly flags: ReadonlySet<string>;
  readonly lastUp: number;
  readonly upAtEnd: boolean;
}

const pitRun = (): PitRun => {
  const s = pitScene();
  const hits = collect<DomainEvents["VehicleHit"]>(s.sim, "VehicleHit");
  const flags = new Set<string>();
  let [steer, lastUp] = [0, -1];
  for (let i = 0; i < STEPS; i++) {
    s.step();
    if (s.u.assist === "off") steer++;
    const up = s.sim.domain.flags.filter((f) => f.startsWith(PIT_PREFIX));
    for (const f of up) flags.add(f);
    if (up.length > 0) lastUp = i;
  }
  const cars = (s.sim.world.with("car").entities as { id: number; car: CarState }[]).map((e) => ({ id: e.id, car: e.car })).sort((a, b) => a.id - b.id);
  const state = { tick: s.sim.tick, cars, units: s.sim.session.police.units, flags: s.sim.domain.flags };
  const between = (from: number, to: number): number => hits.filter((h) => h.vehicleId === from && h.other === to).length;
  return {
    hash: hashOf(state),
    pairHits: between(s.her.id, s.unit.id),
    theirHits: between(s.unit.id, s.her.id),
    steer,
    flags,
    lastUp,
    upAtEnd: s.sim.domain.flags.some((f) => f.startsWith(PIT_PREFIX)),
  };
};

describe("determinism of cars with physics on the road (G-1826)", () => {
  // The first run is both tests', the second only of the one that compares them (the two in one test took up to 81% of the limit in CI).
  let first: PitRun | undefined;
  const firstRun = (): PitRun => (first ??= pitRun());

  it("a whole PIT on Grafa, the two bodies' crash in it, ends at the recorded hash", () => {
    const a = firstRun();
    // The run goes through both: the bodies' crash each way, and one PIT from its turn to its flag's lowering 20 s on.
    // Soft, so a run that misses one still shows whether the hash moved with it (`docs/mutacje/g1826.json`).
    expect.soft(a.pairHits).toBeGreaterThan(0);
    expect.soft(a.theirHits).toBeGreaterThan(0);
    expect.soft(a.steer).toBe(STEER_STEPS);
    expect.soft(a.flags.size).toBe(1);
    expect.soft(a.lastUp).toBe(STEPS - 2);
    expect.soft(a.upAtEnd).toBe(false);
    // G-1391: a unit keeps who sits in its car (`seats`), the one field that moves it: without it the run hashes to 6aed1fa6, the golden of before.
    expect(a.hash).toMatchInlineSnapshot(`"d115706c"`);
  });

  it("ends the same twice", () => {
    expect(pitRun().hash).toBe(firstRun().hash);
  });
});
