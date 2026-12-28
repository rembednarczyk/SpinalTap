import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, Matrix, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { toonSourceOf } from "../src/renderer/model-library";
import { activityFrame } from "../src/renderer/clips/activity-clips";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { figureSeed } from "../src/renderer/clips/pose-lay";
import { FIST_DEGREES } from "../src/renderer/clips/finger-table";
import { GAME, STAND, bentOf, fingerStage } from "./finger-measure";

/*
 * The phone in the hand of the game's models (G-2032): it lay on the edge of a closed fist, and the thumb went through its screen.
 * Measured on the skin as drawn, in the frame of the phone's own box, all along the clips: women, men, an old woman and a child, each
 * in the three clips. The clip goes with the figure's number.
 */
const WHO = [
  [1, "akane", "types"], [5, "ume", "types"], [6, "hina", "types"], [8, "goro", "types"],
  [2, "hana", "talks"], [3, "takumi", "talks"], [4, "genzo", "talks"], [13, "setsuko", "talks"], [16, "hina", "talks"], [18, "kurosawa", "talks"],
  [7, "hana", "paces"], [10, "genzo", "paces"], [11, "kurosawa", "paces"], [15, "setsuko", "paces"], [17, "hina", "paces"],
] as const;
const CLIPS = { types: BODY_CLIPS.phoneText, talks: BODY_CLIPS.phoneTalk, paces: BODY_CLIPS.phonePace } as const;
const SECONDS = 40;
const MODEL = new Map<number, string>(WHO.map(([id, cast]) => [id, GAME.cast![cast]!.url]));

const fresh = (n: TransformNode): Matrix => {
  if (n.parent) fresh(n.parent as TransformNode);
  return n.computeWorldMatrix(true);
};

/** What the right hand does with the phone, in millimetres. */
interface Hold {
  /** How deep the skin of the hand that holds it goes into it, and of the other one. */
  readonly deep: number;
  readonly left: number;
  /** How far the skin of the head comes out of the screen's plane inside the phone's outline; under 0: the room between them. */
  readonly head: number;
  /** How far from it each of `FINGERS` is. */
  readonly off: readonly number[];
  /** The middle knuckle over the middle of the phone, on the screen's side; under 0: behind it. */
  readonly knuckle: number;
  /** The thumb's tip bone over the screen, and past its edge. */
  readonly over: number;
  readonly aside: number;
  /** The bend of the thumb's root (0..1). */
  readonly root: number;
  /** Cosine between the way out of the screen and the way to the eyes. */
  readonly eyes: number;
}

let stage: ReturnType<typeof fingerStage>;
/** The right hand's fingers whose touch is measured; the rest of that hand is -1, the left one -2, the head -3. */
const FINGERS = ["R_Index", "R_Middle", "R_Ring", "R_Little", "R_Thumb"];
type Points = readonly { readonly mesh: AbstractMesh; readonly points: readonly (readonly [a: number, b: number, finger: number])[] }[];
const hands = new Map<number, Points>();

