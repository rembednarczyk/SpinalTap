import { type AbstractMesh, type AssetContainer, RawTexture, Texture, VertexBuffer } from "../babylon";
import { type Steps, drain } from "./drones/plan-steps";
import { readSourceMaterial } from "./source-material";

/**
 * The shade an animator draws on every head (ADR-0142 decision 6): under the fringe on the face and under the jaw on the neck. The files bring no such
 * map, and the shadow map's texel is wider than the gap, so it is laid once as the file is read: what stands in the way of a light from the front
 * and above in the rest pose, written into the red channel the sheet shading reads (128 neutral). Pattern: a baked shadow map, one per material.
 */
const FRINGE = {
  /** How steep the light comes down on the face under the hair and on the neck under the jaw (up for each metre forward). */
  slope: { face: 0.9, neck: 0.75 },
  /** What is no further from its caster than this is the caster's own root (m). */
  skip: 0.002,
  /** Metres to a cell of the light's view. */
  cell: 0.001,
  size: { face: 512, neck: 1024 },
  /** How far under the face the neck still takes it (m). */
  neck: 0.14,
  /** The map's value in the shade. */
  shade: 20,
  /** Where the lips meet the map holds a drawn line (0, which the shader draws): how far from the skin's edge round the mouth (m). */
  lips: 0.0011,
} as const;
/** Triangles a step of the work may take (`Steps`), a fraction of a millisecond each: of what casts and is small in the light's view, of what takes the shade and covers the map. */
const PER_STEP = { casts: 128, takes: 16 } as const;

/** A mesh's surface: its corners, its faces and, for what receives, its places in the texture. */
export interface Surface {
  readonly at: ArrayLike<number>;
  readonly uv?: ArrayLike<number> | null;
  readonly faces: ArrayLike<number>;
}

/** Every cell of a grid whose middle lies in a triangle, with the three corners' shares of it. */
const fill = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number], wide: number, high: number, each: (o: number, p: number, q: number, r: number) => void): void => {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(area) < 1e-9) return;
  const range = (i: 0 | 1, n: number): [number, number] => [Math.max(0, Math.floor(Math.min(a[i], b[i], c[i]) - 0.5)), Math.min(n - 1, Math.ceil(Math.max(a[i], b[i], c[i]) - 0.5))];
  const [x0, x1] = range(0, wide);
  const [y0, y1] = range(1, high);
  const ax = a[0], ay = a[1], bx = b[0] - ax, by = b[1] - ay, cx = c[0] - ax, cy = c[1] - ay;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const u = x + 0.5 - ax, v = y + 0.5 - ay;
    const q = (u * cy - cx * v) / area;
    const r = (bx * v - u * by) / area;
    if (q >= -0.01 && r >= -0.01 && q + r <= 1.01) each(y * wide + x, 1 - q - r, q, r);
  }
};

