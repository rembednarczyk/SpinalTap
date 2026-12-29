import { expect, it } from "vitest";
import type { EntityId, Transform } from "../../../packages/core/src/index.ts";
import { STAND, fingerStage } from "../../../packages/engine/test/finger-measure.ts";
import { setWeaponDrawn } from "../../../packages/engine/src/renderer/character-animation.ts";
import { dressHer } from "../src/porownaj/granie.ts";
import { GOES, type Go } from "../src/porownaj/przejscia.ts";
import { TAKES } from "../src/porownaj/takes.ts";
import table from "./ustawienie.json" with { type: "json" };

/*
 * Where the heroine's joints are over the ground and off her root (mm) in the movements that show every bone of their clips
 * (G-2252) and from one into another, every fifth picture, as it was looked over and taken: no further off than `NEAR`.
 * A change that is meant: `USTAWIENIE=1` writes the table anew, and the film is looked at (`src/porownaj/film/film.ts`).
 */
const NEAR = 3;
const JOINTS = ["C_Hips", "C_Head", "L_LowerArm", "R_LowerArm", "L_Hand", "R_Hand", "L_LowerLeg", "R_LowerLeg", "L_ToeBase", "R_ToeBase", "L_Little3", "R_Shoulder"] as const;
const [FPS, EVERY] = [30, 5];
const DONE: readonly Go[] = [...TAKES, ...GOES.filter((g) => /postoj|przewrot|chod$/.test(g.name))];
const LIMITS = table as unknown as Readonly<Record<string, readonly number[]>>;

const play = (stage: ReturnType<typeof fingerStage>, id: EntityId, take: Go): number[] => {
  const rig = stage.views.rigOf(id)!;
  if (!take.fists) setWeaponDrawn(rig, false, true);
  const joints = JOINTS.map((j) => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${j}`)!);
  const out: number[] = [];
  let z = 0;
  for (let f = -Math.round(Math.min(2, take.before) * FPS); f < Math.round(take.seconds * FPS); f++) {
    if (f === 0) take.start?.(rig);
    const doing = take.doing(f / FPS, rig);
    z += (doing.speed ?? 0) / FPS;
    stage.cam.set(id * 10, 1.6, z - 4);
    stage.views.move(id, { ...STAND, ...doing, position: { x: id * 10, y: 0, z } } as Transform);
    stage.views.update(1 / FPS);
    if (f < 0 || f % EVERY > 0) continue;
    rig.root.computeWorldMatrix(true);
    const root = rig.root.getAbsolutePosition();
    for (const j of joints) out.push(...j.computeWorldMatrix(true).getTranslation().subtract(root).asArray().map((v) => Math.round(v * 1000)));
  }
  return out;
};

it("has every joint where it was looked over", async () => {
  const stage = fingerStage(() => 1 as EntityId);
  DONE.forEach((take, i) => dressHer(stage, (i + 1) as EntityId, take));
  await stage.ready();
  const got = Object.fromEntries(DONE.map((take, i) => [take.name, play(stage, (i + 1) as EntityId, take)]));
  if (process.env.USTAWIENIE) await expect(`{\n${Object.entries(got).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`).toMatchFileSnapshot("./ustawienie.json");
  const off = Object.entries(got).flatMap(([name, all]) => {
    const was = LIMITS[name] ?? [];
    const by = all.map((v, k) => Math.abs(v - (was[k] ?? Infinity)));
    const most = Math.max(...by);
    const k = by.indexOf(most);
    return most <= NEAR && was.length === all.length ? [] : [`${name}: ${JOINTS[Math.floor(k / 3) % JOINTS.length]} ${most} mm, picture ${Math.floor(k / 3 / JOINTS.length) * EVERY}`];
  });
  expect(off).toEqual([]);
});
