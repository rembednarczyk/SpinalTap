import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, Matrix, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { toonSourceOf } from "../src/renderer/model-library";
import { STAND, fingerStage } from "./finger-measure";

/*
 * The phone in the hand of the game's models (G-2032): it lay on the edge of a closed fist, and the thumb went through its screen.
 * Measured on the skin as drawn, in the frame of the phone's own box, all along the clips: women, men, an old woman and a child.
 */

/** Who, and whether the clip their number gives them types in front of them (the others hold it at the ear). */
const WHO = [["akane", true], ["hana", false], ["ren", false], ["genzo", false], ["ume", true], ["hina", true]] as const;
const SECONDS = 24;

const fresh = (n: TransformNode): Matrix => {
  if (n.parent) fresh(n.parent as TransformNode);
  return n.computeWorldMatrix(true);
};

/** What the right hand does with the phone, in millimetres. */
interface Hold {
  /** How deep the skin of the hand that holds it goes into it, and of the other one. */
  readonly deep: number;
  readonly left: number;
  /** How far off its back the finger farthest from it is. */
  readonly off: number;
  /** The thumb's tip bone over the screen, and past its edge. */
  readonly over: number;
  readonly aside: number;
  /** The bend of the thumb's root (0..1). */
  readonly root: number;
  /** Cosine between the way out of the screen and the way to the eyes. */
  readonly eyes: number;
}

let stage: ReturnType<typeof fingerStage>;
/** The right hand's fingers whose touch is measured; the rest of that hand is -1, the left one -2. */
const FINGERS = ["R_Index", "R_Middle", "R_Ring", "R_Little"];
type Points = readonly { readonly mesh: AbstractMesh; readonly points: readonly (readonly [a: number, b: number, finger: number])[] }[];
const hands = new Map<number, Points>();

/** The vertices of a figure's hands and the middles of the edges between them, by the finger that moves them the most. */
const handsOf = (id: number): Points => {
  const known = hands.get(id);
  if (known) return known;
  const skin = stage.views.rigOf(id)!.root.getChildMeshes(false).filter((m) => m.isEnabled() && toonSourceOf(m)?.source.part === "skin" && /body/i.test(m.name));
  const out = skin.map((mesh) => {
    const [j, w, idx] = [mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!, mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)!, mesh.getIndices()!];
    const bones = new Map<number, string>();
    for (const v of idx) {
      let k = 0;
      for (let i = 1; i < 4; i++) if (w[v * 4 + i]! > w[v * 4 + k]!) k = i;
      const bone = mesh.skeleton!.bones[j[v * 4 + k]!]!.name;
      if (/[LR]_(Hand|Thumb|Index|Middle|Ring|Little)/.test(bone)) bones.set(v, bone);
    }
    const points: [number, number, number][] = [];
    idx.forEach((a, t) => {
      const b = idx[t % 3 === 2 ? t - 2 : t + 1]!;
      if (bones.has(a) && bones.has(b)) points.push([a, b, bones.get(a)!.includes("L_") ? -2 : FINGERS.findIndex((f) => bones.get(a)!.includes(f))]);
    });
    return { mesh, points };
  });
  hands.set(id, out);
  return out;
};

const holdOf = (id: number): Hold => {
  const phone = stage.scene.meshes.find((m) => m.name.startsWith(`e${id}-phone-`))!;
  const back = Matrix.Invert(fresh(phone));
  const half = phone.getBoundingInfo().boundingBox.extendSize.scale(1000);
  const inPhone = (n: TransformNode, up = 0) => Vector3.TransformCoordinates(fresh(n).getTranslation().addInPlaceFromFloats(0, up, 0), back).scaleInPlace(1000);
  const nearest = FINGERS.map(() => Infinity);
  let [deep, left] = [0, 0];
  for (const { mesh, points } of handsOf(id)) {
    const place = fresh(mesh).multiply(back);
    mesh.skeleton!.prepare(true);
    const p = mesh.getPositionData(true, false)!;
    const at = (v: number) => Vector3.TransformCoordinates(new Vector3(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!), place).scaleInPlace(1000);
    for (const [a, b, finger] of points)
      for (const q of [at(a), Vector3.Center(at(a), at(b))]) {
        const out = [Math.abs(q.x) - half.x, Math.abs(q.y) - half.y, Math.abs(q.z) - half.z];
        const most = Math.max(...out);
        if (finger === -2) left = Math.max(left, -most);
        else deep = Math.max(deep, -most);
        if (finger >= 0) nearest[finger] = Math.min(nearest[finger]!, most <= 0 ? 0 : Math.hypot(...out.map((o) => Math.max(0, o))));
      }
  }
  const bone = (name: string) => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${name}`)!;
  const tip = inPhone(bone("R_Thumb3").getChildren((n): n is TransformNode => "position" in n, true)[0]!);
  return { root: stage.views.rigOf(id)!.hands.fingers[6]!, deep, left, off: Math.max(...nearest), over: tip.z - half.z, aside: Math.max(Math.abs(tip.x) - half.x, Math.abs(tip.y) - half.y), eyes: inPhone(bone("C_Head"), 0.07).normalize().z };
};

beforeAll(async () => {
  stage = fingerStage(() => 999);
  stage.cam.set(0, 1.5, 2);
  WHO.forEach(([cast], i) => {
    stage.views.spawn(i + 1, { kind: "npc", preset: "civilian", cast } as CharacterDescriptor, STAND);
    stage.acts.set(i + 1, "phone");
  });
  await stage.ready();
});
afterAll(() => {
  stage.scene.dispose();
  vi.unstubAllGlobals();
});

describe("the phone in the hand (G-2032)", () => {
  const seen = WHO.map((): Hold[] => []);
  const of = (i: number, k: keyof Hold) => seen[i]!.map((h) => h[k]);
  beforeAll(() => {
    for (let k = 0; k < SECONDS * 30; k++) {
      stage.views.update(1 / 30);
      if (k > 45 && k % 24 === 0) WHO.forEach((_, i) => seen[i]!.push(holdOf(i + 1)));
    }
  }, 60_000);

  it.each(WHO.map(([cast, types], i) => ({ cast, types, i })))("$cast: lies on the fingers, the thumb over its screen", ({ cast, types, i }) => {
    // The child's small hand takes the same phone: its palm goes into the edge a little. Before: 6 mm (through half of the phone) for everyone.
    expect(Math.max(...of(i, "deep"))).toBeLessThan(cast === "hina" ? 2.1 : 0.6);
    expect(Math.max(...of(i, "off"))).toBeLessThan(3.6);
    expect(Math.min(...of(i, "over"))).toBeGreaterThan(1.5);
    expect(Math.max(...of(i, "over"))).toBeLessThan(17);
    expect(Math.max(...of(i, "aside"))).toBeLessThan(1);
    // The other hand comes by in the clip: it may cross the phone now and then while typing, never in a call.
    expect(of(i, "left").filter((d) => d > 0).length).toBeLessThanOrEqual(types ? 5 : 0);
    expect(of(i, "eyes").reduce((a, b) => a + b) / seen[i]!.length).toBeGreaterThan(0.6);
  });

  it("keeps the thumb's movement as far as the screen", () => {
    expect(Math.min(...of(0, "root"))).toBeLessThan(0.1);
    expect(Math.max(...of(0, "root"))).toBeCloseTo(0.5, 2);
  });
});
