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
 * Seki about crouched and round on the spot in numbers (ADR-0145 stage 5a): how far the foot she stands on (the slower one) slides in a metre of the
 * way and how deep a boot goes, how far the hips, the knees and the ankles go in a frame, where they are at each, and how long a frame of her takes.
 *
 *   PORO_OUT=<file.json> [PORO_FPS=60] [PORO_RUCH=kucki-obrot] pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts kucanie
 */
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const BONES = ["C_Hips", "L_LowerLeg", "R_LowerLeg", "L_Foot", "R_Foot", "L_ToeBase", "R_ToeBase", "C_Head"] as const;

it("kucanie", { timeout: 900_000 }, async () => {
  const out: Record<string, unknown> = {};
  const fps = Number(env.PORO_FPS ?? 60);
  const takes = CROUCHING.filter((t) => !env.PORO_RUCH || t.name.startsWith(env.PORO_RUCH));
  let following = 0 as EntityId;
  const stage = fingerStage(() => following);

  const guarded = (name: string): boolean => name === "kucki-straznik";
  // Those who wait for their turn stand out of sight, where they are not posed.
  const aside = { ...STAND, position: { x: 0, y: 0, z: 2000 } };
  takes.forEach((take, i) => {
    const id = (i + 1) as EntityId;
    stage.views.spawn(id, (guarded(take.name) ? { kind: "enemy", preset: "corpo", look: 5 } : { kind: "heroine" }) as never, aside);
    stage.views.setAppearance(id, guarded(take.name) ? appearanceOfEnemy(ENEMY_TYPES.tessen_guard) : take.armed ? { ...UNARMED, weapons: { ...UNARMED.weapons, secondary: WEAPON_CATALOG.unity9.look, active: "secondary" } } : UNARMED);
  });
  await stage.ready();
  for (const [i, take] of takes.entries()) {
    following = (i + 1) as EntityId;
    const id = following;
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
    const deep = [0, 0];
    let [slid, gone] = [0, 0];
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
      boots.forEach((low, k) => (deep[k] = Math.min(deep[k]!, low)));
      // Rolling from the heel to the toes, a boot that stands has one of the two still.
      slid += Math.min(...[3, 4, 5, 6].map((b) => Math.hypot(now[b]!.x - was[b]!.x, now[b]!.z - was[b]!.z))) * 100;
      gone += went.length();
      rows.push([i / fps, yaw, ...now.flatMap((p) => [p.x - place.x, p.y, p.z - place.z]), ...boots].map((v) => Math.round(v * 1000) / 1000));
      [was, before] = [now, { ...place }];
    }
    took.sort((a, b) => a - b);
    out[take.name] = {
      slide: Math.round((slid / Math.max(1, gone)) * 10) / 10, deep, most: Object.fromEntries(BONES.map((b, k) => [b, most[k]])), ms: Math.round(took[took.length >> 1]! * 1000) / 1000, ...(STEADY.includes(take) ? {} : { rows }),
    };
    stage.views.despawn(id, false);
  }
  stage.scene.getEngine().dispose();
  (writeFile as (f: string, t: string) => void)(env.PORO_OUT ?? "kucanie.json", JSON.stringify(out));
});
