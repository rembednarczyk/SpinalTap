import { MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { startStagger } from "../src/renderer/characters";
import { noteHit } from "../src/renderer/clips/death-clips";
import { fullShown } from "../src/renderer/clips/full-pose";
import { setFullLevel } from "../src/renderer/clips/full-share";
import { ROLL_TIME } from "../src/renderer/clips/roll-clips";
import { type Doing, armScene, worldOf } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/*
 * What the bodies of the cast, longer, thicker and otherwise bound than the heroine's, are held to in the clips with every
 * bone (G-2252): in a roll, at a stop, getting up, with a pistol, limping and shot as they walk.
 */

let s: ReturnType<typeof armScene>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});

type Dressed = Awaited<ReturnType<ReturnType<typeof armScene>["dressed"]>>;
const OUT: Doing = { with: { unconscious: true } };
const rolls = (i: number): Doing => ({ speed: 4, with: { crouch: 1, moves: { roll: i / 30 } } as Partial<Transform> });

/** Where its hands, elbows, head and feet are off the root (mm). */
const placesOf = (d: Dressed): number[] => {
  d.rig.root.computeWorldMatrix(true);
  const root = d.rig.root.getAbsolutePosition();
  const head = d.rig.root.getDescendants(false).find((n) => n.name.endsWith("J_Bip_C_Head"))!;
  return [d.bones[0].wrist, d.bones[1].wrist, d.bones[0].elbow, d.bones[1].elbow, head as typeof d.bones[0]["wrist"], d.legs[0]![2]!, d.legs[1]![2]!].flatMap((n) => worldOf(n).subtract(root).asArray().map((v) => Math.round(v * 1000)));
};
/** The furthest two of them are apart (mm). */
const apart = (a: readonly number[], b: readonly number[]): number => (a.length === b.length ? Math.max(...a.map((v, i) => Math.abs(v - b[i]!))) : Infinity);

