// @ts-expect-error The engine's test helpers are typed for the browser (tsconfig.json here); this file reads and writes the disk.
import { readFileSync as readFile, writeFileSync as writeFile } from "node:fs";
import { expect, it, vi } from "vitest";
import type { TransformNode } from "../../../../packages/engine/src/babylon.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";

/*
 * The game's own poses of character files, for the tape and the cloth check of ADR-0132 E3c (`tools/blender/characters/test/
 * test_body_poses.py` runs it): every bone's matrix in standing, walking and running, as the engine lays the clips on that file.
 *
 *   SEKI_POZY="a.vrm,b.vrm" SEKI_POZY_OUT=poses.json pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts
 *
 * SEKI_POZY_SIAD=1 adds sitting and crouching, which the clothes made of elements are asked too (E3e).
 */
type Views = ReturnType<typeof fingerStage>["views"];
type EntityId = Parameters<Views["move"]>[0];
type Transform = Parameters<Views["move"]>[1];
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const readFileSync = readFile as (path: string) => Uint8Array<ArrayBuffer>;
const writeFileSync = writeFile as (path: string, text: string) => void;
const files = (env.SEKI_POZY ?? "").split(",").filter(Boolean);
const FPS = 30;
/** The figures standing side by side in time: each has its own idle of the game's (`idleClipOf`). */
const IDS = [1, 2, 3, 4, 5, 6] as EntityId[];
/** Name, figures, speed in m/s, seconds before the first frame (the eases done), frames of 1/30 s, every which is kept, and what they do. */
type Pose = readonly [name: string, ids: readonly EntityId[], speed: number, before: number, frames: number, every: number, how?: "sit" | "crouch"];
const MOVING: readonly Pose[] = [["stanie", IDS, 0, 2, 150, 15], ["chod", [IDS[0]!], 1.4, 2, 60, 3], ["bieg", [IDS[0]!], 5, 2, 45, 3]];
const LOW: readonly Pose[] = [["siad", IDS.slice(0, 2), 0, 2, 90, 30, "sit"], ["kucanie", IDS.slice(0, 2), 0, 2, 90, 30, "crouch"]];
const POSES = env.SEKI_POZY_SIAD ? [...MOVING, ...LOW] : MOVING;

it("writes the poses of the files", async () => {
  const out: Record<string, Record<string, Record<string, number[]>[]>> = {};
  for (const file of files) {
    const stage = fingerStage(() => IDS[0]!, { civilian: { url: file } } as unknown as Parameters<typeof fingerStage>[1]);
    vi.stubGlobal("fetch", () => {
      const b = new Uint8Array(readFileSync(file));
      return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer) });
    });
    for (const id of IDS) stage.views.spawn(id, { kind: "npc", preset: "civilian" } as unknown as Parameters<typeof stage.views.spawn>[1], STAND);
    await stage.ready();
    const bones = new Map(IDS.map((id) => [id, stage.scene.transformNodes.filter((n): n is TransformNode => n.name.startsWith(`e${id}-m-J_`))]));
    expect(bones.get(IDS[0]!)!.length, file).toBeGreaterThan(50);
    const poses: Record<string, Record<string, number[]>[]> = {};
    for (const [name, ids, speed, before, frames, every, how] of POSES) {
      for (const id of ids) stage.acts.set(id, how === "sit" ? how : null);
      const kept: Record<string, number[]>[] = [];
      let z = 0;
      for (let i = 0; i < before * FPS + frames; i++) {
        z += speed / FPS;
        for (const id of ids) stage.views.move(id, { ...STAND, position: { x: 0, y: 0, z }, speed, ...(how === "crouch" ? { crouch: 1 } : {}) } as Transform);
        stage.views.update(1 / FPS);
        if (i < before * FPS || (i - before * FPS) % every > 0) continue;
        for (const id of ids) {
          const at: Record<string, number[]> = {};
          for (const n of bones.get(id)!) {
            const m = [...n.computeWorldMatrix(true).asArray()];
            m[14] = m[14]! - z;
            at[n.name.split("-m-")[1]!] = m.map((v) => Math.round(v * 1e6) / 1e6);
          }
          kept.push(at);
        }
      }
      poses[name] = kept;
    }
    out[file] = poses;
    stage.scene.getEngine().dispose();
  }
  if (env.SEKI_POZY_OUT) writeFileSync(env.SEKI_POZY_OUT, JSON.stringify(out));
}, 60_000);
