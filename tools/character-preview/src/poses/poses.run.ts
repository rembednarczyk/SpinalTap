// @ts-expect-error The engine's test helpers are typed for the browser (tsconfig.json here); this file reads and writes the disk.
import { readFileSync as readFile, writeFileSync as writeFile } from "node:fs";
import { expect, it, vi } from "vitest";
import { Quaternion, type Scene, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { ToonMaterials } from "../../../../packages/engine/src/npr/toon-material.ts";
import { ModelLibrary } from "../../../../packages/engine/src/renderer/model-library.ts";
import { SheetChains } from "../../../../packages/engine/src/renderer/sheet-chains.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { CALM, clothShots, doingAt } from "../film-shots.ts";

/*
 * The game's own poses of character files, for the tape and the cloth check of ADR-0132 E3c (`tools/blender/characters/test/
 * test_body_poses.py` runs it): every bone's matrix in standing, walking and running, as the engine lays the clips on that file.
 *
 *   SEKI_POZY="a.vrm,b.vrm" SEKI_POZY_OUT=poses.json pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts
 *
 * SEKI_POZY_SIAD=1 adds sitting and crouching, which the clothes made of elements are asked too (E3e). SEKI_POZY_PLACHTA=1 every frame of these
 * and a turn on the spot and in a run, for a sheet that hangs on chains (E3f); SEKI_POZY_KROKI=<file> the steps of `drape.STEPS` (JSON) as `kroki`;
 * SEKI_POZY_FILM=1 every picture of the film's own shots (`film-shots.ts`), by the movement's name, for the simulated cloth beside the film;
 * SEKI_POZY_SKOK=1 adds a jump on the spot to SEKI_POZY_PLACHTA (soft tissue, E3d: `tools/blender/characters/tkankicheck.py`);
 * SEKI_POZY_KTO=2 takes them of another figure, who stands and kneels in her own way; SEKI_POZY_KLATEK=60 draws sixty pictures a second, SEKI_POZY_STALA=1 leaves the sheet still, as on a phone.
 */
type Views = ReturnType<typeof fingerStage>["views"];
type EntityId = Parameters<Views["move"]>[0];
type Transform = Parameters<Views["move"]>[1];
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const readFileSync = readFile as (path: string) => Uint8Array<ArrayBuffer>;
const writeFileSync = writeFile as (path: string, text: string) => void;
const files = (env.SEKI_POZY ?? "").split(",").filter(Boolean);
/** Pictures a second the engine draws; those kept are always 30 a second, at the same moments. */
const FPS = Number(env.SEKI_POZY_KLATEK ?? 30);
const MORE = FPS / 30;
/** The figures standing side by side in time: each has its own idle of the game's (`idleClipOf`). */
const IDS = [1, 2, 3, 4, 5, 6] as EntityId[];
/** Name, figures, speed in m/s, seconds before the first frame (the eases done), frames of 1/30 s, every which is kept, and what they do. */
type Pose = readonly [name: string, ids: readonly EntityId[], speed: number, before: number, frames: number, every: number, how?: "sit" | "crouch" | "turn" | "jump"];
const MOVING: readonly Pose[] = [["stanie", IDS, 0, 2, 150, 15], ["chod", [IDS[0]!], 1.4, 2, 60, 3], ["bieg", [IDS[0]!], 5, 2, 45, 3]];
const LOW: readonly Pose[] = [["siad", IDS.slice(0, 2), 0, 2, 90, 30, "sit"], ["kucanie", IDS.slice(0, 2), 0, 2, 90, 30, "crouch"]];
/** The one of them a sheet's clips are taken of. */
const WHO = [Number(env.SEKI_POZY_KTO ?? 1)] as EntityId[];
const CLOTH: readonly Pose[] = [
  ["stanie", WHO, 0, 2, 90, 1],
  ["chod", WHO, 1.4, 2, 60, 1],
  ["bieg", WHO, 5, 2, 45, 1],
  ["zwrot", WHO, 0, 2, 60, 1, "turn"],
  ["zwrot w biegu", WHO, 5, 2, 60, 1, "turn"],
  ["siad", WHO, 0, 2, 75, 1, "sit"],
  ["kucanie", WHO, 0, 2, 75, 1, "crouch"],
  ...(env.SEKI_POZY_SKOK ? [["skok", WHO, 0, 2, 60, 1, "jump"] as const] : []),
];
const POSES = env.SEKI_POZY_PLACHTA ? CLOTH : env.SEKI_POZY_SIAD ? [...MOVING, ...LOW] : MOVING;
/** How far he turns in the clip `zwrot` (radians), and how long it takes (s). */
const [TURN, TURNING] = [Math.PI, 0.5];
/** The jump: the speed he leaves the ground with (m/s), and what pulls him back (m/s2), as in the game (`JUMP_SPEED`, `GRAVITY`). */
const [UP, DOWN] = [7, 20];

/** Degrees: the left thigh forward, the right one, both apart, the left knee bent, the right one (`tools/blender/garments/drape.py`). */
type Step = readonly [left: number, right: number, apart: number, kneeL: number, kneeR: number];

/** The bones of a file in each of the steps, gone into in a third of a second and held for a second and a half. */
const stepsOf = async (scene: Scene, file: string, steps: readonly Step[]): Promise<Record<string, number[]>[]> => {
  const model = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url: file }, "k");
  const nodes = model.root.getDescendants(false).filter((n): n is TransformNode => n.name.startsWith("k-J_"));
  const turn = (axis: Vector3, degrees: number): Quaternion => Quaternion.RotationAxis(axis, (degrees * Math.PI) / 180);
  return steps.map(([left, right, apart, kneeL, kneeR]) => {
    model.resetPose();
    const sheets = SheetChains.allOf(model.root, model.sheets, model.prefix);
    for (let i = 0; i <= 55; i++) {
      const part = Math.min(1, i / 10);
      for (const [side, lift, knee, mark] of [["L", left, kneeL, -1], ["R", right, kneeR, 1]] as const) {
        nodes.find((n) => n.name === `k-J_Bip_${side}_UpperLeg`)!.rotationQuaternion = turn(Vector3.Forward(), mark * apart * part).multiply(turn(Vector3.Right(), lift * part));
        nodes.find((n) => n.name === `k-J_Bip_${side}_LowerLeg`)!.rotationQuaternion = turn(Vector3.Right(), -knee * part);
      }
      for (const s of sheets) s.update(1 / FPS, 0, env.SEKI_POZY_STALA ? 0 : 12);
    }
    model.root.computeWorldMatrix(true);
    for (const n of nodes) n.computeWorldMatrix(true);
    return Object.fromEntries(nodes.map((n) => [n.name.slice(2), [...n.computeWorldMatrix(true).asArray()].map((v) => Math.round(v * 1e6) / 1e6)]));
  });
};

