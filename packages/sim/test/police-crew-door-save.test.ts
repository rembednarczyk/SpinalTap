import { beforeAll, describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import type { Simulation } from "../src";
import { called, carOf, load, saveOf, stage, tenOClock, unitOf } from "./police-crew-scene";

/*
 * The doors of a patrol car on a call through a save (G-1295): half up or half down when saved, they load as they were
 * and move on as in the game that was not saved, each step the same angle.
 */

beforeAll(() => void tenOClock());

const doorsOf = (sim: Simulation): [number, number] => {
  const { door, doorR } = carOf(sim)!.car;
  return [door, doorR];
};
const moving = (d: readonly number[]): boolean => d.some((x) => x > 0 && x < 1);

/** The saves of a call of `seed` every 5th step a door of the car is on its way, with the doors then and in each of the 40 steps after. */
const played = (seed: number): { save: SaveSnapshot; clip: string; after: [number, number][] }[] => {
  const sim = called(seed);
  const all: { save: SaveSnapshot | null; clip: string; doors: [number, number] }[] = [];
  let n = 0;
  for (let i = 0; i < 80 * 60 && stage(sim) !== "return"; i++) {
    sim.step();
    if (!carOf(sim)) continue;
    const doors = doorsOf(sim);
    const saves = moving(doors) && n++ % 5 === 0;
    all.push({ save: saves ? saveOf(sim) : null, clip: unitOf(sim)!.acts[0]?.act.kind ?? "none", doors });
  }
  return all.flatMap((s, i) => (s.save ? [{ save: s.save, clip: s.clip, after: all.slice(i, i + 41).map((o) => o.doors) }] : []));
};

describe("a patrol car's doors through a save (G-1295)", () => {
  for (const seed of [3, 17])
    it(`load at the angle they were at, and move on the same: going up, coming down, after the clip (seed ${seed})`, () => {
      const saves = played(seed);
      // Up and down as they got out, after the clip too, and up and down as they got in.
      expect(new Set(saves.map((s) => s.clip))).toEqual(new Set(["exit", "none", "enter"]));
      for (const { save, clip, after } of saves) {
        const sim = load(save);
        const got = after.map((_, k) => {
          if (k > 0) sim.step();
          return doorsOf(sim);
        });
        expect(got, clip).toEqual(after);
      }
    });

  it("a save from before v70 has no angle: its doors load up for a clip played at them, as before (seed 3)", () => {
    const sim = called(3);
    while (doorsOfOrShut(sim)[0] < 0.4) sim.step();
    const save = saveOf(sim);
    const old = { ...save, police: { ...save.police!, units: save.police!.units.map(({ doors: _, ...u }) => u) } };
    expect(doorsOf(load(old))).toEqual([1, 1]);
  });
});

const doorsOfOrShut = (sim: Simulation): [number, number] => (carOf(sim) ? doorsOf(sim) : [0, 0]);