/** Who does what: before it, frame by frame, and in which frames it is looked at. */
type Take = readonly [who: string, begin: (d: Dressed) => void, doing: (i: number) => Doing, pictures: readonly number[]];
const TAKES: Readonly<Record<string, Take>> = {
  "ganger, a roll": ["ganger", (d) => s.go(d, { speed: 4 }, 20), rolls, [6, 12, 16, 20]],
  "mori, a roll": ["mori", (d) => s.go(d, { speed: 4 }, 20), rolls, [6, 12, 16, 20]],
  "mori, woken": ["mori", (d) => s.go(d, OUT, 45), () => ({}), [5, 14, 30, 50, 70]],
  "goro, woken": ["goro", (d) => s.go(d, OUT, 45), () => ({}), [5, 14, 30, 50, 70]],
  "goro, knocked down and up": ["goro", (d) => startStagger(d.rig, MELEE_KNOCKDOWN), () => ({}), [60, 75, 90, 100]],
  // On his hands and knees, propping himself up, his hips on their way up, and the clip giving way to his stand.
  "tomo, woken": ["tomo", (d) => s.go(d, OUT, 80), () => ({}), [6, 9, 14]],
  "tomo, knocked down and up": ["tomo", (d) => startStagger(d.rig, MELEE_KNOCKDOWN), () => ({}), [49, 51]],
  "kaito, knocked down and up": ["kaito", (d) => startStagger(d.rig, MELEE_KNOCKDOWN), () => ({}), [109, 111]],
  "kaito, woken": ["kaito", (d) => s.go(d, OUT, 80), () => ({}), [84, 87, 89]],
  "ganger, draws as he walks": ["ganger", (d) => (setWeaponDrawn(d.rig, false), s.go(d, { speed: 1.4 }, 45), setWeaponDrawn(d.rig, true)), () => ({ speed: 1.4 }), [2, 4, 6, 12]],
  "kaito, hurt a little": ["kaito", (d) => s.go(d, { speed: 1.4, with: { hurt: 0.2 } }, 30), () => ({ speed: 1.4, with: { hurt: 0.2 } }), [1, 10]],
  "ume, walking on her cane": ["ume", (d) => s.go(d, { speed: 1 }, 30), () => ({ speed: 1 }), [1, 10]],
};
const LOOKED_OVER: Readonly<Record<string, readonly number[]>> = {
  "ganger, a roll": [298, 259, 321, 359, 418, -11, 77, 342, 444, 319, 618, 161, 368, 593, 570, -147, 215, -196, 292, 214, -362, 277, 347, -559, 278, 677, -159, 108, 226, -392, 366, 436, -85, 509, 186, -289, -187, 729, -701, -148, 934, -304, -66, 528, -276, 315, 202, 100, -12, 291, -386, 363, 71, -127, 403, 250, -450, -260, 623, 212, -170, 229, 385, -79, 426, 297, 307, 214, 200, -34, 493, 43, 306, 280, -58, 363, 606, -56, -46, 295, 772, -14, 72, 385],
  "mori, a roll": [264, 52, 398, 484, 95, 356, 77, 174, 519, 475, 337, 280, 399, 360, 647, -87, 199, -45, 331, 198, -199, 329, 180, -566, 458, 180, -535, 173, 66, -401, 555, 232, -307, 539, 54, -294, -101, 509, -641, -65, 708, -267, -53, 502, -219, 417, 507, 38, 36, 298, -342, 485, 288, -71, 429, 291, -396, -188, 566, 191, -99, 273, 355, -46, 364, 355, 578, 71, 168, 26, 451, 128, 554, 216, -39, 403, 564, 66, 9, 254, 782, 43, 66, 417],
  "mori, woken": [-374, 166, 307, 484, 153, 544, -207, 321, 418, 309, 332, 499, 1, 268, 772, -169, 255, -622, 135, 249, -620, -232, 77, 439, 242, 68, 425, -247, 328, 408, 244, 319, 384, 9, 346, 748, -208, 212, -610, 174, 177, -615, -223, 65, 453, 191, 82, 476, -200, 317, 461, 217, 333, 450, 42, 526, 677, -155, 225, -598, 167, 197, -369, -216, 351, 156, 327, 279, 400, -160, 598, 170, 293, 498, 276, 149, 786, 420, -105, 235, -363, 177, 151, -124, -153, 991, 710, 247, 1122, 702, -199, 993, 460, 257, 1015, 472, 83, 1261, 380, -228, 126, 331, 235, 138, -144],
  "goro, woken": [-357, 133, 306, 509, 115, 506, -234, 339, 434, 350, 352, 512, 4, 235, 773, -191, 270, -626, 152, 263, -624, -266, 80, 478, 278, 72, 464, -265, 360, 419, 269, 349, 393, 14, 333, 754, -232, 184, -613, 200, 143, -618, -249, 69, 487, 249, 86, 488, -233, 354, 474, 254, 370, 450, 46, 561, 669, -149, 241, -596, 209, 224, -373, -232, 373, 191, 339, 281, 420, -198, 651, 200, 329, 534, 288, 150, 822, 425, -112, 245, -347, 198, 181, -106, -146, 909, 759, 194, 1060, 769, -235, 1023, 513, 296, 1035, 512, 86, 1271, 414, -244, 143, 400, 285, 155, -134],
  "goro, knocked down and up": [258, 544, -291, 992, 53, -374, 394, 554, -535, 878, 224, -562, 732, 628, -561, -192, 146, -356, 285, 153, 141, 36, 416, -89, 805, 75, -361, 112, 485, -355, 693, 300, -415, 375, 643, -370, -316, 127, -300, 143, 131, 184, 2, 319, 54, 658, 72, -356, 37, 464, -187, 583, 310, -325, 324, 626, -163, -308, 142, -266, 139, 136, 220, -94, 359, 360, 541, 177, -157, -26, 577, 200, 498, 421, -91, 291, 730, 190, -131, 152, -227, 312, 140, 184],
  "tomo, woken": [-322, 127, 528, 401, 80, 629, -222, 381, 601, 318, 354, 630, 3, 282, 938, -230, 270, -615, 186, 276, -615, -270, 52, 635, 278, 45, 621, -223, 326, 564, 228, 320, 556, 2, 268, 917, -272, 312, -620, 211, 278, -627, -269, 68, 634, 278, 61, 620, -250, 346, 566, 256, 336, 539, 11, 367, 912, -249, 296, -611, 226, 264, -616],
  "tomo, knocked down and up": [841, 542, -643, 1278, 61, -274, 999, 395, -814, 1458, 51, -465, 1377, 311, -828, -126, 176, -516, 305, 168, 221, 742, 569, -624, 1199, 74, -441, 883, 431, -822, 1389, 53, -625, 1244, 380, -877, -197, 152, -491, 347, 188, 226],
  "kaito, knocked down and up": [-179, 561, 420, 281, 614, 381, -205, 813, 382, 221, 862, 364, -43, 1103, 510, -285, 161, 11, 253, 137, 366, -210, 703, 387, 239, 752, 426, -226, 956, 351, 195, 1000, 379, -69, 1257, 485, -303, 157, 9, 255, 136, 344],
  "kaito, woken": [-76, 1410, 549, 249, 1408, 479, -170, 1260, 363, 319, 1208, 334, 147, 1518, 239, -248, 127, 413, 275, 126, -104, -104, 1122, 712, 379, 1123, 537, -128, 1247, 490, 300, 1245, 326, 122, 1592, 460, -165, 132, 470, 193, 150, 53, -75, 992, 618, 347, 1057, 338, -82, 1241, 557, 261, 1299, 339, 133, 1595, 609, -63, 134, 420, 135, 181, 48],
  "ganger, draws as he walks": [-236, 950, -23, 244, 1081, 309, -202, 1211, -64, 209, 1247, 103, -24, 1616, 21, -114, 207, 389, 58, 224, -414, -233, 960, -11, 201, 1026, 174, -197, 1220, -55, 183, 1246, 24, -21, 1620, 13, -102, 191, 323, 66, 288, -484, -233, 986, 6, 193, 1024, 115, -194, 1247, -32, 184, 1256, -17, -7, 1635, 8, -95, 197, 233, 75, 350, -506, -226, 1022, 80, 175, 1135, 298, -191, 1275, 8, 172, 1285, 78, 0, 1659, 8, -77, 169, -43, 99, 302, -229],
  "kaito, hurt a little": [-195, 1184, 413, 217, 1083, 51, -183, 1353, 220, 204, 1337, 82, 59, 1716, 223, -133, 268, -345, 132, 203, 488, -204, 1101, 314, 229, 1069, 179, -185, 1329, 198, 203, 1322, 152, 22, 1708, 239, -132, 290, 0, 80, 164, 128],
  "ume, walking on her cane": [-186, 751, 80, 198, 754, 236, -125, 924, 85, 155, 917, 167, 1, 1177, 210, -71, 114, 168, 44, 122, -96, -178, 735, 206, 204, 729, 174, -133, 903, 153, 157, 899, 127, 24, 1163, 214, -53, 101, 3, 74, 108, 16],
};

