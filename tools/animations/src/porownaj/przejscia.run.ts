// @ts-expect-error The engine's test helpers are typed for the browser; this file writes the disk.
import { writeFileSync as writeFile } from "node:fs";
import { it } from "vitest";
import type { EntityId, Transform } from "../../../../packages/core/src/index.ts";
import { Quaternion, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { setWeaponDrawn } from "../../../../packages/engine/src/renderer/character-animation.ts";
import { FISTS, UNARMED } from "./takes.ts";
import { GOES } from "./przejscia.ts";

/*
 * From one movement into another (G-2252): the furthest a bone of the heroine turns (degrees) and its joint goes against her
 * root (cm) in a frame, the toes, the hips and the head beside it, today and with every bone of the clip, at 30 and 60 frames a second.
 *
 *   PORO_OUT=<file.json> pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts przejscia
 */
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const D = 180 / Math.PI;
const BONES = /-m-J_Bip_(C|L|R)_(Hips|Spine|Chest|UpperChest|Neck|Head|Shoulder|UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot|ToeBase)$/;

it("przejscia", { timeout: 900_000 }, async () => {
  const out: Record<string, unknown> = {};
  for (const fps of [30, 60]) for (const full of [false, true]) {
    const stage = fingerStage(() => 1 as EntityId);
    for (const [i, go] of GOES.entries()) {
      const id = (i + 1) as EntityId;
      stage.views.spawn(id, { kind: "heroine" } as never, { ...STAND, position: { x: id * 10, y: 0, z: 0 } });
      stage.views.setAppearance(id, go.fists ? FISTS : UNARMED);
    }
    await stage.ready();
    for (const [i, go] of GOES.entries()) {
      const id = (i + 1) as EntityId;
      const rig = stage.views.rigOf(id)!;
      rig.full = full;
      // Only the figure the camera follows has an empty hand; any other keeps its arms as with a drawn gun.
      if (!go.fists) setWeaponDrawn(rig, false, true);
      const bones = rig.root.getDescendants(false).filter((n): n is TransformNode => BONES.test(n.name));
      let z = 0;
      let last: { at: Vector3; q: Quaternion }[] | null = null;
      const most = { deg: 0, degAt: "", cm: 0, cmAt: "", toes: 0, toesAt: "", hips: 0, hipsAt: "", head: 0, headAt: "" };
      const frames = Math.round((go.before + go.seconds) * fps);
      for (let f = 0; f < frames; f++) {
        const t = f / fps - go.before;
        const doing = go.doing(t, rig);
        z += (doing.speed ?? 0) / fps;
        stage.cam.set(id * 10, 1.6, z - 4);
        stage.views.move(id, { ...STAND, position: { x: id * 10, y: 0, z }, ...doing } as Transform);
        stage.views.update(1 / fps);
        rig.root.computeWorldMatrix(true);
        const root = rig.root.getAbsolutePosition();
        const now = bones.map((b) => {
          const q = new Quaternion();
          b.computeWorldMatrix(true).decompose(undefined, q);
          return { at: b.getAbsolutePosition().subtract(root), q };
        });
        if (last && t > 0) now.forEach((b, k) => {
          const deg = 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(b.q, last![k]!.q)))) * D;
          const cm = Vector3.Distance(b.at, last![k]!.at) * 100;
          const where = `${bones[k]!.name.split("_").slice(-2).join("_")} ${t.toFixed(2)}`;
          if (deg > most.toes && where.includes("ToeBase")) [most.toes, most.toesAt] = [deg, where];
          for (const [k, name] of [["hips", "C_Hips"], ["head", "C_Head"]] as const) if (where.startsWith(name) && cm > most[k]) [most[k], most[`${k}At`]] = [cm, where];
          if (deg > most.deg) [most.deg, most.degAt] = [deg, where];
          if (cm > most.cm) [most.cm, most.cmAt] = [cm, where];
        });
        last = now;
      }
      out[`${go.name}|${fps}|${full ? "nowe" : "dzis"}`] = most;
    }
    stage.scene.getEngine().dispose();
  }
  (writeFile as (f: string, t: string) => void)(env.PORO_OUT ?? "przejscia.json", JSON.stringify(out));
});
