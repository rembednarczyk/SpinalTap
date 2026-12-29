import { beforeAll, expect, it } from "vitest";
import type { EntityId } from "../../../packages/core/src/index.ts";
import { fingerStage } from "../../../packages/engine/test/finger-measure.ts";
import { type Picture, dressHer, playTake } from "../src/porownaj/granie.ts";
import { TAKES } from "../src/porownaj/takes.ts";

/*
 * How high the heroine's head, hips and boots are and how her hands lie in the movements that show every bone of their clips
 * (G-2252), against the originals: what was looked over in the film and may not come back.
 */
const take = (name: string) => TAKES.find((t) => t.name === name)!;
/** The original's head over the ground (cm, a leg of 82) at seconds of its clip: X Bot under `Stand Up` and `Getting Up`. */
const HEADS = {
  "wstawanie-powalony": [[4.13, 69], [4.3, 71], [4.42, 74], [4.53, 76], [4.7, 77], [4.92, 78], [5.09, 80], [5.26, 86], [5.43, 102], [5.6, 120]],
  "wstawanie-ogluszony": [[0.88, 23], [1.11, 31], [1.34, 41], [1.58, 49], [1.81, 57], [2.04, 60], [2.27, 62], [2.5, 61], [2.74, 63], [2.97, 72], [3.2, 82], [3.43, 93]],
} as const;
const originalHead = (name: keyof typeof HEADS, at: number): number | null => {
  const rows = HEADS[name];
  const k = rows.findIndex(([t]) => t >= at);
  if (k < 1) return null;
  const [[t0, a], [t1, b]] = [rows[k - 1]!, rows[k]!];
  return a + ((b - a) * (at - t0)) / (t1 - t0);
};

/** The same at 60 pictures a second: the hand is down before it has its weight, and that let it go at once. */
const QUICK = "wstawanie-powalony, 60 kl./s";
const seen: Record<string, Picture[]> = {};
/** The roll at three moments of the step before it: which foot she runs on decides which boot comes down first. */
const ROLLS = [0, 0.26, 0.44];
beforeAll(async () => {
  const stage = fingerStage(() => 1 as EntityId);
  const asked = [take("bieg"), take("wstawanie-powalony"), take("wstawanie-ogluszony"), ...ROLLS.map((by) => ({ ...take("przewrot"), name: `przewrot ${by}`, before: take("przewrot").before + by }))];
  asked.forEach((t, i) => dressHer(stage, (i + 1) as EntityId, t));
  const quick = { ...take("wstawanie-powalony"), name: QUICK };
  dressHer(stage, (asked.length + 1) as EntityId, quick);
  await stage.ready();
  seen[QUICK] = playTake(stage, (asked.length + 1) as EntityId, quick, 60, "hands", 2.58, 3.4);
  asked.forEach((t, i) => {
    const up = t.name.startsWith("wstawanie");
    seen[t.name] = playTake(stage, (i + 1) as EntityId, t, up ? 30 : 60, up ? "hands" : t.name === "bieg" ? "none" : "boots", t.name.startsWith("przewrot") ? 0.7 : t.name === "wstawanie-powalony" ? 2.6 : 0, up ? (t.name === "wstawanie-powalony" ? 3.9 : 2.3) : t.name === "bieg" ? 1.5 : 0.9);
  });
}, 20_000);

const steps = (v: readonly number[]): number[] => v.slice(1).map((x, i) => x - v[i]!);
/** The ways up and down between one turn and the next. */
const ways = (v: readonly number[]): number[] => {
  const out: number[] = [];
  for (const by of steps(v)) {
    if (out.length > 0 && Math.sign(out.at(-1)!) === Math.sign(by)) out[out.length - 1]! += by;
    else out.push(by);
  }
  return out;
};

