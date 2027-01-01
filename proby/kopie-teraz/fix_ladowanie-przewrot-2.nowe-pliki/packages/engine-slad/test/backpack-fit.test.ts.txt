import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { EntityId } from "@seki/core";
import { Surface } from "../../../tools/character-preview/src/measure/surface";
import { type AbstractMesh, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import type { CharacterModels } from "../src/renderer/character-models";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { resolveModel } from "../src/renderer/model-cast";
import { toonSourceOf } from "../src/renderer/model-library";
import { backgroundLookOf, backgroundVariantOf } from "../src/renderer/model-variant";
import { GAME, STAND, fingerStage } from "./finger-measure";

/*
 * The backpack against the clothes on every body that wears one, as the game poses it (G-2149): its sack lies on the back,
 * and neither it nor its straps are in the cloth deeper than the outline hides.
 */

const stage = fingerStage(() => 999 as EntityId);
const modelsOf = (): CharacterModels => (stage.views as unknown as { models: CharacterModels }).models;
afterAll(() => stage.scene.getEngine().dispose());

/** A resident of the street in this file who has a pack: the first look that draws both. */
const passerBy = (url: string): CharacterDescriptor => {
  for (let look = 1; look < 4000; look++) {
    const spec = resolveModel(GAME, { fallback: "civilian", pool: "civilian", look } as never);
    if (spec?.url === url && backgroundLookOf(backgroundVariantOf(look), "civilian", false, url).accessories.some((a) => a.id === "bag")) return { kind: "npc", preset: "civilian", look } as CharacterDescriptor;
  }
  throw new Error(url);
};
const cast = (name: string): CharacterDescriptor => ({ kind: "npc", preset: "civilian", cast: name }) as CharacterDescriptor;

const fresh = (n: TransformNode | null): void => {
  if (!n) return;
  fresh(n.parent as TransformNode | null);
  n.computeWorldMatrix(true);
};

/** A mesh's surface as posed now, in the scene, its front out. */
const surfaceOf = (mesh: AbstractMesh): { surface: Surface; at: Float32Array } => {
  for (const b of mesh.skeleton!.bones) fresh(b.getTransformNode());
  fresh(mesh);
  mesh.skeleton!.prepare(true);
  const world = mesh.getWorldMatrix();
  const at = new Float32Array(mesh.getPositionData(true)!);
  const up = mesh.getVerticesData(VertexBuffer.NormalKind)!;
  const ix = Uint32Array.from(mesh.getIndices()!);
  const rest = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const v = (from: ArrayLike<number>, i: number): Vector3 => new Vector3(from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!);
  let turn = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i]!, ix[i + 1]!, ix[i + 2]!];
    turn += Vector3.Dot(Vector3.Cross(v(rest, b).subtract(v(rest, a)), v(rest, c).subtract(v(rest, a))), v(up, a).add(v(up, b)).add(v(up, c)));
  }
  for (let i = 0; i < at.length; i += 3) Vector3.TransformCoordinates(v(at, i / 3), world).toArray(at, i);
  if (turn * world.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2]!, ix[i + 1]!];
  return { surface: new Surface({ positions: at, indices: ix }), at };
};

interface Fit {
  /** The deepest point of the pack in the cloth over the shoulders and the chest, and behind the back (mm). */
  readonly straps: number;
  readonly sack: number;
  /** Between the cloth and the pack at the shoulder blades and at the waist: the middle one of nine lines (mm). */
  readonly blades: number;
  readonly waist: number;
}

