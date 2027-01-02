import re
p="packages/engine/src/renderer/fringe-shade.ts"; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('import { readSourceMaterial } from "./source-material";','import { type Steps, drain } from "./drones/plan-steps";\nimport { readSourceMaterial } from "./source-material";')
r('''  lips: 0.0011,
} as const;
''','''  lips: 0.0011,
} as const;
/** Triangles a step of the work may take (`Steps`), a fraction of a millisecond each: of what casts and is small in the light's view, of what takes the shade and covers the map. */
const PER_STEP = { casts: 128, takes: 16 } as const;
''')
r('''export const bakeShade = (onto: Surface, casters: readonly Surface[], ahead: number, slope: number, size: number, from = -Infinity): Uint8Array => {''','''function* shadeSteps(onto: Surface, casters: readonly Surface[], ahead: number, slope: number, size: number, from = -Infinity): Steps<Uint8Array> {''')
r('''  for (const c of casters) for (let t = 0; t + 2 < c.faces.length; t += 3) {
''','''  for (const c of casters) for (let t = 0; t + 2 < c.faces.length; t += 3) {
    if (t % (3 * PER_STEP.casts) === 0) yield;
''')
r('''  for (let t = 0; t + 2 < faces.length; t += 3) {
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!];
''','''  for (let t = 0; t + 2 < faces.length; t += 3) {
    if (t % (3 * PER_STEP.takes) === 0) yield;
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!];
''')
r('''  return out;
};

/** How far `p`''','''  return out;
}

/** The same at once. */
export const bakeShade = (...of: Parameters<typeof shadeSteps>): Uint8Array => drain(shadeSteps(...of));

/** How far `p`''')
r('''export const drawLips = (face: Surface, mouth: Surface, size: number, out: Uint8Array): void => {''','''function* lipSteps(face: Surface, mouth: Surface, size: number, out: Uint8Array): Steps<void> {''')
r('''  for (let t = 0; t + 2 < faces.length; t += 3) for (const [a, b] of sides) {
    const [p, q]''','''  yield;
  for (let t = 0; t + 2 < faces.length; t += 3) for (const [a, b] of sides) {
    const [p, q]''')
r('''  for (let t = 0; t + 2 < faces.length; t += 3) {
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!], c =''','''  for (let t = 0; t + 2 < faces.length; t += 3) {
    if (t % (3 * PER_STEP.takes) === 0) yield;
    const i = [faces[t]!, faces[t + 1]!, faces[t + 2]!], c =''')
r('''<= FRINGE.lips) out[o] = 0;
    });
  }
};
''','''<= FRINGE.lips) out[o] = 0;
    });
  }
}

/** The same at once. */
export const drawLips = (...of: Parameters<typeof lipSteps>): void => drain(lipSteps(...of));
''')
r('''/** The shades of a file's face and neck, by the mesh that takes them; none for a file without a VRoid head, nor where nothing is shaded. */
export const fringeShades = (container: AssetContainer): ReadonlyMap<AbstractMesh, Texture> => {''','''/** The shades of a file's face and neck, by the mesh that takes them; none for a file without a VRoid head, nor where nothing is shaded. In steps: a file comes in the middle of a game too. */
export function* fringeSteps(container: AssetContainer): Steps<ReadonlyMap<AbstractMesh, Texture>> {''')
r("const map = bakeShade(f.surface, found.hair, ahead, slope.face, size.face);","const map = yield* shadeSteps(f.surface, found.hair, ahead, slope.face, size.face);")
r("for (const mouth of found.mouth) drawLips(","for (const mouth of found.mouth) yield* lipSteps(")
r("lay(b, size.neck, bakeShade(b.surface","lay(b, size.neck, yield* shadeSteps(b.surface")
assert s.rstrip().endswith("return out;\n};"); s=s.rstrip()[:-2]+'''}

/** The same at once. */
export const fringeShades = (container: AssetContainer): ReadonlyMap<AbstractMesh, Texture> => drain(fringeSteps(container));
'''
open(p,"w").write(s)

