import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "@seki/core";
import { interiorAt } from "../src/content/interior-areas";
import { ROOM_DETAILS } from "../src/content/room-detail-scenery";
import { groundY, surfaceY } from "../src/content/lublin/terrain";
import { edgeDistance, type Prism } from "../src/world/prism";
import { type Part, partsOf, touching } from "./scene-model-parts";
import { type ModelMesh, keyOf, modelMeshes, placer, solidPrismsNear } from "./scene-models";
import { PART_DEBT } from "./scene-models-parts-debt";

/*
 * G-1517 (the verifier's round 3, the user's decision of 19.12): every part of a scene's model out of doors stands on
 * something. Its foot (its vertices within `FOOT` of its lowest in the file) at most `HANG` over what is under it where
 * the renderer places it (the paving drawn there, draped and laid as `placer` does, or a solid's top), or the part
 * touches a solid (a wall, a counter, a ceiling: within `REACH` of its prism's faces, not lost inside it), or it touches
 * a part of the same model that stands (within `REACH`, or through it): resting on it, not lower than it, or hanging
 * under it where that part is held off the paving (`standing`). Plac Zamkowy's price sign by every blanket hung
 * 3.5-9.9 cm over the paving, its foot 3.6 cm over the cloth's plane and 9.5 cm past its edge, and `scene-models-paving`
 * saw no part whose foot is not the model's.
 */

/** How high a part's foot may stand over what is under it (m): as a laid model's foot's (`scene-models-paving`). */
const HANG = 0.03;
/** How far one part may stand off another, or off a solid, and still rest on it (m), and the file's rounding over it. */
const REACH = 0.01 + 0.0005;
/** How much lower than a part another may start and still rest on it (m): the file's rounding. */
const LEVEL = 0.001;
/** A part's foot: its vertices this little over its lowest in the file (m). */
const FOOT = 0.005;
/** How far apart a face of a part's foot is read between its vertices (m). */
const STEP = 0.02;
/** How far under the ground a model stands in a room dug under it (m), as in `scene-models-paving`. */
const UNDERGROUND = 0.3;

/**
 * The parts whose foot may hang higher than `HANG`, by model and part (its box's middle in the model's frame, cm), how
 * high (m), each with its reason.
 */
const HANG_OFF: ReadonlyMap<string, number> = new Map([
  // Plac Zamkowy's blanket's cloth bridges a paving's edge on the sloping square (G-1507), its underside 8.6 cm over the
  // ground past it at most (stall 756.6,291.0), and 2 mm over that: a cloth lies over a kerb, it does not fold into it
  // (`plac-zamkowy-blanket`, its `HANG`).
  ["rd-pz-blanket@0,1,0", 0.0876],
]);

type Box = Part["box"];
const onWallZ0 = (b: Box) => b[2] <= REACH;
/**
 * The models hung on a wall the simulation has no solid for (`HUNG` of `scene-models-paving`): the wall in the model's
 * frame, as its Blender script puts it. A part within `REACH` of it hangs on it.
 */
const MOUNTS: ReadonlyMap<string, (b: Box) => boolean> = new Map([
  // The annex's wall at z 0: the transformer's brackets and the cables' clips.
  ["rd-bk-neon-box", onWallZ0],
  // The metro pavilion's wall at z 0: the lamp's back and its conduit.
  ["rd-pz-metro-lamp", onWallZ0],
  // The gallery's front at z 0: the awning's frame, the menu board, the lantern's hook.
  ["rd-t1-hatch", onWallZ0],
]);

/** Tessen's office in W-3's tower, and W-3's ground floor rooms over the yard: on floors of their own, as in `scene-models-paving`. */
const OFF_PAVING: ReadonlySet<string> = new Set(["tessen-office", "tessen-office-dressing"]);

const cm = (m: number) => Math.round(m * 100);
const nameOf = (key: string, { box: b }: Part) => `${key}@${cm((b[0] + b[3]) / 2)},${cm((b[1] + b[4]) / 2)},${cm((b[2] + b[5]) / 2)}`;

interface Model {
  readonly mesh: ModelMesh;
  readonly parts: readonly Part[];
  readonly names: readonly string[];
  readonly touch: readonly number[][];
}

const modelOf = (key: string, mesh: ModelMesh): Model => {
  const parts = partsOf(mesh);
  const names = parts.map((p) => nameOf(key, p));
  const seen = new Map<string, number>();
  return {
    mesh,
    parts,
    // Two parts of one middle (a box and its lid) apart by their order.
    names: names.map((n) => (seen.set(n, (seen.get(n) ?? 0) + 1).get(n)! > 1 ? `${n}#${seen.get(n)}` : n)),
    touch: touching(mesh, parts, REACH),
  };
};

/** The signed distance of a point off a prism (m): negative inside. */
const offPrism = (q: Prism, x: number, y: number, z: number): number => Math.max(edgeDistance(q, x, z), q.bottom - y, y - q.top);

