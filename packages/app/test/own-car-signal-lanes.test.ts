import { describe, expect, it } from "vitest";
import { type Step, RATES, drive, laneChange, laneChanges, mirrored, outAt } from "./fixtures/own-car-drive";

/**
 * Her car's indicator against her car's own model (ADR-0134 stage 4, G-1842, G-1843): no lane change off the keyboard
 * puts it out, at any speed, tap, pause between the taps or frame rate of the grid, while a turn at a crossing and a
 * roundabout's exit still do. The grid: 10..50 km/h every 2 km/h, taps of 0.3..0.9 s, 0.3..1.2 s between them, at 15, 30
 * and 60 frames a second; a lane change is one that ends 3..5.5 m across (`CANCEL_ASIDE` in `own-car-lamps.ts`).
 */

const range = (from: number, to: number, by: number): number[] =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => +(from + i * by).toFixed(2));
const TAPS = range(0.3, 0.9, 0.1);
const PAUSES = range(0.3, 1.2, 0.1);

/**
 * Every lane change of the grid at `speeds` km/h, its name and its drive, 3..5.5 m across. Those 6.5 m across before the
 * right key are not driven on (the grid's 3..5.5 m ones are at most 4.5 m across there).
 */
const lanes = (speeds: readonly number[]): { name: string; steps: Step[] }[] =>
  speeds
    .flatMap((v) => laneChanges(v, TAPS, PAUSES, 6.5).map(({ tap, pause, steps }) => ({ name: `${v} km/h, tap ${tap} s, pause ${pause} s`, steps })))
    .filter(({ steps }) => Math.abs(steps.at(-1)![2]) >= 3 && Math.abs(steps.at(-1)![2]) <= 5.5);

/** The lane changes among `cases` that put it out, on either side, at any of the frame rates. */
const putOut = (cases: readonly { name: string; steps: Step[] }[]): string[] =>
  cases.flatMap(({ name, steps }) =>
    RATES.flatMap((every) =>
      [outAt(-1, steps, every), outAt(1, mirrored(steps), every)].some((t) => t !== null) ? [`${name}, ${60 / every} fps`] : [],
    ),
  );

describe("her car's indicator through a lane change off the keyboard (G-1842)", () => {
  // Split by speed, each under its time.
  for (const from of range(10, 46, 6)) {
    const speeds = range(from, from + 4, 2);
    it(`stays on at ${speeds[0]}..${speeds.at(-1)} km/h`, () => {
      const cases = lanes(speeds);
      expect(cases.length).toBeGreaterThan(15);
      expect(putOut(cases)).toEqual([]);
    });
  }

  it("stays on in the lane changes the verifier found to put it out at 3 m of run (round 1)", () => {
    const found = [
      { name: "22 km/h, tap 0.7 s, pause 0.7 s (4.8 m, 36.8°)", steps: drive(22, laneChange(0.7, 0.7)) },
      { name: "20 km/h, tap 0.7 s, pause 0.7 s (4.5 m)", steps: drive(20, laneChange(0.7, 0.7)) },
      { name: "20 km/h, tap 0.7 s, pause 0.8 s (5.3 m)", steps: drive(20, laneChange(0.7, 0.8)) },
      { name: "15 km/h, tap 0.8 s, pause 1.2 s", steps: drive(15, laneChange(0.8, 1.2)) },
      { name: "15 km/h, tap 0.9 s, pause 0.9 s", steps: drive(15, laneChange(0.9, 0.9)) },
      { name: "10 km/h, tap 1.1 s, pause 1.2 s (4.1 m)", steps: drive(10, laneChange(1.1, 1.2)) },
    ];
    for (const { steps } of found) expect(Math.abs(steps.at(-1)![2])).toBeGreaterThan(3);
    expect(putOut(found)).toEqual([]);
  });
});

describe("her car's indicator after a turn and a roundabout's exit (G-1842, G-1843)", () => {
  it("goes out after a turn left at a crossing at 10..30 km/h, the key held till 83°, under 1.2 s after letting go", () => {
    for (const v of range(10, 30, 2)) {
      let back: number | null = null;
      const steps = drive(v, (t, turn) => {
        if (back === null && turn >= 1.45) back = t;
        return back === null ? { moveX: -1 } : t < back + 3 ? {} : null;
      });
      for (const every of RATES) {
        const out = outAt(-1, steps, every);
        expect(out, `${v} km/h, ${60 / every} fps`).not.toBeNull();
        expect(out! - back!, `${v} km/h, ${60 / every} fps`).toBeGreaterThan(0);
        expect(out! - back!, `${v} km/h, ${60 / every} fps`).toBeLessThan(1.2);
        expect(outAt(1, mirrored(steps), every)).toBe(out);
      }
    }
  });

  it("goes out after a roundabout's exit with the right signalled while circling left, not before it", () => {
    for (const v of [15, 25])
      for (const ring of [0.5, 1, 1.9, 2.5])
        for (const exit of [0.65, 1.2]) {
          // Round to the left on the pad's stick held full, `ring` half-turns; out with the right key held till the
          // heading turned `exit` rad right of its far end to the left; then straight.
          let phase = 0;
          let least = 0;
          let gone = 0;
          const steps = drive(
            v,
            (t, turn, car) => {
              least = Math.min(least, -turn);
              if (phase === 0 && turn < ring * Math.PI) {
                const slow = Math.hypot(car.vel.x, car.vel.z) < v / 3.6;
                return { drive: { throttle: slow ? 0.4 : 0, brake: 0, steer: 1, handbrake: false } };
              }
              if (phase < 2 && -turn - least < exit) {
                phase = 1;
                return { moveX: 1 };
              }
              if (phase < 2) [phase, gone] = [2, t];
              return t < gone + 3 ? {} : null;
            },
            60,
          );
          for (const every of RATES) {
            const out = outAt(1, steps, every);
            const at = `${v} km/h, ring ${ring}π, exit ${exit} rad, ${60 / every} fps`;
            expect(out, at).not.toBeNull();
            expect(out! - gone, at).toBeGreaterThan(0);
            expect(out! - gone, at).toBeLessThan(2.5);
          }
        }
  });
});
