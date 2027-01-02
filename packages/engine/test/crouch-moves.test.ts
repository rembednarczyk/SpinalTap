import { afterEach, expect, it } from "vitest";
import { ENEMY_TYPES, WEAPON_CATALOG, appearanceOfEnemy } from "@seki/core";
import { startStagger } from "../src/renderer/characters";
import { ROLL_TIME } from "../src/renderer/clips/roll-clips";
import { ANKLE_L, ANKLE_R, CROUCHED, type Course, DEG, type Frame, HEAD, HIPS, KNEE_L, KNEE_R, SEKI, TOE_L, type Told, crouchCourse, goes, swept } from "./crouch-course";

/*
 * Into the crouched walk and the kneel and out of them by all else the game does (ADR-0145 stage 5a): a low cover, a roll, a landing, a gun
 * raised, a fall, a death, and her body out of sight in first person. No joint jumps and no boot goes into the ground.
 */

let c: Course | null = null;
afterEach(() => {
  c?.close();
  c = null;
});
const clamp = (v: number): number => Math.min(1, Math.max(0, v));
/** The most of each joint over the figure's own way in a sixtieth of a second (cm). */
const most = (f: readonly Frame[], at: readonly { x: number; y: number; z: number }[], fps: number): Record<string, number> => {
  const own = f.map((q, i): Frame => ({ ...q, joints: q.joints.map((j) => j.subtractFromFloats(at[i]!.x, at[i]!.y, at[i]!.z)) }));
  return Object.fromEntries(([["hips", HIPS], ["head", HEAD], ["kneeL", KNEE_L], ["kneeR", KNEE_R], ["ankleL", ANKLE_L], ["ankleR", ANKLE_R]] as const).map(([name, j]) => [name, 100 * Math.max(...goes(own, j)) * (fps / 60)]));
};
const play = (course: Course, fps: number, seconds: number, told: (t: number) => Told, from = 0): { most: Record<string, number>; low: number; f: Frame[] } => {
  const at: { x: number; y: number; z: number }[] = [];
  const f: Frame[] = [];
  for (let i = -Math.round(1.5 * fps); i < Math.round(seconds * fps); i++) {
    const q = course.step(told(i / fps), 1 / fps);
    if (i < Math.round(from * fps) - 1) continue;
    f.push({ t: i / fps, ...q });
    at.push({ x: course.at.x, y: course.at.y, z: course.at.z });
  }
  return { most: most(f, at, fps), low: 100 * Math.min(...f.map((q, i) => Math.min(...q.boots, 9) + (at[i]!.y > 0 ? 1 : 0))), f };
};

const cover = (amount: number): Told => ({ cover: { amount, lateral: 0, low: true } });
/** The name, how long, what the simulation tells, from when on it is looked at, and the most a joint goes in a sixtieth of a second (cm): no more than with the legs of before. */
const MOVES: readonly (readonly [string, number, (t: number) => Told, number, { hips: number; head: number; knees: number; ankles: number; low: number }])[] = [
  ["out of the walk behind a low cover and on from it", 2.6, (t) => ({ speed: t < 0 || t > 1.6 ? CROUCHED : 0, crouch: 1, ...(t >= 0 && t <= 1.6 ? cover(Math.min(clamp(t / 0.25), clamp((1.6 - t) / 0.25))) : {}) }), 0, { hips: 5.5, head: 7, knees: 7.5, ankles: 10, low: -1 }],
  ["off the knee into a roll and on crouched", 1.8, (t) => (t < 0 ? { speed: 0, crouch: 1 } : t < ROLL_TIME ? { speed: 5, crouch: 1, moves: { roll: t } } : { speed: CROUCHED, crouch: 1 }), ROLL_TIME + 0.05, { hips: 7, head: 9, knees: 9, ankles: 12, low: -2 }],
  ["down from a jump into the crouch", 1.6, (t) => (t < 0.35 ? { speed: CROUCHED, crouch: 0, air: t < 0 ? 0 : 3.4 - 20 * t } : { speed: t < 0.9 ? CROUCHED : 0, crouch: clamp((t - 0.35) / 0.22) }), 0.4, { hips: 7, head: 9, knees: 9, ankles: 12, low: -2 }],
  ["off an edge out of the crouched walk", 0.5, (t) => ({ speed: CROUCHED, crouch: 1 - clamp(t / 0.22), ...(t >= 0 ? { air: -20 * t } : {}) }), 0, { hips: 6, head: 9, knees: 10.5, ankles: 28, low: -5 }],
  ["up out of a step round", 1.4, (t) => ({ speed: 0, crouch: 1 - clamp((t - 0.45) / 0.22), yaw: 90 * DEG * swept(t, 0, 0.6) }), 0, { hips: 3, head: 3.5, knees: 8.5, ankles: 8.5, low: -0.5 }],
];

