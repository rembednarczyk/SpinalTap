import { type AbstractMesh, type AssetContainer, VertexBuffer } from "../babylon";
import { type Steps, drain } from "./drones/plan-steps";
import { readSourceMaterial } from "./source-material";

/**
 * The form a head is lit by in the sheet shading (ADR-0142 C2): an egg, not the mesh. The light lies on a drawn face as one calm patch from
 * its edge, and a nose, an eye's hollow or a lock of hair has none of its own; so the face and the hair take the egg's normals as the file is read.
 * Pattern: the normals carried over from a simple proxy, as the drawn heads of games have them.
 */
const HEAD = {
  /** No head is taller than this (m): a face's mesh that goes on is its neck's as well. */
  tall: 0.25,
  /** Half its width and its depth from the front (m). */
  wide: 0.1,
  deep: 0.12,
  /** A mesh of the face's material higher than this is a whole body. */
  body: 0.6,
  /** Under the chin the neck's own normals come back within so much of the head's half height. */
  chin: [1.12, 0.95],
  /** How much of the hair's normals is the egg's, and how much bigger the hair's own egg is. */
  hair: { share: 1, over: 1.15 },
  /** The neck of a head in the body's own skin, by the lowest point of that head (from, to) and off the middle (m), how much of its normals is its own, and how far behind its middle they are all its own again (m). */
  neck: { from: -0.1, to: 0.11, wide: 0.13, own: 0.3, back: 0.02 },
  /** How long the normals of a loose sheet on a pair of glasses are. */
  sheet: 0.01,
} as const;
/** Corners a step of the work may take (`Steps`), a fraction of a millisecond. */
const PER_STEP = 512;

type Floats = NonNullable<ReturnType<AbstractMesh["getVerticesData"]>>;
type V3 = readonly [number, number, number];

/** A head's egg: its middle and its half axes, in the file's rest pose. */
export interface HeadForm {
  readonly at: V3;
  readonly half: V3;
}

/** A mesh's corners that its faces use, with their place. */
const each = (at: ArrayLike<number>, faces: ArrayLike<number>, use: (x: number, y: number, z: number, i: number) => void): void => {
  for (const i of new Set(Array.from(faces))) use(at[3 * i]!, at[3 * i + 1]!, at[3 * i + 2]!, i);
};

/** The egg of a head whose face is `faces`, looking along z the way `ahead` (+1, -1) says. */
export const headForm = (faces: readonly { readonly at: ArrayLike<number>; readonly faces: ArrayLike<number> }[], ahead: number): HeadForm => {
  let [x0, x1, y0, y1, front] = [Infinity, -Infinity, Infinity, -Infinity, -Infinity];
  for (const f of faces) each(f.at, f.faces, (x, y, z) => ([x0, x1, y0, y1, front] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y), Math.max(front, ahead * z)]));
  const tall = Math.min(HEAD.tall, y1 - y0) / 2;
  return { at: [(x0 + x1) / 2, y1 - tall, ahead * (front - HEAD.deep)], half: [Math.min(HEAD.wide, (x1 - x0) / 2), tall, HEAD.deep] };
};

const unit = (x: number, y: number, z: number): V3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** The egg's normals at a mesh's corners in place of `own`, as much of them as the part takes: hair down to its ends, round the head's axis under its middle; a face to its chin. */
function* eggSteps(at: ArrayLike<number>, own: ArrayLike<number>, form: HeadForm, part: "face" | "hair"): Steps<Float32Array> {
  const out = Float32Array.from(own);
  const over = part === "hair" ? HEAD.hair.over : 1;
  for (let o = 0; o + 2 < at.length; o += 3) {
    if (o % (3 * PER_STEP) === 0) yield;
    const [x, y, z] = [0, 1, 2].map((k) => (at[o + k]! - form.at[k]!) / (form.half[k]! * over)) as [number, number, number];
    const t = Math.min(1, Math.max(0, (y + HEAD.chin[0]) / (HEAD.chin[0] - HEAD.chin[1])));
    const share = part === "hair" ? HEAD.hair.share : t;
    const egg = unit(x / form.half[0], (part === "hair" ? Math.max(0, y) : y) / form.half[1], z / form.half[2]);
    const n = unit(...([0, 1, 2].map((k) => own[o + k]! + (egg[k]! - own[o + k]!) * share) as [number, number, number]));
    for (const k of [0, 1, 2] as const) out[o + k] = n[k];
  }
  return out;
}

