import { type EntityId, MELEE_KNOCKDOWN } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Mesh, Vector3, VertexBuffer } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import type { CharacterModels } from "../src/renderer/character-models";
import { startStagger } from "../src/renderer/characters";
import { noteHit } from "../src/renderer/clips/death-clips";
import { type Doing, armScene, worldOf } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/*
 * An older figure's long skirt over legs that show every bone of their clip (G-2252): over the thighs and the knees, no
 * hoop as they pass each other, and lying as it was looked over in the film.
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
type Dressed = Awaited<ReturnType<typeof s.dressed>>;
const LONG = ["ume", "sachiko", "kiku", "setsuko"] as const;
const skirtOf = (d: Dressed): Mesh => (s.stage.views as unknown as { models: CharacterModels }).models.of(d.rig)!.worn.skirt as Mesh;
const placesOf = (skirt: Mesh): ArrayLike<number> => skirt.getVerticesData(VertexBuffer.PositionKind)!;

/** The skirt from the side: at a share of the way down it, how far it goes ahead, behind and to the right (m), in its own frame as it hangs still. */
const reader = (skirt: Mesh, still: ArrayLike<number>) => {
  const ys = Array.from({ length: still.length / 3 }, (_, i) => still[i * 3 + 1]!);
  const [top, hem] = [Math.max(...ys), Math.min(...ys)];
  const row = (share: number): number[] => {
    const at = top + (hem - top) * share;
    const y = ys.reduce((best, v) => (Math.abs(v - at) < Math.abs(best - at) ? v : best), Infinity);
    return ys.flatMap((v, i) => (Math.abs(v - y) < 1e-4 ? [i] : []));
  };
  const at = (places: readonly number[], now = placesOf(skirt)): readonly [number, number, number] => [
    Math.max(...places.map((i) => now[i * 3 + 2]!)),
    -Math.min(...places.map((i) => now[i * 3 + 2]!)),
    Math.max(...places.map((i) => now[i * 3]!)),
  ];
  const [front, back] = at(row(1), still);
  return { row, at, rest: front + back };
};
const begin = async (who: string): Promise<{ d: Dressed; skirt: Mesh; still: Float32Array }> => {
  const d = await s.dressed(who);
  const skirt = skirtOf(d);
  setWeaponDrawn(d.rig, false, true);
  return { d, skirt, still: Float32Array.from(placesOf(skirt)) };
};
const feet = (d: Dressed): number => {
  const [l, r] = d.legs.map(([, , foot]) => worldOf(foot!));
  return Math.abs(l!.z - r!.z);
};

describe("no hoop", () => {
  it.each(LONG)("%s: 1.3 of its width still as the feet pass each other, 1.6 with them apart, and it does open", async (who) => {
    for (const speed of [1.4, 5]) {
      const { d, skirt, still } = await begin(who);
      const { row, at, rest } = reader(skirt, still);
      const hem = row(1);
      s.go(d, { speed }, 30);
      const [beside, apart] = [[0], [0]];
      for (let i = 0; i < 33; i++) {
        s.go(d, { speed }, 1);
        const [front, back] = at(hem);
        (feet(d) < 0.12 ? beside : apart).push((front + back) / rest);
      }
      s.leave(d);
      expect(Math.max(...beside), `${speed} m/s`).toBeLessThan(1.31);
      expect(Math.max(...apart), `${speed} m/s`).toBeLessThan(1.61);
      expect(Math.max(...apart), `${speed} m/s`).toBeGreaterThan(1.25);
    }
  });
});

describe("over the legs", () => {
  it.each(LONG)("%s: both knees are under the cloth in a walk, a run and once she has got up", async (who) => {
    for (const [speed, frames] of [[1.4, 33], [5, 23]] as const) {
      const { d, skirt, still } = await begin(who);
      const { row, at } = reader(skirt, still);
      s.go(d, { speed }, 30);
      for (let i = 0; i < frames; i++) {
        s.go(d, { speed }, 1);
        const into = skirt.computeWorldMatrix(true).clone().invert();
        for (const [, knee] of d.legs) {
          const k = Vector3.TransformCoordinates(worldOf(knee!), into);
          const ys = [...new Set(Array.from({ length: still.length / 3 }, (_, i) => Math.round(still[i * 3 + 1]! * 1e4) / 1e4))].sort((a, b) => b - a);
          const share = (ys[0]! - k.y) / (ys[0]! - ys.at(-1)!);
          const [front, back] = at(row(share));
          // The knee's joint is 5 cm and more under its skin.
          expect(front - k.z, `${speed} m/s, frame ${i}`).toBeGreaterThan(0.05);
          expect(back + k.z, `${speed} m/s, frame ${i}`).toBeGreaterThan(0.05);
        }
      }
      s.leave(d);
    }
  });
});

