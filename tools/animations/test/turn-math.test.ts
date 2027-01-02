import { describe, expect, it } from "vitest";
import { LEG_JOINTS, type LegJoint, type RawClip, atOnePace } from "../src/clip-math.ts";
import { crouchLegsModule, toTurnSteps } from "../src/turn-math.ts";

/* The crouched legs of the rifle pack for the engine (ADR-0145 stage 5a): a walk over hips that go evenly, and the steps of a turn on the spot. */

type V3 = readonly [number, number, number];
const clip = (frames: number, hips: (f: number) => V3, joint: (j: "hip" | "knee" | "ankle" | "toe", side: -1 | 1, f: number) => V3, hipsEnd: V3): RawClip => {
  const row = (of: (f: number) => V3): number[] => Array.from({ length: frames }, (_, f) => of(f)).flat();
  const joints = Object.fromEntries(LEG_JOINTS.map((j) => [j, row((f) => joint(j.slice(0, -1) as "hip", j.endsWith("L") ? -1 : 1, f))])) as Record<LegJoint, number[]>;
  return { cycle: 1, frames, hips: row(hips), joints, hipsEnd };
};
const at = (row: readonly number[], f: number): V3 => [row[f * 3]!, row[f * 3 + 1]!, row[f * 3 + 2]!];
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("a crouched walk at one pace", () => {
  // Two metres ahead in a loop of eight, the hips swaying 6 cm ahead and behind and 3 cm aside, the knees bent ahead.
  const FRAMES = 8;
  const sway = (f: number): readonly [number, number] => [0.03 * Math.cos((Math.PI * f) / 4), 0.06 * Math.sin((Math.PI * f) / 4) + 0.02];
  const hips = (f: number): V3 => [sway(f)[0], 0.7 + 0.01 * f, f / 4 + sway(f)[1]];
  const ankle = (side: number, f: number): V3 => [side * 0.1, 0.08, f / 4 + side * 0.2];
  /** Thigh and shin of 0.45 each, whatever the way between the hip and the ankle. */
  const joint = (j: string, side: -1 | 1, f: number): V3 => {
    const hip: V3 = [hips(f)[0] + side * 0.1, hips(f)[1], hips(f)[2]];
    if (j === "hip") return hip;
    const a = ankle(side, f);
    if (j === "ankle") return a;
    if (j === "toe") return [a[0], 0, a[2] + 0.1];
    const line: V3 = [a[0] - hip[0], a[1] - hip[1], a[2] - hip[2]];
    const long = Math.hypot(...line);
    const ahead: V3 = [-line[0] * line[2], -line[1] * line[2], long ** 2 - line[2] ** 2];
    const k = Math.sqrt(0.45 ** 2 - (long / 2) ** 2) / Math.hypot(...ahead);
    return [hip[0] + line[0] / 2 + ahead[0] * k, hip[1] + line[1] / 2 + ahead[1] * k, hip[2] + line[2] / 2 + ahead[2] * k];
  };
  const raw = clip(FRAMES, hips, joint, [hips(0)[0], 0.7, 2 + hips(0)[2]]);
  const now = atOnePace(raw);

  it("the hips go evenly, as far as before, and as high", () => {
    for (let f = 0; f < FRAMES; f++) {
      const next = f + 1 < FRAMES ? at(now.hips, f + 1) : now.hipsEnd;
      expect(next[2] - at(now.hips, f)[2], `frame ${f}`).toBeCloseTo(0.25, 9);
      expect(next[0] - at(now.hips, f)[0]).toBeCloseTo(0, 9);
      expect(at(now.hips, f)[1]).toBe(at(raw.hips, f)[1]);
    }
    expect(now.hipsEnd[1]).toBe(raw.hipsEnd[1]);
    // In the middle of where they swayed: the same on the whole.
    for (const a of [0, 2]) expect(now.hips.filter((_, i) => i % 3 === a).reduce((x, y) => x + y)).toBeCloseTo(raw.hips.filter((_, i) => i % 3 === a).reduce((x, y) => x + y), 9);
  });

  it("the feet stay where they were; the legs keep their lengths and their knees their side", () => {
    for (const j of ["ankleL", "ankleR", "toeL", "toeR"] as const) expect(now.joints[j]).toEqual(raw.joints[j]);
    for (const s of ["L", "R"] as const)
      for (let f = 0; f < FRAMES; f++) {
        const [hip, knee, foot] = [at(now.joints[`hip${s}`], f), at(now.joints[`knee${s}`], f), at(now.joints[`ankle${s}`], f)];
        expect(hip[2] - at(now.hips, f)[2]).toBeCloseTo(0, 9);
        expect(far(hip, knee)).toBeCloseTo(0.45, 6);
        expect(far(knee, foot)).toBeCloseTo(0.45, 6);
        expect(knee[2] - (hip[2] + foot[2]) / 2, `${s} ${f}`).toBeGreaterThan(0.1);
      }
  });

  it("a leg too short for its foot is all but straight, and no number is lost", () => {
    const high = atOnePace(clip(FRAMES, hips, (j, side, f) => (j === "ankle" && f > 0 ? [side * 0.1, -0.6, f / 4] : joint(j, side, f)), raw.hipsEnd));
    expect(high.joints.kneeL.every(Number.isFinite)).toBe(true);
    expect(far(at(high.joints.hipL, 3), at(high.joints.kneeL, 3))).toBeCloseTo(0.45, 2);
  });
});