/** The parts `start` reaches through the parts they touch, a step from one to another where `step` lets it. */
const spread = (start: boolean[], touch: readonly number[][], step: (from: number, to: number) => boolean): boolean[] => {
  const out = [...start];
  for (let queue = out.flatMap((s, k) => (s ? [k] : [])); queue.length > 0; ) {
    const from = queue.pop()!;
    const next = touch[from]!.filter((k) => !out[k] && step(from, k));
    next.forEach((k) => (out[k] = true));
    queue.push(...next);
  }
  return out;
};

type V3 = readonly [number, number, number];

/**
 * The points of a part's foot as the renderer draws them: its vertices (within `FOOT` of the part's lowest in the file),
 * each edge between two of them (a slab's lower edge) and each triangle of three (a face of the foot) read `STEP` apart
 * between them where they are placed. A face is flat between its vertices, the paving under it is not.
 */
const footPoints = (part: Part, { positions: p, indices }: ModelMesh, placed: Float64Array, visit: (x: number, y: number, z: number) => void) => {
  const foot = (v: number) => p[3 * v + 1]! <= part.box[1] + FOOT;
  const at = (v: number): V3 => [placed[3 * v]!, placed[3 * v + 1]!, placed[3 * v + 2]!];
  const steps = (a: V3, b: V3) => Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / STEP));
  // From `a` along `b - a` by `u` and `c - a` by `w`.
  const go = (a: V3, b: V3, c: V3, u: number, w: number) => visit(a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * w);
  for (const v of part.vertices) if (foot(v)) visit(...at(v));
  // An edge two triangles share is read once, from its lower vertex.
  const read = new Set<number>();
  for (const t of part.triangles) {
    const ids = [indices[t]!, indices[t + 1]!, indices[t + 2]!].filter(foot);
    if (ids.length < 2) continue;
    for (let e = 0; e < ids.length; e++) {
      const [u, w] = [Math.min(ids[e]!, ids[(e + 1) % ids.length]!), Math.max(ids[e]!, ids[(e + 1) % ids.length]!)];
      if (read.has(u * 1e7 + w) || (read.add(u * 1e7 + w), false)) continue;
      const [a, b] = [at(u), at(w)];
      for (let k = 1, n = steps(a, b); k < n; k++) go(a, b, a, k / n, 0);
    }
    const on = ids.map(at);
    if (on.length < 3) continue;
    // Its inside on a grid along its two edges from the shortest's end, `STEP` apart along each: a sliver (a long tray's
    // side) read along its length only.
    const e = [0, 1, 2].reduce((m, k) => (steps(on[k]!, on[(k + 1) % 3]!) < steps(on[m]!, on[(m + 1) % 3]!) ? k : m));
    const [a, b, c] = [on[e]!, on[(e + 1) % 3]!, on[(e + 2) % 3]!];
    const [nb, nc] = [steps(a, b), steps(a, c)];
    for (let i = 1; i < nb; i++) for (let j = 1; j < nc && i / nb + j / nc < 1; j++) go(a, b, c, i / nb, j / nc);
  }
};

/** For each part of the model placed as `i`: how high its foot hangs over what is under it, and whether it stands. */
const standing = (i: StreetPropItem, { mesh, parts, names, touch }: Model) => {
  const mount = MOUNTS.get(keyOf(i));
  const place = placer(i);
  const p = mesh.positions;
  const reach = Math.max(...parts.map((q) => Math.hypot(Math.max(-q.box[0], q.box[3]), Math.max(-q.box[2], q.box[5])))) + 0.5;
  const prisms = solidPrismsNear(i.x, i.z).filter((q) => edgeDistance(q, i.x, i.z) < reach);
  const placed = new Float64Array(p.length);
  for (let v = 0; v < p.length / 3; v++) {
    const { x, y, z } = place(p[3 * v]!, p[3 * v + 1]!, p[3 * v + 2]!);
    placed.set([x, y, z], 3 * v);
  }
  const hangs = parts.map((part) => {
    const off = prisms.map(() => [Infinity, -Infinity] as [number, number]);
    const [lo, hi] = [[Infinity, Infinity], [-Infinity, -Infinity]];
    for (const v of part.vertices) {
      const [x, y, z] = [placed[3 * v]!, placed[3 * v + 1]!, placed[3 * v + 2]!];
      prisms.forEach((q, k) => {
        const d = offPrism(q, x, y, z);
        off[k] = [Math.min(off[k]![0], d), Math.max(off[k]![1], d)];
      });
      [lo[0], lo[1], hi[0], hi[1]] = [Math.min(lo[0]!, x), Math.min(lo[1]!, z), Math.max(hi[0]!, x), Math.max(hi[1]!, z)];
    }
    // The solids a point of the foot may stand on: within `REACH` of the part's placed box (a prism's edge distance
    // grows no faster than the distance off it).
    const radius = Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!) / 2;
    const under = prisms.filter((q) => edgeDistance(q, (lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2) <= REACH + radius);
    let hang = -Infinity;
    footPoints(part, mesh, placed, (x, y, z) => {
      let top = surfaceY(x, z);
      for (const q of under) if (q.top > top && q.top <= y + REACH && edgeDistance(q, x, z) <= REACH) top = q.top;
      hang = Math.max(hang, y - top);
    });
    // Touching a solid: within `REACH` of its faces, not lost inside it.
    return { hang, onSolid: off.some(([a, b]) => a <= REACH && b >= -REACH), gap: Math.min(...off.map(([a]) => a)) };
  });
  // Held by a solid or a mount: whatever touches it hangs on it.
  const held = spread(
    hangs.map(({ onSolid }, k) => onSolid || mount?.(parts[k]!.box) === true),
    touch,
    () => true,
  );
  // Off the paving: what touches a part that stands and is not lower rests on it, and what hangs under a part off the
  // paving (a table's cloth under its top, a bulb under its arm) hangs on it. Nothing hangs under a part on the paving: a
  // cloth bridging a kerb is not held up by the goods lying on it.
  const onPaving = hangs.map(({ hang }, k) => hang <= (HANG_OFF.get(names[k]!) ?? HANG));
  const stands = spread(
    onPaving.map((on, k) => on || held[k]!),
    touch,
    (from, to) => held[from]! || !onPaving[from]! || parts[to]!.box[1] >= parts[from]!.box[1] - LEVEL,
  );
  return hangs.map(({ hang, gap }, k) => ({ name: names[k]!, hang, gap, stands: stands[k]! }));
};