/** The vertices of a figure's hands and head and the middles of the edges between them, by the finger that moves them the most. */
const handsOf = (id: number): Points => {
  const known = hands.get(id);
  if (known) return known;
  const skin = stage.views.rigOf(id)!.root.getChildMeshes(false).filter((m) => m.isEnabled() && toonSourceOf(m)?.source.part === "skin");
  const out = skin.map((mesh) => {
    const [j, w, idx] = [mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!, mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)!, mesh.getIndices()!];
    const bones = new Map<number, string>();
    for (const v of idx) {
      let k = 0;
      for (let i = 1; i < 4; i++) if (w[v * 4 + i]! > w[v * 4 + k]!) k = i;
      const bone = mesh.skeleton!.bones[j[v * 4 + k]!]!.name;
      if (/[LR]_(Hand|Thumb|Index|Middle|Ring|Little)|C_(Head|Neck)/.test(bone)) bones.set(v, bone);
    }
    const points: [number, number, number][] = [];
    idx.forEach((a, t) => {
      const b = idx[t % 3 === 2 ? t - 2 : t + 1]!;
      if (bones.has(a) && bones.has(b)) points.push([a, b, bones.get(a)!.includes("C_") ? -3 : bones.get(a)!.includes("L_") ? -2 : FINGERS.findIndex((f) => bones.get(a)!.includes(f))]);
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
  let [deep, left, head] = [0, 0, -Infinity];
  for (const { mesh, points } of handsOf(id)) {
    const place = fresh(mesh).multiply(back);
    mesh.skeleton!.prepare(true);
    const p = mesh.getPositionData(true, false)!;
    const at = (v: number) => Vector3.TransformCoordinates(new Vector3(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!), place).scaleInPlace(1000);
    for (const [a, b, finger] of points)
      for (const q of [at(a), Vector3.Center(at(a), at(b))]) {
        const out = [Math.abs(q.x) - half.x, Math.abs(q.y) - half.y, Math.abs(q.z) - half.z];
        const most = Math.max(...out);
        if (finger === -3) {
          if (Math.max(out[0]!, out[1]!) < 0) head = Math.max(head, half.z - q.z);
        } else if (finger === -2) left = Math.max(left, -most);
        else deep = Math.max(deep, -most);
        if (finger >= 0) nearest[finger] = Math.min(nearest[finger]!, most <= 0 ? 0 : Math.hypot(...out.map((o) => Math.max(0, o))));
      }
  }
  const bone = (name: string) => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${name}`)!;
  const tip = inPhone(bone("R_Thumb3").getChildren((n): n is TransformNode => "position" in n, true)[0]!);
  return { root: bentOf(stage.scene, id, MODEL.get(id)!)[6]! / FIST_DEGREES[0]!, deep, left, head, off: nearest, knuckle: inPhone(bone("R_Middle1")).z, over: tip.z - half.z, aside: Math.max(Math.abs(tip.x) - half.x, Math.abs(tip.y) - half.y), eyes: inPhone(bone("C_Head"), 0.07).normalize().z };
};

beforeAll(async () => {
  stage = fingerStage(() => 999);
  stage.cam.set(0, 1.5, 2);
  for (const [id, cast] of WHO) {
    stage.views.spawn(id, { kind: "npc", preset: "civilian", cast } as CharacterDescriptor, STAND);
    stage.acts.set(id, "phone");
  }
  await stage.ready();
});
afterAll(() => {
  stage.scene.dispose();
  vi.unstubAllGlobals();
});

const seen = new Map<number, Hold[]>();
beforeAll(() => {
  for (let k = 0; k < SECONDS * 30; k++) {
    stage.views.update(1 / 30);
    if (k > 45 && k % 24 === 0) for (const [id] of WHO) seen.set(id, [...(seen.get(id) ?? []), holdOf(id)]);
  }
}, 60_000);
const of = <K extends keyof Hold>(id: number, k: K): Hold[K][] => seen.get(id)!.map((h) => h[k]);
const farthest = (id: number, fingers: readonly number[]): number => Math.max(...of(id, "off").flatMap((o) => fingers.map((i) => o[i]!)));

describe("the phone in the hand (G-2032)", () => {
  it("has a figure of each clip", () => {
    for (const [id, , does] of WHO) expect(activityFrame(stage.views.rigOf(id)!, "phone", 0)!.head.asArray()).toEqual(sampleBody(CLIPS[does], figureSeed(stage.views.rigOf(id)!) * CLIPS[does].cycle, true).head.asArray());
  });

  it.each(WHO)("%i, %s, who %s: goes into neither the hand that holds it nor the head", (id, cast, does) => {
    // The child's small hand takes the same phone: typing, its palm goes into the edge a little. Before: 6 mm (through half of the phone) for everyone.
    expect(Math.max(...of(id, "deep"))).toBeLessThan(does === "types" ? (cast === "hina" ? 2.1 : 1) : 1);
    expect(Math.max(...of(id, "head"))).toBeLessThan(0);
    expect(Math.max(...of(id, "knuckle"))).toBeLessThan(-6);
    // The other hand comes by in the clip: it may cross the phone now and then while typing, never in a call.
    expect(of(id, "left").filter((d) => d > 0).length).toBeLessThanOrEqual(does === "types" ? 9 : 0);
  });

  it.each(WHO.filter(([, , does]) => does === "types"))("%i, %s, who types: it lies on the fingers, the thumb over its screen", (id) => {
    expect(farthest(id, [0, 1, 2, 3])).toBeLessThan(2.5);
    expect(Math.min(...of(id, "over"))).toBeGreaterThan(1.5);
    expect(Math.max(...of(id, "over"))).toBeLessThan(19);
    expect(Math.max(...of(id, "aside"))).toBeLessThan(4);
    expect(of(id, "eyes").reduce((a, b) => a + b) / seen.get(id)!.length).toBeGreaterThan(0.6);
  });

  it.each(WHO.filter(([, , does]) => does !== "types"))("%i, %s, who %s: the thumb and the index finger have it, its screen to the head", (id) => {
    expect(farthest(id, [0, 4])).toBeLessThan(5);
    expect(of(id, "eyes").reduce((a, b) => a + b) / seen.get(id)!.length).toBeGreaterThan(0.15);
  });

  it("keeps the thumb's movement as far as the screen while typing", () => {
    expect(Math.min(...of(1, "root"))).toBeLessThan(0.1);
    expect(Math.max(...of(1, "root"))).toBeCloseTo(0.5, 2);
  });
});