describe("the steps of a crouched turn", () => {
  const FRAMES = 31;
  const TURN = Math.PI / 2;
  const ramp = (f: number, from: number, to: number): number => Math.min(1, Math.max(0, (f - from) / (to - from)));
  /** The left foot goes round in frames 5 to 12 up 10 cm and a fifth further out, the right one in 15 to 25; the hips all the while. `way`: 1 about the axes as the engine's yaw is not. */
  const turn = (way: 1 | -1): RawClip => {
    const round = (v: V3, by: number): V3 => [v[0] * Math.cos(by) - v[2] * Math.sin(by), v[1], v[0] * Math.sin(by) + v[2] * Math.cos(by)];
    const goes = (side: -1 | 1, f: number): number => (side < 0 ? ramp(f, 5, 12) : ramp(f, 15, 25));
    const ankle = (side: -1 | 1, f: number): V3 => {
      const k = goes(side, f);
      const up = side < 0 ? 4 * k * (1 - k) : 0;
      return round([side * 0.2 * (1 + 0.2 * up), 0.08 + 0.1 * up, side * -0.1 * (1 + 0.2 * up)], way * TURN * k);
    };
    const hip = (side: -1 | 1, f: number): V3 => round([side * 0.1, 0.6, 0], way * TURN * ramp(f, 2, 28));
    return clip(FRAMES, () => [0, 0.6, 0], (j, side, f) => {
      if (j === "hip") return hip(side, f);
      const a = ankle(side, f);
      if (j === "ankle" || j === "toe") return a;
      const ahead = round([0, 0, 0.3], way * TURN * goes(side, f));
      const h = hip(side, f);
      return [(a[0] + h[0]) / 2 + ahead[0], 0.35, (a[2] + h[2]) / 2 + ahead[2]];
    }, [0, 0.6, 0]);
  };

  it.each([1, -1] as const)("tells for each foot when it stands and how it is carried, turning either way (%i)", (way) => {
    const steps = toTurnSteps(turn(way));
    expect(steps.turn).toBeCloseTo(TURN, 3);
    expect([steps.frames, steps.cycle]).toEqual([FRAMES, 1]);
    for (const row of [steps.hips, steps.feet[0].round, steps.feet[1].round]) {
      expect([row[0], row.at(-1)]).toEqual([0, 1]);
      row.forEach((v, f) => expect(v).toBeGreaterThanOrEqual(row[f - 1] ?? 0));
    }
    const [left, right] = steps.feet;
    // One after the other, and neither goes while it stands.
    expect([left.round[5], left.round[12], right.round[12], right.round[16], right.round[25]]).toEqual([0, 1, 0, 0, 1]);
    expect(left.round[8]).toBeGreaterThan(0.2);
    expect(left.round[8]).toBeLessThan(0.5);
    for (const foot of steps.feet) for (const row of [foot.lift, foot.out, foot.knee]) for (const f of [0, 2, 4, 13, 14, 28, 30]) expect(row[f], `frame ${f}`).toBe(0);
    expect(Math.max(...left.lift)).toBeGreaterThan(0.05);
    expect(Math.max(...left.out)).toBeGreaterThan(0.1);
    expect(Math.max(...left.out)).toBeLessThan(0.2);
    expect(Math.max(...right.lift)).toBe(0);
    expect(Math.max(...right.out.map(Math.abs))).toBeLessThan(0.002);
  });

  it("a knee that swings out is told about the line from the hip to the ankle, a right-handed turn about it", () => {
    // Nothing turns but for the hips' line and the left foot at once; the knee goes from ahead to 0.5 to the side and back.
    const raw = turn(1);
    const swung = raw.joints.kneeL.map((v, i) => {
      const [f, a] = [Math.floor(i / 3), i % 3];
      const k = f > 5 && f < 12 ? Math.sin((Math.PI * (f - 5)) / 7) : 0;
      return a === 0 ? v + 0.2 * k : v;
    });
    const [plain, out] = [toTurnSteps(raw), toTurnSteps({ ...raw, joints: { ...raw.joints, kneeL: swung } })];
    const more = out.feet[0].knee.map((v, f) => v - plain.feet[0].knee[f]!);
    expect(Math.max(...more.map(Math.abs))).toBeGreaterThan(0.2);
    // From ahead (+Z) to the right (+X) is a right-handed turn about up, so about a line that points down it is negative.
    expect(more[8]!).toBeLessThan(-0.1);
    expect(out.feet[1].knee).toEqual(plain.feet[1].knee);
  });

  it("writes the engine's table: a line for each clip and where it is from", () => {
    const text = crouchLegsModule({}, { crouchTurnLeft: toTurnSteps(turn(1)) }, { crouchTurnLeft: "a/turn.fbx" });
    expect(text).toContain("// Sources: crouchTurnLeft <- a/turn.fbx.");
    expect(text).toMatch(/export const CROUCH_TURNS = \{\n {2}crouchTurnLeft: \{"cycle":1,.*\},\n\} as const/);
  });
});