describe("as looked over", () => {
  it.each(Object.keys(TAKES))("%s", async (name) => {
    const [who, begin, doing, pictures] = TAKES[name]!;
    const d = await s.dressed(who);
    s.go(d, {}, 10);
    begin(d);
    const at: number[] = [];
    for (let i = 1; i <= pictures.at(-1)!; i++) {
      s.go(d, doing(i), 1);
      if (pictures.includes(i)) at.push(...placesOf(d));
    }
    s.leave(d);
    expect(apart(at, LOOKED_OVER[name] ?? []), JSON.stringify(at)).toBeLessThanOrEqual(2);
  });
});

const headNode = (d: Dressed): Vector3 => worldOf(d.rig.root.getDescendants(false).find((n) => n.name.endsWith("J_Bip_C_Head")) as Dressed["bones"][0]["wrist"]).clone();

const SHOT_PLAIN = [-185, 1220, 351, 229, 1120, 161, -193, 1250, 138, 263, 1170, -45, 96, 1480, 91, -95, 238, 153, 120, 210, -186, -49, 1212, 390, 294, 1136, 115, -137, 1217, 195, 286, 1185, -94, 105, 1478, 64, -69, 203, 213, 122, 208, -216, 54, 1210, 392, 308, 1148, 132, -74, 1198, 220, 303, 1181, -79, 118, 1480, 61, -60, 202, 227, 123, 214, -222, 147, 1189, 374, 291, 1143, 172, -8, 1177, 226, 309, 1162, -41, 138, 1479, 75, -58, 204, 237, 130, 216, -223];
it("hana without every bone (`?ruch=dawny`, far off), shot as she runs: her arms come back to her as before", async () => {
  const plain = armScene(false);
  await plain.warm();
  const d = await plain.dressed("hana");
  plain.go(d, { speed: 5 }, 37);
  const { x, z } = d.rig.root.position;
  noteHit(d.rig, new Vector3(x, 1.6, z + 0.2), true);
  const at: number[] = [];
  for (let i = 1; i <= 16; i++) {
    plain.go(d, { dt: 1 / 60, with: { unconscious: true, dead: true } }, 1);
    if ([7, 10, 13, 16].includes(i)) at.push(...placesOf(d));
  }
  plain.stage.scene.getEngine().dispose();
  expect(apart(at, SHOT_PLAIN), JSON.stringify(at)).toBeLessThanOrEqual(2);
});