/** The scenes' models out of doors on the paving: off rooms and floors of their own, as in `scene-models-paving`. */
const outdoors = () =>
  ROOM_DETAILS.filter((r) => !OFF_PAVING.has(r.name)).flatMap((r) =>
    r.items
      .filter((i) => i.prop === "room-detail" && i.y >= groundY(i.x, i.z) - UNDERGROUND && interiorAt({ x: i.x, y: i.y + 0.05, z: i.z }) === null)
      .map((i) => ({ scene: r.name, i })),
  );

describe("every part of the scenes' models out of doors standing on something (G-1517)", () => {
  // The placements in two halves, each a test, read once for the lists' own test after them (all in one took up to 73% of
  // the limit in CI).
  type Worst = Map<string, { hang: number; gap: number; at: string }>;
  const HALVES = [0, 1] as const;
  const read = new Map<number, { worst: Worst; feet: Map<string, number>; placed: number; models: Map<string, ReturnType<typeof modelOf>> }>();
  const half = (from: number) => {
    const known = read.get(from);
    if (known) return known;
    const placed = outdoors().filter((_, k) => k % 2 === from);
    const meshes = modelMeshes(new Set(placed.map(({ i }) => keyOf(i))));
    const models = new Map([...meshes].map(([key, mesh]) => [key, modelOf(key, mesh)]));
    const [worst, feet]: [Worst, Map<string, number>] = [new Map(), new Map()];
    for (const { scene, i } of placed) {
      for (const { name, hang, gap, stands } of standing(i, models.get(keyOf(i))!)) {
        feet.set(name, Math.max(feet.get(name) ?? -Infinity, hang));
        const id = `${scene}/${name}`;
        if (stands || hang <= (worst.get(id)?.hang ?? -Infinity)) continue;
        worst.set(id, { hang, gap, at: `${i.x.toFixed(1)},${i.z.toFixed(1)}` });
      }
    }
    return read.set(from, { worst, feet, placed: placed.length, models }).get(from)!;
  };

  it.each(HALVES)("stands every part on the paving, on a solid or on a part of its model that stands, but the listed ones (every other model from %i)", (from) => {
    const hung = [...half(from).worst]
      .filter(([id, { hang }]) => hang > (PART_DEBT.get(id) ?? -Infinity))
      .map(([id, { hang, gap, at }]) => `${id} at ${at}: its foot ${(hang * 100).toFixed(1)} cm over what is under it, ${(gap * 100).toFixed(0)} cm off a solid`);
    expect(hung).toEqual([]);
  });

  it("lists no part that stands now or no longer hangs past `HANG` anywhere", () => {
    const all = HALVES.map(half);
    const hangs = (name: string) => Math.max(...all.map(({ feet }) => feet.get(name) ?? -Infinity));
    const stale = [...[...PART_DEBT.keys()].filter((id) => !all.some(({ worst }) => worst.has(id))), ...[...HANG_OFF.keys()].filter((n) => !(hangs(n) > HANG))];
    expect(stale).toEqual([]);
    expect(all.reduce((n, { placed }) => n + placed, 0)).toBeGreaterThan(350);
    const models = new Map(all.flatMap((h) => [...h.models]));
    expect([...models.values()].reduce((n, m) => n + m.parts.length, 0)).toBeGreaterThan(2500);
  });
});