it.each(MOVES)("%s: no joint jumps", async (_, seconds, told, from, limit) => {
  c = await crouchCourse();
  for (const fps of [60, 30]) {
    const { most: m, low } = play(c, fps, seconds, told, from);
    expect(m.hips!, "hips").toBeLessThan(limit.hips);
    expect(m.head!, "head").toBeLessThan(limit.head);
    expect(Math.max(m.kneeL!, m.kneeR!), "knees").toBeLessThan(limit.knees);
    expect(Math.max(m.ankleL!, m.ankleR!), "ankles").toBeLessThan(limit.ankles);
    expect(low, "a boot in the ground").toBeGreaterThan(limit.low);
  }
});

it.each([["Seki", SEKI, null], ["a guard", { kind: "enemy", preset: "corpo", look: 5 } as const, ENEMY_TYPES.tessen_guard]] as const)("%s with a gun raised goes about, stops and turns crouched as without", async (_, who, guard) => {
  c = await crouchCourse(who, true);
  const gun = guard ? appearanceOfEnemy(guard) : null;
  if (gun) c.stage.views.setAppearance(c.id, gun);
  else c.stage.views.setAppearance(c.id, { ...appearanceOfEnemy(ENEMY_TYPES.tessen_guard), weapons: { ...appearanceOfEnemy(ENEMY_TYPES.tessen_guard).weapons, secondary: WEAPON_CATALOG.unity9.look, active: "secondary" } });
  const { most: m, low, f } = play(c, 60, 4.2, (t) => ({ speed: CROUCHED * (1 - swept(t, 1.5, 0.15)), crouch: 1, aim: 1, way: (t < 0.7 ? 90 : 225) * DEG, yaw: 90 * DEG * swept(t, 2.6, 0.7) }));
  expect(m.hips!).toBeLessThan(3);
  expect(Math.max(m.kneeL!, m.kneeR!)).toBeLessThan(10);
  expect(Math.max(m.ankleL!, m.ankleR!)).toBeLessThan(11);
  expect(low).toBeGreaterThan(-1);
  const turn = f.filter((q) => q.t > 2.6);
  for (const side of [0, 1] as const) expect(100 * Math.max(...turn.map((q) => q.boots[side])), `boot ${side} carried round`).toBeGreaterThan(3);
});

it("out of sight in first person she goes on all the same, and is shown again as she would have been", async () => {
  const told = (t: number): Told => ({ speed: t < 0.8 ? CROUCHED : 0, crouch: 1, way: 90 * DEG, yaw: 90 * DEG * swept(t, 1.5, 0.6) });
  const ends: Frame[] = [];
  for (const hidden of [false, true]) {
    c = await crouchCourse();
    c.stage.views.setBodyVisible(c.id, !hidden);
    c.go(60, 2, told);
    c.stage.views.setBodyVisible(c.id, true);
    ends.push({ t: 2, ...c.step(told(2), 1 / 60) });
    c.close();
  }
  c = null;
  ends[0]!.joints.forEach((j, i) => expect(j.subtract(ends[1]!.joints[i]!).length()).toBeLessThan(1e-6));
});