/** The shade `casters` throw on `onto` in a light from the front (`ahead`: +1 or -1 along z) and `slope` above, in its texture, `size` to a side; `from`: nothing lower than this takes any. */
export function* shadeSteps(onto: Surface, casters: readonly Surface[], ahead: number, slope: number, size: number, from = -Infinity): Steps<Uint8Array> {
  const out = new Uint8Array(size * size).fill(128);
  const { at, uv, faces } = onto;
  if (!uv) return out;
  const long = Math.hypot(1, slope);
  // The light's view: x across, `up` over it, `near` towards the light.
  const up = (y: number, z: number): number => (y - slope * ahead * z) / long;
  const near = (y: number, z: number): number => (slope * y + ahead * z) / long;
  let [x0, x1, u0, u1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const i of Array.from(faces)) {
    const [x, y, z] = [at[3 * i]!, at[3 * i + 1]!, at[3 * i + 2]!];
    if (y < from) continue;
    [x0, x1, u0, u1] = [Math.min(x0, x), Math.max(x1, x), Math.min(u0, up(y, z)), Math.max(u1, up(y, z))];
  }
  if (!(x1 > x0)) return out;
  const [wide, high] = [Math.ceil((x1 - x0) / FRINGE.cell) + 1, Math.ceil((u1 - u0) / FRINGE.cell) + 1];
  const depth = new Float32Array(wide * high).fill(-Infinity);
  for (const c of casters) for (let t = 0; t + 2 < c.faces.length; t += 3) {
    if (t % (3 * PER_STEP.casts) === 0) yield;
    const p = [0, 1, 2].map((k) => {
      const i = 3 * c.faces[t + k]!;
      return [c.at[i]!, c.at[i + 1]!, c.at[i + 2]!] as const;
    });
    const s = p.map(([x, y, z]) => [(x - x0) / FRINGE.cell, (up(y, z) - u0) / FRINGE.cell] as const);
    const d = p.map(([, y, z]) => near(y, z));
    fill(s[0]!, s[1]!, s[2]!, wide, high, (o, a, b, e) => (depth[o] = Math.max(depth[o]!, a * d[0]! + b * d[1]! + e * d[2]!)));
  }
  const hidden = (x: number, u: number, d: number): number => {
    const i = Math.round((x - x0) / FRINGE.cell - 0.5), j = Math.round((u - u0) / FRINGE.cell - 0.5);
    let n = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (i + a >= 0 && i + a < wide && j + b >= 0 && j + b < high && depth[(j + b) * wide + i + a]! > d + FRINGE.skip) n++;
    }
    return n / 9;
  };
  for (let t = 0; t + 2 < faces.length; t += 3) {
    if (t % (3 * PER_STEP.takes) === 0) yield;
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!];
    if (Math.max(...i.map((v) => at[3 * v + 1]!)) < from) continue;
    const s = i.map((v) => [uv[2 * v]! * size, uv[2 * v + 1]! * size] as const);
    const k0 = 3 * i[0]!, k1 = 3 * i[1]!, k2 = 3 * i[2]!;
    // No list made for a texel: there are a quarter of a million, and a file may come in the middle of a game.
    fill(s[0]!, s[1]!, s[2]!, size, size, (o, a, b, e) => {
      const y = a * at[k0 + 1]! + b * at[k1 + 1]! + e * at[k2 + 1]!;
      if (y < from) return;
      const x = a * at[k0]! + b * at[k1]! + e * at[k2]!, z = a * at[k0 + 2]! + b * at[k1 + 2]! + e * at[k2 + 2]!;
      out[o] = Math.round(128 - (128 - FRINGE.shade) * hidden(x, up(y, z), near(y, z)));
    });
  }
  return out;
}

/** The same at once. */
export const bakeShade = (...of: Parameters<typeof shadeSteps>): Uint8Array => drain(shadeSteps(...of));

/** How far `p` is from the segment from `a` to `b`; no list made, as it is asked some hundred thousand times a file. */
const apart = (p: readonly number[], a: readonly number[], b: readonly number[]): number => {
  const ax = a[0]!, ay = a[1]!, az = a[2]!, x = b[0]! - ax, y = b[1]! - ay, z = b[2]! - az, u = p[0]! - ax, v = p[1]! - ay, w = p[2]! - az;
  const t = Math.max(0, Math.min(1, (x * u + y * v + z * w) / (x * x + y * y + z * z || 1)));
  return Math.hypot(u - x * t, v - y * t, w - z * t);
};

/** Draws the line the lips close in into a face's map `out`: along the skin's edge where the mesh of the mouth begins. */
export function* lipSteps(face: Surface, mouth: Surface, size: number, out: Uint8Array): Steps<void> {
  const { uv, faces } = face;
  if (!uv) return;
  const corner = (s: Surface, i: number): readonly [number, number, number] => [s.at[3 * i]!, s.at[3 * i + 1]!, s.at[3 * i + 2]!];
  const named = (p: readonly number[]): string => p.map((v) => Math.round(v * 1e4)).join();
  const inner = new Set(Array.from(mouth.faces, (i) => named(corner(mouth, i))));
  const rim: (readonly [readonly number[], readonly number[]])[] = [];
  const sides = [[0, 1], [1, 2], [2, 0]] as const;
  for (let t = 0; t + 2 < faces.length; t += 3) {
    if (t % (3 * PER_STEP.casts) === 0) yield;
    for (const [a, b] of sides) {
      const [p, q] = [corner(face, faces[t + a]!), corner(face, faces[t + b]!)];
      if (inner.has(named(p)) && inner.has(named(q))) rim.push([p, q]);
    }
  }
  if (rim.length === 0) return;
  const far = (p: readonly number[]): number => {
    let least = Infinity;
    for (const r of rim) least = Math.min(least, apart(p, r[0], r[1]));
    return least;
  };
  for (let t = 0; t + 2 < faces.length; t += 3) {
    if (t % (3 * PER_STEP.takes) === 0) yield;
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!], c = i.map((v) => corner(face, v));
    // A triangle whose sides are this short reaches the line only from so near.
    const long = Math.max(...sides.map(([a, b]) => Math.hypot(...[0, 1, 2].map((k) => c[a]![k]! - c[b]![k]!))));
    if (far(c[0]!) > long + FRINGE.lips) continue;
    const s = i.map((v) => [uv[2 * v]! * size, uv[2 * v + 1]! * size] as const);
    fill(s[0]!, s[1]!, s[2]!, size, size, (o, a, b, e) => {
      if (far([0, 1, 2].map((k) => a * c[0]![k]! + b * c[1]![k]! + e * c[2]![k]!)) <= FRINGE.lips) out[o] = 0;
    });
  }
}

