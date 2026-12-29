import { expect, it } from "vitest";
import type { EntityId, Transform } from "../../../packages/core/src/index.ts";
import { setWeaponDrawn } from "../../../packages/engine/src/renderer/character-animation.ts";
import { FULL_BONES } from "../../../packages/engine/src/renderer/clips/full-clip.ts";
import { STAND, fingerStage } from "../../../packages/engine/test/finger-measure.ts";
import { bindOf, offClip } from "../src/porownaj/kosci.ts";
import { FISTS, TAKES, UNARMED } from "../src/porownaj/takes.ts";
import table from "./wiernosc.json" with { type: "json" };

/*
 * How far the heroine's bones are off her clips' (G-2252): per movement and bone the 90th percentile of its pictures, no more
 * than `wiernosc.json` has it (degrees), which is what was measured and 2 over. `WIERNOSC=1 pnpm exec vitest run <this file> --update=all` measures it anew.
 */
const WRITES = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env.WIERNOSC !== undefined;
const LIMITS = table as unknown as Readonly<Record<string, readonly number[]>>;

it("shows the bones of her clips", async () => {
  const stage = fingerStage(() => 1 as EntityId);
  for (const [i, take] of TAKES.entries()) {
    const id = (i + 1) as EntityId;
    stage.views.spawn(id, { kind: "heroine" } as never, { ...STAND, position: { x: id * 10, y: 0, z: 0 } });
    stage.views.setAppearance(id, take.fists ? FISTS : UNARMED);
  }
  await stage.ready();
  const got = Object.fromEntries(TAKES.map((take, i) => {
    const id = (i + 1) as EntityId;
    const rig = stage.views.rigOf(id)!;
    if (!take.fists) setWeaponDrawn(rig, false, true);
    const off = FULL_BONES.map(() => [] as number[]);
    let bind: ReturnType<typeof bindOf> | null = null;
    let z = 0;
    for (let f = -Math.round(take.before * 30); f < Math.round(take.seconds * 30); f++) {
      const t = f / 30;
      if (f === 0) take.start?.(rig);
      const doing = take.doing(t);
      z += (doing.speed ?? 0) / 30;
      stage.cam.set(id * 10, 1.6, z - 4);
      stage.views.move(id, { ...STAND, position: { x: id * 10, y: 0, z }, ...doing } as Transform);
      stage.views.update(1 / 30);
      bind ??= bindOf(stage, id, "seki.vrm");
      if (f >= 0) offClip(stage, id, take, t, bind)?.forEach((d, b) => off[b]!.push(d));
    }
    return [take.name, off.map((d) => d.sort((a, b) => a - b)[Math.floor(0.9 * d.length)]!)];
  }));
  if (WRITES) return void (await expect(`{\n${Object.entries(got).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v.map((x) => Math.ceil(x * 10 + 20) / 10))}`).join(",\n")}\n}\n`).toMatchFileSnapshot("./wiernosc.json"));
  const over = TAKES.flatMap(({ name }) => FULL_BONES.flatMap((b, i) => (got[name]![i]! > (LIMITS[name]?.[i] ?? 0) ? [`${name} ${b} ${got[name]![i]!.toFixed(1)}`] : [])));
  expect(over).toEqual([]);
});