const serve = (file: string): void => {
  vi.stubGlobal("fetch", () => {
    const b = new Uint8Array(readFileSync(file));
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer) });
  });
};

/** The bones of a file at every picture of the film's shots from the front: what `film.ts` draws, on the spot. */
const filmOf = async (file: string): Promise<Record<string, Record<string, number[]>[]>> => {
  const id = CALM as EntityId;
  const out: Record<string, Record<string, number[]>[]> = {};
  for (const shot of clothShots().filter((s) => s.yaw === 0)) {
    const stage = fingerStage(() => id, { civilian: { url: file } } as unknown as Parameters<typeof fingerStage>[1], 12);
    serve(file); // the stage serves the game's own files first
    const put = (t: number): void => {
      const { activity, yaw = 0, speed = 0, crouch } = doingAt(shot, t);
      stage.acts.set(id, activity ?? null);
      stage.views.move(id, { ...STAND, yaw, speed, ...(crouch ? { crouch } : {}) } as Transform);
      stage.views.update(1 / 30);
    };
    stage.views.spawn(id, { kind: "npc", preset: "civilian" } as unknown as Parameters<Views["spawn"]>[1], STAND);
    await stage.ready();
    const bones = stage.scene.transformNodes.filter((n): n is TransformNode => n.name.startsWith(`e${id}-m-J_`));
    for (let i = 0; i < shot.before * 30; i++) put(-shot.before);
    out[shot.name.split(",")[0]!] = Array.from({ length: Math.round(shot.seconds * 30) }, (_, i) => {
      put(i / 30);
      return Object.fromEntries(bones.map((n) => [n.name.split("-m-")[1]!, [...n.computeWorldMatrix(true).asArray()].map((v) => Math.round(v * 1e6) / 1e6)]));
    });
    stage.scene.getEngine().dispose();
  }
  return out;
};

