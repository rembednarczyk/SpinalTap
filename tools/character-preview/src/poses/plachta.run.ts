// @ts-expect-error The engine's test helpers are typed for the browser (tsconfig.json here); this file reads the disk.
import { readFileSync as readFile } from "node:fs";
import { it, vi } from "vitest";
import { Quaternion, Scene, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { ToonMaterials } from "../../../../packages/engine/src/npr/toon-material.ts";
import { ModelLibrary } from "../../../../packages/engine/src/renderer/model-library.ts";
import { SheetChains } from "../../../../packages/engine/src/renderer/sheet-chains.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";

/*
 * What a garment's sheet on chains costs the processor, and how far its movement at 30 pictures a second goes from that at 60 (ADR-0132 E3f):
 * the game's own clips are taken down bone by bone at 60 pictures a second and played to the file's sheet again, every picture and every second one,
 * from the same picture on (`razem`) and from the one before (`obok`: the pictures at 30 a second then fall between those the sheet gathers at 60).
 * `szarpnięcie`: how much a joint's way changes from one of the 60 pictures to the next, in the figure's own frame.
 *
 *   SEKI_PLACHTA=a.vrm pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts --disable-console-intercept
 */
type Views = ReturnType<typeof fingerStage>["views"];
type EntityId = Parameters<Views["move"]>[0];
type Transform = Parameters<Views["move"]>[1];
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const FPS = 60;
const ID = 1 as EntityId;
/** Name, metres a second, pictures that count (after two seconds that do not), and what he does. */
const CLIPS: readonly (readonly [name: string, speed: number, pictures: number, how?: "sit" | "crouch" | "turn"])[] = [
  ["stanie", 0, 180],
  ["chod", 1.4, 180],
  ["bieg", 5, 120],
  ["zwrot", 0, 120, "turn"],
  ["zwrot w biegu", 5, 120, "turn"],
  ["siad", 0, 150, "sit"],
  ["kucanie", 0, 150, "crouch"],
];
/** Seconds of a half turn, and figures the cost is worked out for. */
const TURNING = 0.5;
const FIGURES = [1, 5, 12];
/** Times the clips are played before the clock counts: the first ones run unoptimized. */
const WARM = 6;

interface Picture {
  readonly root: readonly [Vector3, Quaternion, Vector3];
  readonly bones: readonly (readonly [Vector3, Quaternion])[];
}
const turnOf = (n: TransformNode): Quaternion => n.rotationQuaternion?.clone() ?? Quaternion.RotationYawPitchRoll(n.rotation.y, n.rotation.x, n.rotation.z);

it("measures a sheet", async () => {
  const file = env.SEKI_PLACHTA!;
  const stage = fingerStage(() => ID, { civilian: { url: file } } as unknown as Parameters<typeof fingerStage>[1], 0);
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array((readFile as (path: string) => Uint8Array<ArrayBuffer>)(file)).buffer) }));
  stage.views.spawn(ID, { kind: "npc", preset: "civilian" } as unknown as Parameters<Views["spawn"]>[1], STAND);
  await stage.ready();
  const nodes = stage.scene.transformNodes.filter((n): n is TransformNode => n.name.startsWith(`e${ID}-m-J_`) && !n.name.includes("J_Sheet"));
  let top = nodes[0]!;
  while (top.parent && !top.name.includes("__root__")) top = top.parent as TransformNode;
  const taken = CLIPS.map(([, speed, pictures, how]) => {
    let [x, z] = [0, 0];
    return Array.from({ length: 2 * FPS + pictures }, (_, i): Picture => {
      const t = (i + 1) / FPS - 2;
      const yaw = how === "turn" ? Math.PI * Math.min(1, Math.max(0, t / TURNING)) : 0;
      stage.acts.set(ID, t > 0 && how === "sit" ? how : null);
      z += (speed / FPS) * Math.cos(yaw);
      x += (speed / FPS) * Math.sin(yaw);
      stage.views.move(ID, { ...STAND, yaw, position: { x, y: 0, z }, speed, ...(t > 0 && how === "crouch" ? { crouch: 1 } : {}) } as Transform);
      stage.views.update(1 / FPS);
      const root = [new Vector3(), new Quaternion(), new Vector3()] as const;
      top.computeWorldMatrix(true).decompose(...root);
      return { root, bones: nodes.map((n) => [n.position.clone(), turnOf(n)]) };
    });
  });
  const scene = new Scene(stage.scene.getEngine());
  const model = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url: file }, "k");
  const other = nodes.map((n) => scene.getTransformNodeByName(`k-${n.name.split("-m-")[1]}`)!);
  const joints = model.sheets.flatMap((s) => s.joints.flat()).map((n) => scene.getTransformNodeByName(`${model.prefix}${n}`)!);
  /** Plays every `every`-th picture of a clip from its picture `first` on; gives where the joints were at each, and the microseconds a picture took. */
  const play = (clip: readonly Picture[], every: number, reach = 12, first = 1): { seen: Vector3[][]; cost: number } => {
    const sheets = model.sheets.map((s) => SheetChains.create(model.root, s, model.prefix)!);
    const seen: Vector3[][] = [];
    let [spent, count] = [0, 0];
    for (let i = first; i < clip.length; i += every) {
      const { root, bones } = clip[i]!;
      model.root.scaling.copyFrom(root[0]);
      model.root.rotationQuaternion = root[1].clone();
      model.root.position.copyFrom(root[2]);
      other.forEach((n, k) => {
        n.position.copyFrom(bones[k]![0]);
        n.rotationQuaternion = bones[k]![1].clone();
      });
      const from = performance.now();
      for (const s of sheets) s.update(every / FPS, 0, reach);
      // The first picture hangs the sheet: it is told apart.
      if (i > first) [spent, count] = [spent + performance.now() - from, count + 1];
      if (i >= 2 * FPS) seen.push(joints.map((n) => n.position.scale(1 / (n.scaling.x || 1))));
    }
    return { seen, cost: (spent / count) * 1000 };
  };
  const lines: string[] = [];
  for (let i = 0; i < WARM; i++) for (const clip of taken) for (const every of [1, 2]) for (const reach of [0, 12]) play(clip, every, reach);
  const total = { slow: 0, quick: 0, still: 0 };
  CLIPS.forEach(([name], n) => {
    const [slow, quick, beside, still] = [play(taken[n]!, 2), play(taken[n]!, 1), play(taken[n]!, 1, 12, 0), play(taken[n]!, 1, 0)];
    const spread = (values: number[], share: number): string => values.sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * share))]!.toFixed(1);
    const off = (other: Vector3[][]): string => {
      const all = slow.seen.map((p, i) => Math.max(...p.map((q, k) => Vector3.Distance(q, other[2 * i + 1]![k]!))) * 1000);
      return `połowa ${spread(all, 0.5)}, p95 ${spread(all, 0.95)}, najwięcej ${spread(all, 1)}`;
    };
    const shaken = quick.seen.slice(2).flatMap((p, i) => p.map((q, k) => q.add(quick.seen[i]![k]!).subtract(quick.seen[i + 1]![k]!.scale(2)).length() * 1000));
    lines.push(`${name}: 30 a 60 kl./s razem ${off(quick.seen)} mm, obok ${off(beside.seen)} mm; szarpnięcie przy 60 kl./s p99 ${spread(shaken, 0.99)}, najwięcej ${spread(shaken, 1)} mm; koszt klatki przy 60 kl./s ${quick.cost.toFixed(0)}, przy 30 ${slow.cost.toFixed(0)}, stała ${still.cost.toFixed(0)} µs`);
    total.slow += slow.cost / CLIPS.length;
    total.quick += quick.cost / CLIPS.length;
    total.still += still.cost / CLIPS.length;
  });
  let hang = 0;
  for (let i = 0; i < 20; i++) {
    const sheet = SheetChains.create(model.root, model.sheets[0]!, model.prefix)!;
    const from = performance.now();
    sheet.update(1 / FPS, 0, 12);
    hang += (performance.now() - from) / 20;
  }
  lines.push(`przyjście postaci: ${hang.toFixed(2)} ms raz`);
  for (const n of FIGURES) lines.push(`${n} postaci: ${((n * total.quick) / 1000).toFixed(2)} ms na klatkę przy 60 kl./s, ${((n * total.slow) / 1000).toFixed(2)} ms przy 30, stałe ${((n * total.still) / 1000).toFixed(3)} ms`);
  console.info(lines.join("\n"));
}, 60_000);