/** The same at once. */
export const headNormals = (...of: Parameters<typeof eggSteps>): Float32Array => drain(eggSteps(...of));

/**
 * Normals hardly any length long at the corners of a mesh's loose sheets, pieces with more open sides than triangles: a surface is lit by the way they point, its outline stands off
 * by their length (`outline.ts`). The gleam in a pair of glasses is such a sheet, and its two strips were bars with black sides.
 */
function* flatSteps(at: ArrayLike<number>, faces: ArrayLike<number>, own: ArrayLike<number>, egg: ArrayLike<number>): Steps<Float32Array> {
  const out = Float32Array.from(own), names = new Map<string, number>(), root: number[] = [];
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i]!)));
  // A file comes in the middle of a game too: each point is named once, and a side by a number, not by a text.
  const named = new Map<number, number>();
  const nameOf = (i: number): number => {
    const name = `${Math.round(at[3 * i]! * 1e5)},${Math.round(at[3 * i + 1]! * 1e5)},${Math.round(at[3 * i + 2]! * 1e5)}`;
    const known = names.get(name) ?? root.push(names.size) - 1;
    names.set(name, known);
    named.set(i, known);
    return known;
  };
  const corner: number[] = [];
  for (let k = 0; k < faces.length; k++) {
    if (k % PER_STEP === 0) yield;
    corner.push(named.get(faces[k]!) ?? nameOf(faces[k]!));
  }
  const sides = new Map<number, { n: number; of: number }>(), many = root.length;
  for (let t = 0; t + 2 < corner.length; t += 3) for (let a = 0; a < 3; a++) {
    if (a === 0 && t % (3 * PER_STEP) === 0) yield;
    const p = corner[t + a]!, q = corner[t + ((a + 1) % 3)]!, name = p < q ? p * many + q : q * many + p;
    root[find(p)] = find(q);
    const side = sides.get(name);
    if (side) side.n++;
    else sides.set(name, { n: 1, of: p });
  }
  yield;
  const open = new Map<number, number>();
  for (const s of sides.values()) if (s.n === 1) open.set(find(s.of), (open.get(find(s.of)) ?? 0) + 1);
  for (let t = 0; t + 2 < corner.length; t += 3) open.set(find(corner[t]!), (open.get(find(corner[t]!)) ?? 0) - 1);
  const loose = new Set<number>();
  corner.forEach((c, i) => (open.get(find(c)) ?? 0) >= 0 && loose.add(faces[i]!));
  for (const i of loose) for (const k of [0, 1, 2]) out[3 * i + k] = egg[3 * i + k]! * HEAD.sheet;
  return out;
}

/** The same at once. */
export const flattenSheets = (...of: Parameters<typeof flatSteps>): Float32Array => drain(flatSteps(...of));

/**
 * The normals of a neck turned to the front (`ahead` along z), `low`: the lowest point of its head. Between the plates of an implant the signs' light lay on it in strips;
 * turned so, it has none from the front and one patch from the side. The nape, behind the middle of what `faces` use there, keeps its own: turned away from who looks at it, it was all shade.
 */
export const neckNormals = (at: ArrayLike<number>, faces: ArrayLike<number>, own: ArrayLike<number>, low: number, ahead: number): Float32Array => {
  const out = Float32Array.from(own), { from, to, wide, own: share, back } = HEAD.neck;
  const neck: number[] = [];
  each(at, faces, (x, y, _, i) => void (y >= low + from && y <= low + to && Math.abs(x) <= wide && neck.push(i)));
  const depth = neck.map((i) => ahead * at[3 * i + 2]!), middle = (Math.min(...depth) + Math.max(...depth)) / 2;
  neck.forEach((i, k) => {
    const turned = Math.min(1, Math.max(0, (depth[k]! - middle) / back + 1)), [x, y, z] = [own[3 * i]!, own[3 * i + 1]!, own[3 * i + 2]!];
    const front = unit(x * share, y * share, ahead), mix = (a: number, b: number): number => a + (b - a) * turned;
    out.set(unit(mix(x, front[0]), mix(y, front[1]), mix(z, front[2])), 3 * i);
  });
  return out;
};

/**
 * The normals the file itself has on what took others here, by the geometry its figures share: what is wrong in a file is read off these (`character-inspect.ts`, ADR-0132).
 * They are a look into the file's own bytes, which its other meshes hold anyway.
 */