describe("as looked over", () => {
  const PLAYS: Readonly<Record<string, readonly [Doing, before: number, pictures: readonly number[], down?: true]>> = {
    "walking": [{ speed: 1.4 }, 30, [4, 4, 5, 6]],
    "running": [{ speed: 5 }, 30, [2, 2, 3, 4, 3]],
    "stopping": [{}, 0, [2, 3, 5, 20]],
    "getting up": [{}, 0, [60, 25, 10, 5, 5, 5, 10], true],
  };
  const LIES: Readonly<Record<string, readonly number[]>> = {
    "ume, walking": [175, 120, 156, 207, 145, 180, 205, 203, 196, 208, 156, 121, 149, 180, 141, 173, 160, 160, 196, 208, 170, 123, 148, 202, 148, 172, 212, 206, 197, 208, 179, 111, 159, 214, 125, 184, 230, 125, 196, 208],
    "ume, running": [218, 137, 150, 251, 164, 174, 181, 210, 196, 208, 183, 149, 148, 215, 189, 173, 201, 305, 203, 208, 180, 121, 165, 205, 142, 191, 155, 170, 199, 208, 213, 114, 151, 245, 142, 175, 173, 230, 196, 208, 184, 149, 148, 217, 189, 173, 205, 304, 203, 208],
    "ume, stopping": [228, 105, 148, 265, 123, 172, 198, 164, 198, 208, 229, 105, 148, 265, 118, 172, 214, 124, 196, 208, 204, 106, 148, 234, 121, 172, 188, 141, 196, 208, 121, 121, 148, 141, 141, 172, 160, 160, 196, 208],
    "ume, getting up": [121, 121, 148, 141, 141, 172, 160, 160, 196, 208, 125, 118, 148, 148, 134, 172, 171, 150, 196, 211, 127, 115, 148, 152, 129, 172, 178, 143, 196, 213, 169, 65, 148, 240, 32, 172, 311, -1, 196, 271, 210, -7, 148, 335, -100, 172, 460, -192, 196, 392, 357, -56, 148, 517, -153, 172, 637, -285, 196, 516, 263, 156, 185, 319, 141, 213, 332, 58, 196, 211],
    "sachiko, walking": [265, 166, 187, 322, 202, 219, 357, 282, 261, 225, 216, 151, 187, 254, 191, 220, 250, 331, 270, 225, 244, 124, 200, 287, 141, 232, 263, 166, 249, 225, 253, 161, 197, 304, 200, 228, 316, 312, 248, 225],
    "sachiko, running": [343, 196, 188, 406, 240, 219, 331, 315, 253, 236, 285, 256, 188, 341, 306, 218, 334, 315, 249, 365, 224, 272, 208, 253, 323, 241, 187, 322, 248, 284, 254, 217, 200, 304, 266, 232, 313, 336, 248, 341, 261, 264, 192, 297, 309, 222, 227, 292, 248, 287],
    "sachiko, stopping": [317, 142, 187, 378, 170, 218, 346, 239, 248, 271, 297, 114, 187, 350, 126, 217, 292, 142, 248, 234, 239, 142, 187, 272, 163, 217, 221, 188, 248, 226, 153, 153, 187, 178, 178, 217, 203, 203, 248, 225],
    "sachiko, getting up": [153, 153, 187, 178, 178, 217, 203, 203, 248, 225, 157, 150, 187, 186, 171, 217, 214, 192, 248, 229, 160, 147, 187, 191, 166, 217, 222, 184, 248, 231, 204, 92, 187, 285, 59, 217, 365, 27, 248, 301, 246, 11, 187, 384, -86, 217, 522, -183, 248, 440, 355, -33, 187, 532, -151, 217, 672, -274, 248, 546, 314, 177, 218, 382, 162, 252, 401, 102, 248, 228],
  };
  it.each(["ume", "sachiko"].flatMap((who) => Object.keys(PLAYS).map((play) => [who, play] as const)))("%s, %s: the cloth ahead, behind and aside in three rows, and how high the hem is behind (mm)", async (who, play) => {
    const [doing, before, pictures, down] = PLAYS[play]!;
    const { d, skirt, still } = await begin(who);
    const { row, at } = reader(skirt, still);
    if (play === "stopping") s.go(d, { speed: 5 }, 34);
    if (down) startStagger(d.rig, MELEE_KNOCKDOWN);
    s.go(d, doing, before);
    const rows = [0.35, 0.65, 1].map(row);
    const seen: number[] = [];
    for (const n of pictures) {
      s.go(d, doing, n);
      const now = placesOf(skirt);
      for (const places of rows) seen.push(...at(places).map((v) => Math.round(v * 1000)));
      seen.push(Math.round(Math.max(...rows[2]!.map((i) => now[i * 3 + 1]!)) * 1000));
    }
    s.leave(d);
    const was = LIES[`${who}, ${play}`] ?? [];
    expect(seen.length === was.length && seen.every((v, i) => Math.abs(v - was[i]!) <= 2), JSON.stringify(seen)).toBe(true);
  });

  it("without every bone it hangs as it was made, near again over the legs, and it goes back in a quarter of a second under one who dies", async () => {
    const { d, skirt, still } = await begin("ume");
    const off = (): number => Math.max(...Array.from(placesOf(skirt), (v, i) => Math.abs(v - still[i]!)));
    s.go(d, { speed: 1.4 }, 30);
    expect(off()).toBeGreaterThan(0.03);
    // 20 m off.
    const walk = (z: number, frames: number): void => {
      for (let i = 0; i < frames; i++) {
        s.stage.cam.set(0, 1.6, -z);
        s.stage.views.move(d.id as EntityId, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 1.4 });
        s.stage.views.update(1 / 30);
      }
    };
    walk(20, 40);
    expect(off()).toBe(0);
    walk(4, 40);
    expect(off()).toBeGreaterThan(0.03);
    s.go(d, { speed: 1.4 }, 30);
    const { x, z } = d.rig.root.position;
    noteHit(d.rig, { x, y: 1.2, z: z + 0.3 }, false);
    const before = Float32Array.from(placesOf(skirt));
    s.go(d, { with: { dead: true } }, 1);
    // Not in a picture.
    expect(Math.max(...Array.from(placesOf(skirt), (v, i) => Math.abs(v - before[i]!)))).toBeLessThan(0.03);
    s.go(d, { with: { dead: true } }, 2);
    expect(off()).toBeGreaterThan(0);
    s.go(d, { with: { dead: true } }, 9);
    expect(off()).toBe(0);
    s.leave(d);
  });
});