it("writes the poses of the files", async () => {
  const out: Record<string, Record<string, Record<string, number[]>[]>> = {};
  for (const file of files) {
    if (env.SEKI_POZY_FILM) {
      out[file] = await filmOf(file);
      continue;
    }
    const stage = fingerStage(() => IDS[0]!, { civilian: { url: file } } as unknown as Parameters<typeof fingerStage>[1], env.SEKI_POZY_STALA ? 0 : 12);
    serve(file);
    for (const id of IDS) stage.views.spawn(id, { kind: "npc", preset: "civilian" } as unknown as Parameters<typeof stage.views.spawn>[1], STAND);
    await stage.ready();
    const bones = new Map(IDS.map((id) => [id, stage.scene.transformNodes.filter((n): n is TransformNode => n.name.startsWith(`e${id}-m-J_`))]));
    expect(bones.get(IDS[0]!)!.length, file).toBeGreaterThan(50);
    const poses: Record<string, Record<string, number[]>[]> = {};
    for (const [name, ids, speed, before, frames, every, how] of POSES) {
      const kept: Record<string, number[]>[] = [];
      let [x, z] = [0, 0];
      for (let i = 0; i < before * FPS + frames * MORE; i++) {
        /** Seconds since the first picture that is kept. */
        const t = (i + 1 - before * FPS - MORE) / FPS;
        // For a sheet he stands first, and goes down in the pictures that are kept.
        const low = POSES !== CLOTH || t >= 0;
        for (const id of ids) stage.acts.set(id, low && how === "sit" ? how : null);
        const yaw = how === "turn" ? TURN * Math.min(1, Math.max(0, t / TURNING)) : 0;
        z += (speed / FPS) * Math.cos(yaw);
        x += (speed / FPS) * Math.sin(yaw);
        const flown = how === "jump" && t > 0 && t < (2 * UP) / DOWN;
        const y = flown ? UP * t - (DOWN * t * t) / 2 : 0;
        for (const id of ids) stage.views.move(id, { ...STAND, yaw, position: { x, y, z }, speed, ...(flown ? { air: UP - DOWN * t } : {}), ...(low && how === "crouch" ? { crouch: 1 } : {}) } as Transform);
        stage.views.update(1 / FPS);
        if (t < 0 || (i + 1 - before * FPS - MORE) % (every * MORE) > 0) continue;
        for (const id of ids) {
          const at: Record<string, number[]> = {};
          for (const n of bones.get(id)!) {
            const m = [...n.computeWorldMatrix(true).asArray()];
            m[12] = m[12]! - x;
            m[14] = m[14]! - z;
            at[n.name.split("-m-")[1]!] = m.map((v) => Math.round(v * 1e6) / 1e6);
          }
          kept.push(at);
        }
      }
      poses[name] = kept;
    }
    if (env.SEKI_POZY_KROKI) poses.kroki = await stepsOf(stage.scene, file, JSON.parse(new TextDecoder().decode(readFileSync(env.SEKI_POZY_KROKI))) as Step[]);
    out[file] = poses;
    stage.scene.getEngine().dispose();
  }
  if (env.SEKI_POZY_OUT) writeFileSync(env.SEKI_POZY_OUT, JSON.stringify(out));
}, 60_000);