const fromFile = new WeakMap<object, Floats>();
export const fileNormalsOf = (mesh: AbstractMesh): Floats | null => (mesh.geometry && fromFile.get(mesh.geometry)) ?? mesh.getVerticesData(VertexBuffer.NormalKind);

/** Gives the heads of a character's file the egg's normals; a file without a VRoid head keeps its own. In steps, as `fringeSteps`. */
export function* roundSteps(container: AssetContainer): Steps<void> {
  const face: AbstractMesh[] = [], hair: AbstractMesh[] = [], mouth: AbstractMesh[] = [], glass: AbstractMesh[] = [], body: AbstractMesh[] = [], head: AbstractMesh[] = [];
  type Data = { readonly at: ArrayLike<number>; readonly faces: ArrayLike<number> };
  const known = new Map<AbstractMesh, Data>();
  const data = (m: AbstractMesh): Data => {
    const d = known.get(m) ?? { at: m.getVerticesData(VertexBuffer.PositionKind) ?? [], faces: m.getIndices() ?? [] };
    known.set(m, d);
    return d;
  };
  const span = (m: AbstractMesh): number => {
    let [low, top] = [Infinity, -Infinity];
    const { at, faces } = data(m);
    each(at, faces, (_, y) => ([low, top] = [Math.min(low, y), Math.max(top, y)]));
    return top - low;
  };
  for (const m of container.meshes) {
    yield;
    if (!m.material || m.getTotalVertices() === 0) continue;
    const { part, tone } = readSourceMaterial(m.material);
    if (part === "hair") hair.push(m);
    // The mouth turns as the face does, or each of its corners was a crease in ink.
    else if (tone === "mouth") mouth.push(m);
    else if (tone === "glass") glass.push(m);
    else if (part === "skin" && /_face_/i.test(m.material.name) && span(m) < HEAD.body) face.push(m);
    else if (part === "skin") (/\bface(\b|_)/i.test(m.name) ? head : body).push(m);
  }
  const mean = (list: readonly AbstractMesh[]): number => {
    let [sum, n] = [0, 0];
    for (const m of list) each(data(m).at, data(m).faces, (_x, _y, z) => ([sum, n] = [sum + z, n + 1]));
    return sum / Math.max(1, n);
  };
  // The primitives of one file's mesh share their buffer: each of these gets one of its own, and the shared one stays the others'.
  const give = function* (m: AbstractMesh, normals: (own: ArrayLike<number>) => Steps<Float32Array>): Steps<void> {
    yield;
    const own = m.getVerticesData(VertexBuffer.NormalKind);
    if (!own || !m.geometry) return;
    fromFile.set(m.geometry, own);
    m.geometry.setVerticesBuffer(new VertexBuffer(container.scene.getEngine(), yield* normals(own), VertexBuffer.NormalKind, false), null, false);
  };
  if (hair.length > 0 && head.length > 0) {
    let low = Infinity;
    for (const m of head) each(data(m).at, data(m).faces, (_, y) => (low = Math.min(low, y)));
    const ahead = mean(head) > mean(hair) ? 1 : -1;
    // eslint-disable-next-line require-yield
    for (const m of body) yield* give(m, function* (own) { return neckNormals(data(m).at, data(m).faces, own, low, ahead); });
  }
  if (face.length === 0 || hair.length === 0) return;
  const form = headForm(face.map(data), mean(face) > mean(hair) ? 1 : -1);
  // VRoid cuts a hairstyle into dozens of parts over the same corners: the egg's normals there are worked out once.
  for (const [list, part] of [[face, "face"], [mouth, "face"], [hair, "hair"]] as const) {
    const done = new Map<unknown, Float32Array>();
    for (const m of list) yield* give(m, function* (own) {
      const corners = m.getVertexBuffer(VertexBuffer.PositionKind)?.getData() ?? m;
      const normals = done.get(corners) ?? (yield* eggSteps(data(m).at, own, form, part));
      done.set(corners, normals);
      return normals;
    });
  }
  for (const m of glass) yield* give(m, function* (own) { return yield* flatSteps(data(m).at, data(m).faces, own, yield* eggSteps(data(m).at, own, form, "face")); });
}

/** The same at once. */
export const roundHeads = (container: AssetContainer): void => drain(roundSteps(container));