it.each(["kaito", "mori"])("%s in a roll: the head is not in the ground, nor held off it", async (who) => {
  const d = await s.dressed(who);
  s.go(d, { speed: 4 }, 20);
  let low = Infinity;
  for (let i = 1; i < ROLL_TIME * 30; i++) {
    s.go(d, rolls(i), 1);
    low = Math.min(low, headNode(d).y);
  }
  s.leave(d);
  expect(low, "in it").toBeGreaterThan(0.02);
  expect(low, "off it").toBeLessThan(0.05);
});

it("ganger stopped from a jog: the head comes to its stand calmly, and not much later than the feet", async () => {
  const d = await s.dressed("ganger");
  s.go(d, { speed: 3.5, dt: 1 / 60 }, 90);
  const v: number[] = [];
  let was = headNode(d);
  for (let i = 0; i < 10; i++) {
    s.go(d, { dt: 1 / 60 }, 1);
    const now = headNode(d);
    v.push(Vector3.Distance(now, was) * 60);
    was = now;
  }
  s.leave(d);
  // At 1.7 m/s, all of it had gone over in the seventh picture; held to half of that it was a while behind.
  expect(Math.max(...v)).toBeLessThan(1.6);
  expect(v[7]).toBeGreaterThan(0.75);
  expect(v[7]).toBeLessThan(1.1);
});

it("mori's elbow, bent in his file, is straight a quarter of a second after his hands take weight", async () => {
  const d = await s.dressed("mori");
  s.go(d, {}, 10);
  s.go(d, OUT, 45);
  const at: number[] = [];
  for (let i = 0; i < 12; i++) {
    s.go(d, {}, 1);
    at.push(fullShown(d.rig)?.straight ?? 0);
  }
  s.leave(d);
  expect(at[1]).toBe(0);
  expect(at[7]! - at[1]!).toBeCloseTo(0.8, 2);
  expect(at[11]).toBe(1);
});

