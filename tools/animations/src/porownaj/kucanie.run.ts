// @ts-expect-error The engine's test helpers are typed for the browser; this file writes the disk.
import { writeFileSync as writeFile } from "node:fs";
import { it } from "vitest";
import { ENEMY_TYPES, type EntityId, type Transform, WEAPON_CATALOG, appearanceOfEnemy } from "../../../../packages/core/src/index.ts";
import { type AbstractMesh, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { setWeaponDrawn } from "../../../../packages/engine/src/renderer/character-animation.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { CROUCHING, STEADY } from "./kucanie.ts";
import { lowest } from "./stopy.ts";
import { UNARMED } from "./takes.ts";

/*
 * Seki about crouched and round on the spot in numbers (ADR-0145 stage 5a): how far a boot on the ground slides in a step and how deep it
 * goes, how far the hips, the knees and the ankles go in a frame, where they are at each, and how long a frame of her takes.
 *
 *   PORO_OUT=<file.json> [PORO_FPS=60] [PORO_RUCH=kucki-obrot] pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts kucanie
 */
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
/** A boot no higher than this is on the ground (cm). */
const DOWN = 1.5;
const BONES = ["C_Hips", "L_LowerLeg", "R_LowerLeg", "L_Foot", "R_Foot", "L_ToeBase", "R_ToeBase", "C_Head"] as const;

it("kucanie", { timeout: 900_000 }, async () => {
  const out: Record<string, unknown> = {};
  const fps = Number(env.PORO_FPS ?? 60);
  const takes = CROUCHING.filter((t) => !env.PORO_RUCH || t.name.startsWith(env.PORO_RUCH));
  const stage = fingerStage(() => 1 as EntityId);
  const id = 1 as EntityId;
  for (const take of takes) {
    const guard = take.name === "kucki-straznik";
    stage.views.spawn(id, (guard ? { kind: "enemy", preset: "corpo", look: 5 } : { kind: "heroine" }) as never, STAND);
    stage.views.setAppearance(id, guard ? appearanceOfEnemy(ENEMY_TYPES.tessen_guard) : take.armed ? { ...UNARMED, weapons: { ...UNARMED.weapons, secondary: WEAPON_CATALOG.unity9.look, active: "secondary" } } : UNARMED);
    await stage.ready();
    const rig = stage.views.rigOf(id)!;
    setWeaponDrawn(rig, take.armed ?? false, true);
    const place = { x: 0, y: 0, z: 0 };
    let yaw = 0;
    const step = (t: number, dt: number): number => {
      const doing = take.doing(t);
      yaw = doing.yaw ?? 0;
      const way = yaw + (take.way?.(t) ?? 0);
      place.x += Math.sin(way) * (doing.speed ?? 0) * dt;
      place.z += Math.cos(way) * (doing.speed ?? 0) * dt;
      stage.cam.set(place.x, 1.6, place.z - 4);
      stage.views.move(id, { ...STAND, ...doing, position: { ...place } } as Transform);
      const from = performance.now();
      stage.views.update(dt);
      return performance.now() - from;
    };
    for (let t = -take.before; t < -1e-6; t += 1 / fps) step(t, 1 / fps);
    const meshes = stage.scene.meshes.filter((m): m is AbstractMesh => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
    const nodes = BONES.map((b) => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${b}`)!);
    const read = (): Vector3[] => {
      rig.root.computeWorldMatrix(true);
      return nodes.map((n) => n.computeWorldMatrix(true).getTranslation().clone());
    };
    let [was, before] = [read(), { ...place }];
    const [slid, steps, deep, on] = [[0, 0], [0, 0], [0, 0], [false, false]] as [number[], number[], number[], boolean[]];
    const most: { far: number; t: number }[] = BONES.map(() => ({ far: 0, t: 0 }));
    const took: number[] = [];
    const rows: number[][] = [];
    for (let i = 0; i < Math.round(take.seconds * fps); i++) {
      took.push(step(i / fps, 1 / fps));
      const now = read();
      const went = new Vector3(place.x - before.x, 0, place.z - before.z);
      now.forEach((p, k) => {
        const far = p.subtract(was[k]!).subtractInPlace(went).length() * 100;
        if (far > most[k]!.far) most[k] = { far: Math.round(far * 10) / 10, t: Math.round((i / fps) * 1000) / 1000 };
      });
      const boots = (["L", "R"] as const).map((side) => lowest(meshes, "foot", side)[1]);
      boots.forEach((low, k) => {
        deep[k] = Math.min(deep[k]!, low);
        const stands = low < DOWN;
        if (stands && on[k]) slid[k]! += Math.min(...[3, 5].map((b) => Math.hypot(now[b + k]!.x - was[b + k]!.x, now[b + k]!.z - was[b + k]!.z) * 100));
        if (stands && !on[k]) steps[k]!++;
        on[k] = stands;
      });
      rows.push([i / fps, yaw, ...now.flatMap((p) => [p.x - place.x, p.y, p.z - place.z]), ...boots].map((v) => Math.round(v * 1000) / 1000));
      [was, before] = [now, { ...place }];
    }
    took.sort((a, b) => a - b);
    out[take.name] = {
      slide: slid.map((s, k) => Math.round((s / Math.max(1, steps[k]!)) * 10) / 10), steps, deep, most: Object.fromEntries(BONES.map((b, k) => [b, most[k]])), ms: Math.round(took[took.length >> 1]! * 1000) / 1000, ...(STEADY.includes(take) ? {} : { rows }),
    };
    stage.views.despawn(id, false);
  }
  stage.scene.getEngine().dispose();
  (writeFile as (f: string, t: string) => void)(env.PORO_OUT ?? "kucanie.json", JSON.stringify(out));
});