it("her head goes up and down once a step of the run, as high as the original's", () => {
  const head = seen["bieg"]!.map((p) => p.head);
  // The first and the last way are cut off by the take.
  const nods = ways(head).slice(1, -1).map(Math.abs);
  expect(nods.filter((by) => by > 0.5 && by < 5)).toEqual([]);
  expect(Math.max(...head) - Math.min(...head)).toBeGreaterThan(6.5);
  expect(Math.max(...head) - Math.min(...head)).toBeLessThan(9.5);
});

it("her hips go no faster than 2 cm a picture at a run", () => {
  expect(Math.max(...steps(seen["bieg"]!.map((p) => p.hips)).map(Math.abs))).toBeLessThan(2);
});

it.each(ROLLS)("comes up from a roll on a boot (%s s into the step)", (by) => {
  const up = seen[`przewrot ${by}`]!;
  expect(Math.max(...up.map((p) => Math.min(...p.boots)))).toBeLessThan(2);
  expect(Math.min(...up.map((p) => Math.min(...p.boots)))).toBeGreaterThan(-2);
  // No faster than she came up before, some 9 cm a picture at 60 a second.
  expect(Math.max(...steps(up.map((p) => p.head)))).toBeLessThan(9);
});

it.each(["wstawanie-powalony", "wstawanie-ogluszony"] as const)("%s: her head is no more than 10 cm under the original's", (name) => {
  const under = seen[name]!.flatMap((p) => {
    const was = p.clip === null ? null : originalHead(name, p.clip);
    return was === null ? [] : [was - p.head];
  });
  expect(under.length).toBeGreaterThan(20);
  expect(Math.max(...under)).toBeLessThan(10.5);
});

it.each(["wstawanie-powalony", QUICK])("%s: lets go of the ground as the original does, and does not go back down", (name) => {
  const all = seen[name]!;
  const off = all.find((p) => p.t > 2.5 && p.hands![1].low > 2)!;
  expect(off.t).toBeGreaterThan(3.17);
  expect(off.t).toBeLessThan(3.34);
  expect(Math.min(...steps(all.filter((p) => p.t > 2.9 && p.t < 3.8).map((p) => p.head)))).toBeGreaterThan(-1);
});

/** While a hand is leant on (s), and the furthest it moves over the ground then (cm): she is drawn up over the hand that is under her, as in the film that was taken. */
const LEANT = [["wstawanie-powalony", 1, 2.6, 3.05, 7], [QUICK, 1, 2.6, 3.05, 9], ["wstawanie-ogluszony", 0, 0.29, 1.01, 2], ["wstawanie-ogluszony", 1, 0.29, 1.31, 11]] as const;
it.each(LEANT)("%s, hand %i: lies flat from %d to %d s and goes no further than %d cm", (name, side, from, to, slides) => {
  const down = seen[name]!.filter((p) => p.t > from && p.t < to).map((p) => p.hands![side]);
  expect(down.length).toBeGreaterThan(11);
  expect(Math.max(...down.map((h) => h.palm))).toBeLessThan(15);
  expect(Math.max(...down.map((h) => h.wrist))).toBeLessThan(96);
  expect(Math.min(...down.map((h) => h.low))).toBeGreaterThan(-1.5);
  expect(Math.max(...down.map((h) => h.low))).toBeLessThan(2.5);
  const [a, b] = [0, 1].map((k) => down.map((h) => h.at[k as 0 | 1])) as [number[], number[]];
  expect(Math.hypot(Math.max(...a) - Math.min(...a), Math.max(...b) - Math.min(...b))).toBeLessThan(slides);
});

it("stands on hands as far apart as her arms let her, getting up off her chest", () => {
  const apart = seen["wstawanie-ogluszony"]!.filter((p) => p.t > 0.3 && p.t < 0.6).map(({ hands }) => Math.hypot(hands![0].at[0] - hands![1].at[0], hands![0].at[1] - hands![1].at[1]));
  expect(Math.min(...apart)).toBeGreaterThan(38.5);
  expect(Math.max(...apart)).toBeLessThan(44);
});
