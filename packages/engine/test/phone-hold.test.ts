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
 * Typing is measured on the skin as drawn, in the frame of the phone's own box, all along the clip: women, a man and a child. A call is as
 * it was before (G-2174). The clip goes with the figure's number.
 */
const TYPISTS = [[1, "akane"], [5, "ume"], [6, "hina"], [8, "goro"]] as const;
/** Those in a call, with the middle of the phone in the hand bone's axes, in millimetres, as measured on main before G-2032. */
const CALLERS = [
  [2, "hana", "talks", [69.7, -3, -30.6]], [3, "takumi", "talks", [68.4, -3, -29.9]], [4, "genzo", "talks", [60.4, -2.6, -26.4]],
  [13, "setsuko", "talks", [87.1, -3.8, -38.2]], [16, "hina", "talks", [94.2, -4.1, -41.3]], [18, "kurosawa", "talks", [66.4, -2.9, -29]],
  [7, "hana", "paces", [69.7, -3, -30.6]], [10, "genzo", "paces", [60.4, -2.6, -26.4]], [11, "kurosawa", "paces", [66.4, -2.9, -29]],
  [15, "setsuko", "paces", [87.1, -3.8, -38.2]], [17, "hina", "paces", [94.2, -4.1, -41.3]],
] as const;
/** The ways along that phone and out of its screen in the same axes, the same for all of them within half a degree. */
const CALL_TURN = [[-0.999, 0.047, 0.008], [-0.008, 0.008, -1]] as const;
const WHO = [...TYPISTS.map(([id, cast]) => [id, cast, "types"] as const), ...CALLERS];
const CLIPS = { types: BODY_CLIPS.phoneText, talks: BODY_CLIPS.phoneTalk, paces: BODY_CLIPS.phonePace } as const;
const SECONDS = 40;
const MODEL = new Map<number, string>(WHO.map(([id, cast]) => [id, GAME.cast![cast]!.url]));

const fresh = (n: TransformNode): Matrix => {
  if (n.parent) fresh(n.parent as TransformNode);
  return n.computeWorldMatrix(true);
};

/** What a typist's right hand does with the phone, in millimetres. */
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

/** How a caller's phone goes with the hand, and how far the fingers are from the clip's. */
interface Call {
  readonly at: Vector3;
  readonly turn: readonly Vector3[];
  /** The most of the right hand's bends, 1 a fist. */
  readonly fingers: number;
}

const callOf = (id: number, seconds: number): Call => {
  const phone = stage.scene.meshes.find((m) => m.name.startsWith(`e${id}-phone-`))!;
  const inHand = fresh(phone).multiply(Matrix.Invert(fresh(stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_R_Hand`)!)));
  const clip = activityFrame(stage.views.rigOf(id)!, "phone", seconds)!.fingers!;
  return {
    at: inHand.getTranslation().scaleInPlace(1000),
    turn: [Vector3.Up(), Vector3.Forward()].map((v) => Vector3.TransformNormal(v, inHand).normalize()),
    fingers: Math.max(...bentOf(stage.scene, id, MODEL.get(id)!).slice(6).map((bent, i) => Math.abs(bent / FIST_DEGREES[i]! - clip[6 + i]!))),
  };
};

beforeAll(() => {
  stage = fingerStage(() => 999);
  stage.cam.set(0, 1.5, 2);
});
// One by one: the first look of a figure at its file measures its clothes, and all of them in one hook ran past its 10 s in CI.
for (const [id, cast] of WHO)
  beforeAll(async () => {
    stage.views.spawn(id, { kind: "npc", preset: "civilian", cast } as CharacterDescriptor, STAND);
    stage.acts.set(id, "phone");
    await stage.ready();
  });
afterAll(() => {
  stage.scene.dispose();
  vi.unstubAllGlobals();
});

const seen = new Map<number, Hold[]>(TYPISTS.map(([id]) => [id, []]));
const calls = new Map<number, Call[]>(CALLERS.map(([id]) => [id, []]));
beforeAll(() => {
  for (let k = 0; k < SECONDS * 30; k++) {
    stage.views.update(1 / 30);
    if (k <= 45 || k % 24 !== 0) continue;
    for (const [id, all] of seen) all.push(holdOf(id));
    for (const [id, all] of calls) all.push(callOf(id, (k + 1) / 30));
  }
}, 60_000);
const of = <K extends keyof Hold>(id: number, k: K): Hold[K][] => seen.get(id)!.map((h) => h[k]);

describe("the phone in the hand (G-2032)", () => {
  it("has a figure of each clip", () => {
    for (const [id, , does] of WHO) expect(activityFrame(stage.views.rigOf(id)!, "phone", 0)!.head.asArray()).toEqual(sampleBody(CLIPS[does], figureSeed(stage.views.rigOf(id)!) * CLIPS[does].cycle, true).head.asArray());
  });

  it.each(TYPISTS)("%i, %s, who types: goes into neither the hand that holds it nor the head", (id, cast) => {
    // The child's small hand takes the same phone: its palm goes into the edge a little. Before: 6 mm (through half of the phone) for everyone.
    expect(Math.max(...of(id, "deep"))).toBeLessThan(cast === "hina" ? 2.1 : 1);
    expect(Math.max(...of(id, "head"))).toBeLessThan(0);
    expect(Math.max(...of(id, "knuckle"))).toBeLessThan(-6);
    // The other hand comes by in the clip: it may cross the phone now and then.
    expect(of(id, "left").filter((d) => d > 0).length).toBeLessThanOrEqual(9);
  });

  it.each(TYPISTS)("%i, %s, who types: it lies on the fingers, the thumb over its screen", (id) => {
    expect(Math.max(...of(id, "off").flatMap((o) => o.slice(0, 4)))).toBeLessThan(2.5);
    expect(Math.min(...of(id, "over"))).toBeGreaterThan(1.5);
    expect(Math.max(...of(id, "over"))).toBeLessThan(19);
    expect(Math.max(...of(id, "aside"))).toBeLessThan(4);
    expect(of(id, "eyes").reduce((a, b) => a + b) / seen.get(id)!.length).toBeGreaterThan(0.6);
  });

  it.each(CALLERS)("%i, %s, who %s: the phone and the fingers are as before", (id, _, __, spot) => {
    const all = calls.get(id)!;
    expect(all.length).toBeGreaterThan(40);
    for (const { at, turn, fingers } of all) {
      expect(Vector3.Distance(at, new Vector3(...spot))).toBeLessThan(0.2);
      turn.forEach((way, i) => expect(Vector3.Distance(way, new Vector3(...CALL_TURN[i]!))).toBeLessThan(0.01));
      expect(fingers).toBeLessThan(0.02);
    }
  });

  it("keeps the thumb's movement as far as the screen while typing", () => {
    expect(Math.min(...of(1, "root"))).toBeLessThan(0.1);
    expect(Math.max(...of(1, "root"))).toBeCloseTo(0.5, 2);
  });
});