p="packages/engine/src/renderer/head-form.ts"; s=open(p).read()
r('''export const headNormals = (at: ArrayLike<number>, own: ArrayLike<number>, form: HeadForm, part: "face" | "hair"): Float32Array => {''','''function* eggSteps(at: ArrayLike<number>, own: ArrayLike<number>, form: HeadForm, part: "face" | "hair"): Steps<Float32Array> {''')
r('''  for (let o = 0; o + 2 < at.length; o += 3) {
    const [x, y, z]''','''  for (let o = 0; o + 2 < at.length; o += 3) {
    if (o % (3 * PER_STEP) === 0) yield;
    const [x, y, z]''')
r('''  return out;
};

/**
 * Normals hardly''','''  return out;
}

/** The same at once. */
export const headNormals = (...of: Parameters<typeof eggSteps>): Float32Array => drain(eggSteps(...of));

/**
 * Normals hardly''')
r('''export const flattenSheets = (at: ArrayLike<number>, faces: ArrayLike<number>, own: ArrayLike<number>, egg: ArrayLike<number>): Float32Array => {''','''function* flatSteps(at: ArrayLike<number>, faces: ArrayLike<number>, own: ArrayLike<number>, egg: ArrayLike<number>): Steps<Float32Array> {''')
r('''  const corner = Array.from(faces, (i) => named.get(i) ?? nameOf(i));
''','''  const corner: number[] = [];
  for (let k = 0; k < faces.length; k++) {
    if (k % PER_STEP === 0) yield;
    corner.push(named.get(faces[k]!) ?? nameOf(faces[k]!));
  }
''')
r('''  for (let t = 0; t + 2 < corner.length; t += 3) for (let a = 0; a < 3; a++) {
''','''  for (let t = 0; t + 2 < corner.length; t += 3) for (let a = 0; a < 3; a++) {
    if (a === 0 && t % (3 * PER_STEP) === 0) yield;
''')
r('''  const open = new Map<number, number>();
''','''  yield;
  const open = new Map<number, number>();
''')
r('''egg[3 * i + k]! * HEAD.sheet;
  return out;
};
''','''egg[3 * i + k]! * HEAD.sheet;
  return out;
}

/** The same at once. */
export const flattenSheets = (...of: Parameters<typeof flatSteps>): Float32Array => drain(flatSteps(...of));
''')
r('''/** Gives the heads of a character's file the egg's normals; a file without a VRoid head keeps its own. */
export const roundHeads = (container: AssetContainer): void => {''','''/** Gives the heads of a character's file the egg's normals; a file without a VRoid head keeps its own. In steps, as `fringeSteps`. */
export function* roundSteps(container: AssetContainer): Steps<void> {''')
r('''  for (const m of container.meshes) {
    if (!m.material''','''  for (const m of container.meshes) {
    yield;
    if (!m.material''')
r('''  const give = (m: AbstractMesh, normals: (own: ArrayLike<number>) => Float32Array): void => {
    const own = m.getVerticesData(VertexBuffer.NormalKind);
    if (own) m.geometry?.setVerticesBuffer(new VertexBuffer(container.scene.getEngine(), normals(own),''','''  const give = function* (m: AbstractMesh, normals: (own: ArrayLike<number>) => Steps<Float32Array>): Steps<void> {
    yield;
    const own = m.getVerticesData(VertexBuffer.NormalKind);
    if (own) m.geometry?.setVerticesBuffer(new VertexBuffer(container.scene.getEngine(), yield* normals(own),''')
r("for (const m of body) give(m, (own) => neckNormals(data(m).at, data(m).faces, own, low, mean(head) > mean(hair) ? 1 : -1));","""const ahead = mean(head) > mean(hair) ? 1 : -1;
    // eslint-disable-next-line require-yield
    for (const m of body) yield* give(m, function* (own) { return neckNormals(data(m).at, data(m).faces, own, low, ahead); });""")
r('''    for (const m of list) give(m, (own) => {
''','''    for (const m of list) yield* give(m, function* (own) {
''')
r("?? headNormals(data(m).at, own, form, part);","?? (yield* eggSteps(data(m).at, own, form, part));")
r('''for (const m of glass) give(m, (own) => flattenSheets(data(m).at, data(m).faces, own, headNormals(data(m).at, own, form, "face")));
};''','''for (const m of glass) yield* give(m, function* (own) { return yield* flatSteps(data(m).at, data(m).faces, own, yield* eggSteps(data(m).at, own, form, "face")); });
}

/** The same at once. */
export const roundHeads = (container: AssetContainer): void => drain(roundSteps(container));''')
open(p,"w").write(s)
