import { type AppearanceDescriptor, MELEE_KNOCKDOWN } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { CharacterRig } from "../src/renderer/character-rig";
import { startStagger, startSwing } from "../src/renderer/characters";
import { type Doing, armScene } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/*
 * Those who do not show every bone of their clips move as they did before the heroine did (G-2252, ADR-0145): where the hands,
 * the head and the feet are off the root (mm), taken on the code before it.
 */

const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };
const JOINTS = ["L_Hand", "R_Hand", "C_Head", "L_Foot", "R_Foot"] as const;
let s: ReturnType<typeof armScene>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});

const TAKES: Readonly<Record<string, readonly [begin: ((rig: CharacterRig) => void) | null, doing: Doing, pictures: readonly number[]]>> = {
  "walking": [null, { speed: 1.4 }, [9, 9]],
  "running": [null, { speed: 5 }, [9, 9]],
  "a blow": [(rig) => startSwing(rig, 0, 0.16, 0.3, { own: true }), {}, [1, 1, 3, 8]],
  "knocked down and up": [(rig) => startStagger(rig, MELEE_KNOCKDOWN), {}, [20, 45, 30]],
};
const PLACES: Readonly<Record<string, readonly number[]>> = {
  "kaito, walking": [-182, 1150, 89, 349, 1215, 386, 72, 1728, 216, -69, 209, 386, 22, 290, -355, -200, 1118, 162, 260, 1154, 216, 17, 1726, 146, -85, 168, 94, 78, 321, -239],
  "kaito, running": [-159, 1239, 276, 292, 1291, 280, 75, 1718, 228, -43, 189, 181, 44, 563, -469, -83, 1427, 404, 262, 1355, -86, 49, 1745, 236, -86, 589, -540, 126, 233, 398],
  "kaito, a blow": [-89, 1006, 434, 312, 1068, 144, 202, 1585, 536, -22, 130, 380, 220, 189, -150, -94, 1012, 393, 316, 1054, 129, 209, 1586, 504, -21, 131, 377, 212, 178, -158, -84, 1019, 313, 334, 1028, 82, 227, 1592, 409, -20, 132, 366, 187, 152, -176, -72, 1057, 226, 366, 1033, 27, 243, 1635, 268, -32, 132, 326, 169, 158, -210],
  "kaito, knocked down and up": [55, 1456, 37, 765, 1007, -39, 614, 1638, -216, -471, 597, 231, 176, 134, -142, 72, 460, -317, 832, 135, -193, 585, 724, -428, -242, 125, -449, 124, 132, 142, 53, 490, 78, 578, 224, -371, 473, 848, -176, -252, 139, -124, 322, 133, 193],
  "mei, walking": [-194, 906, -51, 200, 930, 281, 14, 1380, 110, -116, 150, 250, 13, 166, -189, -206, 887, 124, 197, 895, 188, 19, 1380, 117, -61, 128, 23, 81, 192, 0],
  "mei, running": [-157, 1032, 301, 195, 1006, 288, 18, 1386, 127, -83, 180, 21, 65, 350, -216, -195, 994, 149, 149, 1004, 294, -3, 1375, 210, -100, 556, -117, 2, 189, -24],
  "mei, a blow": [-241, 878, 150, 215, 850, 168, 30, 1361, 111, -188, 129, 96, -10, 105, -20, -235, 874, 160, 220, 844, 148, 30, 1361, 111, -188, 129, 96, -10, 105, -20, -230, 867, 149, 231, 842, 120, 29, 1361, 111, -189, 129, 96, -10, 105, -21, -232, 866, 134, 242, 844, 104, 28, 1362, 106, -189, 129, 96, -11, 105, -21],
  "mei, knocked down and up": [-7, 1145, 50, 568, 781, -27, 454, 1308, -169, -409, 474, 185, 103, 110, -99, 122, 407, -320, 753, 129, -250, 555, 626, -434, -94, 103, -451, 196, 108, 12, 46, 411, -30, 457, 197, -430, 388, 718, -260, -189, 113, -227, 267, 110, 19],
};

it.each(["kaito", "mei"].flatMap((who) => Object.keys(TAKES).map((take) => [who, take] as const)))("%s, %s: as before", async (who, take) => {
  const [begin, doing, pictures] = TAKES[take]!;
  const d = await s.dressed(who);
  s.stage.views.setAppearance(d.id, FISTS);
  s.go(d, {}, 10);
  begin?.(d.rig);
  const at: number[] = [];
  for (const n of pictures) {
    s.go(d, doing, n);
    d.rig.root.computeWorldMatrix(true);
    const nodes = d.rig.root.getDescendants(false);
    for (const n of nodes) n.computeWorldMatrix(true);
    const root = d.rig.root.getAbsolutePosition();
    for (const j of JOINTS) at.push(...nodes.find((n) => n.name.endsWith(`J_Bip_${j}`))!.getWorldMatrix().getTranslation().subtract(root).asArray().map((v) => Math.round(v * 1000)));
  }
  s.leave(d);
  const was = PLACES[`${who}, ${take}`] ?? [];
  expect(at.length === was.length && at.every((v, i) => Math.abs(v - was[i]!) <= 2), JSON.stringify(at)).toBe(true);
});