const measure = (id: EntityId): Fit => {
  const { model, worn } = modelsOf().of(stage.views.rigOf(id)!)!;
  const cloth = model.meshes.filter((m) => m.isEnabled() && m.getTotalVertices() > 0 && toonSourceOf(m)?.source.part === "torso").map((m) => surfaceOf(m).surface);
  const pack = surfaceOf(worn.pack!.mesh!);
  const bone = (name: string): TransformNode => worn.pack!.mesh!.skeleton!.bones.find((b) => b.name.endsWith(name))!.getTransformNode()!;
  const at = (name: string): Vector3 => bone(name).getAbsolutePosition().clone();
  const [hips, neck, left, right] = [at("C_Hips"), at("C_Neck"), at("L_UpperArm"), at("R_UpperArm")];
  const up = neck.subtract(hips).normalize();
  const middle = pack.at.reduce((sum, v, i) => (sum.addInPlaceFromFloats(i % 3 === 0 ? v : 0, i % 3 === 1 ? v : 0, i % 3 === 2 ? v : 0), sum), Vector3.Zero()).scale(3 / pack.at.length);
  const aside = right.subtract(left).normalize();
  const back = Vector3.Cross(up, aside).normalize();
  if (Vector3.Dot(back, middle.subtract(neck)) < 0) back.scaleInPlace(-1);
  const [straps, sack] = [[0], [0]];
  for (let i = 0; i < pack.at.length; i += 3) {
    const p = new Vector3(pack.at[i]!, pack.at[i + 1]!, pack.at[i + 2]!);
    for (const c of cloth) {
      const near = c.nearest(p.x, p.y, p.z)!;
      if (!near.outside && !near.rim) (Vector3.Dot(p.subtract(neck), back) > 0.05 ? sack : straps).push(near.distance * 1000);
    }
  }
  const shoulders = left.add(right).scale(0.5);
  const long = Vector3.Distance(shoulders, hips);
  const gap = (down: number): number => {
    const gaps: number[] = [];
    for (const x of [-0.04, 0, 0.04])
      for (const y of [-0.05, 0, 0.05]) {
        const o = shoulders.subtract(up.scale((down + y) * long)).add(aside.scale(x));
        const hit = pack.surface.cast(o.asArray() as [number, number, number], back.asArray() as [number, number, number]);
        if (!hit) continue;
        const p = o.add(back.scale(hit.t));
        const to = cloth.map((c) => c.cast(p.asArray() as [number, number, number], back.scale(-1).asArray() as [number, number, number])?.t ?? Infinity);
        gaps.push(Math.min(...to) * 1000);
      }
    gaps.sort((a, b) => a - b);
    return gaps[gaps.length >> 1] ?? Infinity;
  };
  return { straps: Math.max(...straps), sack: Math.max(...sack), blades: gap(0.15), waist: gap(0.7) };
};

const WEARERS = [["hina", cast("hina")], ["nao", cast("nao")], ["a woman", passerBy("civilian.vrm")], ["a man", passerBy("ganger.vrm")], ["a man in kaito's", passerBy("kaito.vrm")]] as const;

describe("the pack on every body that wears one (G-2149)", () => {
  beforeAll(async () => {
    WEARERS.forEach(([, view], i) => stage.views.spawn((i + 1) as EntityId, view, STAND));
    await stage.ready();
  }, 20_000);

  it.each(WEARERS.map(([who], i) => [who, i + 1] as const))("%s: on the back in a stand, a walk, a run, a sprint and a crouch", (who, n) => {
    const id = n as EntityId;
    const seen: Record<string, Fit> = {};
    for (const [doing, speed, amount] of [["stands", 0, 0], ["walks", 1.4, 0], ["runs", 4.2, 0], ["sprints", 6, 0], ["crouches", 0, 1]] as const)
      for (let i = 1; i <= 40; i++) {
        stage.views.move(id, { ...STAND, speed, crouch: amount } as never);
        stage.views.update(1 / 30);
        if (i >= 20 && i % 10 === 0) seen[`${doing} ${i}`] = measure(id);
      }
    const worst = (k: keyof Fit): number => Math.max(...Object.values(seen).map((f) => f[k]));
    // The card's limits: the straps, seen from the front, 3 mm in the cloth; the sack 20 mm off the back, blades and waist.
    expect(worst("straps"), "straps").toBeLessThan(3);
    expect(worst("sack"), "sack").toBeLessThan(3);
    expect(worst("blades"), "blades").toBeLessThan(20);
    expect(worst("waist"), "waist").toBeLessThan(20);
  });
});