it("killed crouched, in any moment of a step or of a step round, she falls from where she is: no leg goes round the other way", async () => {
  const walks = [90, 270].flatMap((way) => [0, 0.1, 0.3, 0.5].map((at) => [at, (): Told => ({ speed: CROUCHED, crouch: 1, way: way * DEG })] as const));
  for (const [at, told] of [...walks, [0.3, (t: number): Told => ({ speed: 0, crouch: 1, yaw: 90 * DEG * swept(t, 0, 0.6) })] as const]) {
    c = await crouchCourse();
    const f = c.go(60, at + 0.05, told, 1);
    const nodes = ["C_Hips", "L_LowerLeg", "R_LowerLeg", "L_Foot", "R_Foot"].map((b) => c!.stage.scene.getTransformNodeByName(`e1-m-J_Bip_${b}`)!);
    c.stage.views.despawn(c.id, true);
    let was = [HIPS, KNEE_L, KNEE_R, ANKLE_L, ANKLE_R].map((j) => f.at(-1)!.joints[j]!);
    let far = 0;
    for (let i = 0; i < 70; i++) {
      c.stage.views.update(1 / 60);
      c.rig.root.computeWorldMatrix(true);
      const now = nodes.map((n) => n.computeWorldMatrix(true).getTranslation().clone());
      far = Math.max(far, ...now.map((p, k) => p.subtract(was[k]!).length()));
      was = now;
    }
    expect(far, `${at} s in`).toBeLessThan(0.18);
    expect(was[0]!.y).toBeLessThan(0.5);
    expect(Math.min(...was.map((p) => p.y))).toBeGreaterThan(-0.02);
    c.close();
  }
  c = null;
});

it("stopped at a high wall she goes into its cover at once, not by way of the knee", async () => {
  c = await crouchCourse();
  const { f } = play(c, 60, 1.5, (t) => ({ speed: t < 0 ? CROUCHED : 0, crouch: 1, ...(t >= 0 ? { cover: { amount: clamp(t / 0.25), lateral: 0, low: false } } : {}) }));
  // The left leg, in front in the kneel, went 6.1 and 6.3 cm in a frame by way of it.
  expect(100 * Math.max(...goes(f.slice(1), KNEE_L))).toBeLessThan(5.4);
  expect(100 * Math.max(...goes(f.slice(1), TOE_L))).toBeLessThan(5.7);
});

it("hit as she stops, she is thrown out of her step at once: the way down onto the knee does not take the blow's place", async () => {
  c = await crouchCourse();
  const thrown = (way: number, hit: boolean): number[] => {
    c!.rig.stagger = 0;
    c!.go(60, 0, () => ({ speed: CROUCHED, crouch: 1, way: way * DEG }));
    if (hit) startStagger(c!.rig, 0.45);
    const from = c!.at.clone();
    return Array.from({ length: 8 }, () => c!.step({ speed: 0, crouch: 1 }, 1 / 60).joints[HEAD]!.subtract(from)).flatMap((v) => v.asArray());
  };
  for (const way of [0, 90, 180, 270]) {
    const [plain, struck] = [thrown(way, false), thrown(way, true)];
    const apart = Math.max(...plain.map((v, i) => 100 * Math.abs(v - struck[i]!)));
    expect(apart, `${way} degrees`).toBeGreaterThan(30);
  }
});

it("hit as she stops, in any moment of a step, the boot on its heel or its toes comes down flat and stays on the ground", async () => {
  c = await crouchCourse();
  for (let m = 0; m < 16; m++) {
    c.rig.stagger = 0;
    for (let i = 0; i < 50 + 3 * m; i++) c.step({ speed: CROUCHED, crouch: 1 }, 1 / 60);
    startStagger(c.rig, 0.45);
    // As high as it was on its heel, it stood 1.8 cm over the ground.
    for (let i = 0; i < 12; i++) expect(100 * Math.min(...c.step({ speed: 0, crouch: 1 }, 1 / 60).boots), `moment ${m}, frame ${i}`).toBeLessThan(1);
  }
});