it.each(["hana", "kaito"])("%s shot in the head as it walks: it falls from where it is, not from further on in its fall, and neither hops nor starts back", async (who) => {
  const d = await s.dressed(who);
  s.go(d, { speed: 1.4 }, 37);
  const { x, z } = d.rig.root.position;
  noteHit(d.rig, new Vector3(x, 1.6, z + 0.2), true);
  const mid = (a: Vector3, b: Vector3): Vector3 => a.add(b).scaleInPlace(0.5);
  const hips = (): Vector3 => mid(worldOf(d.legs[0]![0]!), worldOf(d.legs[1]![0]!));
  const chest = (): Vector3 => mid(worldOf(d.bones[0].shoulder), worldOf(d.bones[1].shoulder));
  const at = [[hips(), chest()] as const];
  for (let i = 0; i < 36; i++) {
    s.go(d, { dt: 1 / 60, with: { unconscious: true, dead: true } }, 1);
    at.push([hips(), chest()]);
  }
  s.leave(d);
  const up = at.map(([h]) => h.y);
  expect(Math.min(...up), "gives way at once").toBeGreaterThan(up[0]! - 0.002);
  expect(up.at(-1)! - up[0]!, "stays as low as it walked").toBeGreaterThan(0.03);
  expect(Math.max(...up.slice(1).map((y, i) => y - up[i]!)), "hops, in a frame").toBeLessThan(0.007);
  expect(Vector3.Distance(at[1]![1], at[0]![1]), "its back straightened at once, the shoulders in a frame").toBeLessThan(0.03);
});

it("kaito stopped from a sprint: the lean of it goes over a while, not at once nor long after", async () => {
  const d = await s.dressed("kaito");
  s.go(d, { speed: 6.5, dt: 1 / 60 }, 90);
  // The pictures in which his stand takes over.
  s.go(d, { dt: 1 / 60 }, 8);
  let [was, most] = [headNode(d), 0];
  for (let i = 0; i < 6; i++) {
    s.go(d, { dt: 1 / 60 }, 1);
    const now = headNode(d);
    most = Math.max(most, Vector3.Distance(now, was) * 60);
    was = now;
  }
  s.leave(d);
  // 1.45 m/s measured; 1.52 with the lean gone at once or three times as fast, 1.49 three times as slow.
  expect(most).toBeLessThan(1.47);
});

it("mori's hands lie on the ground with their fingers down as he gets up on them, not into it", async () => {
  const d = await s.dressed("mori");
  s.go(d, {}, 10);
  s.go(d, OUT, 45);
  const tips = d.rig.root.getDescendants(false).filter((n) => /J_Bip_[LR]_(Index|Middle|Ring)3$/.test(n.name)) as Dressed["bones"][0]["wrist"][];
  s.go(d, {}, 11);
  for (let i = 0; i < 28; i++) {
    s.go(d, {}, 1);
    const low = Math.min(...tips.map((n) => worldOf(n).y));
    expect(low, `picture ${i}`).toBeGreaterThan(0.015);
    // Turned with the forearm alone they stood 5 cm over it.
    expect(low, `picture ${i}`).toBeLessThan(0.035);
  }
  s.leave(d);
});

it("kaito coming within reach: his legs begin from the walk he had, and do not jump into the one with every bone", async () => {
  const plain = armScene(false);
  await plain.warm();
  const [near, far] = [await s.dressed("kaito"), await plain.dressed("kaito")];
  s.go(near, { speed: 1.4 }, 45);
  plain.go(far, { speed: 1.4 }, 45);
  for (let i = 0; i < 8; i++) {
    // Hardly any of it shows: 0.003 of it a picture later.
    setFullLevel(near.rig, -0.08);
    s.go(near, { speed: 1.4 }, 1);
    plain.go(far, { speed: 1.4 }, 1);
  }
  const ankles = [near, far].map((d) => d.legs.map((l) => worldOf(l[2]!).subtract(d.rig.root.getAbsolutePosition())));
  s.leave(near);
  plain.stage.scene.getEngine().dispose();
  for (const side of [0, 1]) expect(Vector3.Distance(ankles[0]![side]!, ankles[1]![side]!)).toBeLessThan(0.03);
});