/** The same at once. */
export const drawLips = (...of: Parameters<typeof lipSteps>): void => drain(lipSteps(...of));

const surfaceOf = (m: AbstractMesh): Surface | null => {
  const at = m.getVerticesData(VertexBuffer.PositionKind);
  const faces = m.getIndices();
  return at && faces ? { at, faces, uv: m.getVerticesData(VertexBuffer.UVKind) } : null;
};

const middle = (s: Surface, k: number): number => {
  let sum = 0;
  for (let i = 0; i < s.faces.length; i++) sum += s.at[3 * s.faces[i]! + k]!;
  return sum / Math.max(1, s.faces.length);
};

/** The parts of a material and the surface its map is laid for. */
interface Sheet {
  readonly of: AbstractMesh[];
  readonly surface: Surface;
}

/**
 * The materials of `meshes`, each with the surface of its first part: VRoid cuts a body in four and a face in two, the game draws them as one in one
 * material (`ToonMaterials.forImported`), and the map that is seen is the first one's. The rest are the ears, the hands, the feet and the skull under the hair.
 */
const sheetsOf = (meshes: readonly AbstractMesh[]): Sheet[] => {
  const out = new Map<unknown, Sheet>();
  for (const m of meshes) {
    const known = out.get(m.material), surface = known ? null : surfaceOf(m);
    if (known) known.of.push(m);
    else if (surface) out.set(m.material, { of: [m], surface });
  }
  return [...out.values()];
};

/** The shades of a file's face and neck, by the mesh that takes them; none for a file without a VRoid head, nor where nothing is shaded. In steps: a file comes in the middle of a game too. */
export function* fringeSteps(container: AssetContainer): Steps<ReadonlyMap<AbstractMesh, Texture>> {
  const found = { face: [] as AbstractMesh[], body: [] as AbstractMesh[], hair: [] as Surface[], mouth: [] as Surface[] };
  for (const m of container.meshes) {
    if (!m.material || m.getTotalVertices() === 0) continue;
    const { part, tone } = readSourceMaterial(m.material);
    if (part === "skin") found[/_face_/i.test(m.material.name) ? "face" : "body"].push(m);
    const s = part === "hair" || tone === "mouth" ? surfaceOf(m) : null;
    if (s) found[part === "hair" ? "hair" : "mouth"].push(s);
  }
  const out = new Map<AbstractMesh, Texture>();
  const lay = ({ of }: Sheet, size: number, bytes: Uint8Array): void => {
    if (bytes.every((b) => b === 128)) return;
    const map = RawTexture.CreateLuminanceTexture(bytes, size, size, container.scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    for (const m of of) out.set(m, map);
  };
  const faces = found.face.map(surfaceOf).filter((f): f is Surface => !!f);
  if (faces.length === 0 || found.hair.length === 0) return out;
  // The face is in front of the hair.
  const mean = (list: readonly Surface[]): number => list.reduce((sum, s) => sum + middle(s, 2), 0) / list.length;
  const ahead = mean(faces) > mean(found.hair) ? 1 : -1;
  const { slope, size } = FRINGE;
  for (const f of sheetsOf(found.face)) {
    const map = yield* shadeSteps(f.surface, found.hair, ahead, slope.face, size.face);
    for (const mouth of found.mouth) yield* lipSteps(f.surface, mouth, size.face, map);
    lay(f, size.face, map);
  }
  let chin = Infinity;
  for (const s of faces) for (const i of Array.from(s.faces)) chin = Math.min(chin, s.at[3 * i + 1]!);
  for (const b of sheetsOf(found.body)) lay(b, size.neck, yield* shadeSteps(b.surface, faces, ahead, slope.neck, size.neck, chin - FRINGE.neck));
  return out;
}

/** The same at once. */
export const fringeShades = (container: AssetContainer): ReadonlyMap<AbstractMesh, Texture> => drain(fringeSteps(container));
