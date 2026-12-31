import { ShaderStore } from "../babylon";

/*
 * Clothes that give way under the wearer's own arm (G-2110). A vertex of loose cloth inside the forearm or the
 * hand goes to their edge, level and in to the middle of the body, as far as there is room to the skin, and the cloth
 * round it goes along. Written into Babylon's skinning, so the toon pass, the moon's shadow, the geometry buffer of the
 * line art and the ink hull all draw the same dent.
 *
 * What it needs comes the way the skin's does. The room of a vertex is in its weights: those of the clothes sum up to
 * `DENT_FLAG` and `DENT_SCALE` for each metre it may give way, not to one. The arms are the skeleton's last two "bones" (`DentRows`), whose
 * matrices hold points instead of a turn.
 */

export const DENT_FLAG = 2;
export const DENT_SCALE = 10;
/** The cloth beside the arm goes along over so much (m). */
const SOFT = 0.04;
/**
 * ... and beside a dent over so much (m), each metre off it so much less deep: down to the hem of a skirt the cloth hangs
 * from where the hand has it, and a hand on its way there has some frames to press it in.
 */
const BESIDE = 0.16;
const SLOPE = 0.2;
/** Under it cloth hangs: down from the arm it goes along so much further than round the body. */
const HANGS = 0.5;
/** ... and so far (m) under it round the body too, each metre counting so much: a hem goes in as one, or its corner stood out as a spike. */
const LOW = 0.15;
const ROUND = 0.35;
/** ... of cloth with so much room (m), none and whole; what goes by the legs has no more than the first (`readClothRoom`), or a thigh came out through the trousers in a run. */
export const LOOSE = [0.025, 0.045] as const;
/** Off the arm by the second (m) it gives way no more than by the first: a skirt's hem goes in with the cloth over it, but less, or it stood out in a sharp corner. */
const HEM = [0.035, 0.075] as const;
/** Of the light on a cloth's edge a dent has so much less: pressed in, its sides turn to the eye with the normals of an edge. */
const EDGE_LESS = 0.9;
/** It goes as the arm comes this near (m) and is gone where it touches: over some frames, within one it flashed. */
const EDGE = [-0.12, 0] as const;
/** ... whole beside the arm so far (m) and not at all from the second on: a skirt's hem, pressed in with the cloth over it, turned its whole side to the eye. */
const EDGE_BESIDE = [0.12, 0.26] as const;
/**
 * A chest turned by the gait's clip has its back or its side broad to the eye at a flat angle, and the light on edges lay
 * on it in a patch 10 cm wide: there is so much less of it.
 */
const TURNED_LESS = 0.5;
/**
 * A leg thrown up in a kick has the inside of its thigh broad to the eye at a flat angle, and there it lay in a grey patch
 * (G-2020): the clothes lose as much of it as a dent's, whole up to the hips and not at all from so far over them (m).
 */
const KICKED = 0.1;
/** An arm this far through the cloth and further is less and less beside it, and at last on the body's other side (m); a skirt's hem stands out some 15 cm past the hand. */
const REACH = [0.16, 0.24] as const;
/** The layer under, next to the skin, goes this much further, so that two pressed layers do not meet (m); `MOST_ROOM`: the most a layer over it gives way. */
const UNDER = 0.004;
export const MOST_ROOM = 0.07;

const f = (v: number): string => v.toFixed(4);

const VARYING = `
#if NUM_BONE_INFLUENCERS>0
#ifndef BAKED_VERTEX_ANIMATION_TEXTURE
varying vec2 vDent;
#define DENTED
#endif
#endif
`;

const DECLARATION = /* glsl */ `${VARYING}
#ifdef DENTED
mat4 dentRows(int i) {
#ifdef BONETEXTURE
  return readMatrixFromRawSampler(boneSampler, boneTextureInfo.x * 0.25 - 3.0 + float(i));
#else
  return mBones[BonesPerMesh - 3 + i];
#endif
}
vec2 dentUnder(vec3 p, vec3 inward, float loose, vec3 a, vec3 b, float r) {
  vec3 ab = b - a;
  vec3 w = p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  float u = dot(w, inward);
  vec3 aside = w - u * inward;
  float l = length(aside);
  float round = mix(1.0, ${f(ROUND)}, loose * smoothstep(0.0, ${f(LOW)}, -aside.y));
  float off = max(length(aside * vec3(round, ${f(HANGS)}, round)) - r, 0.0);
  float e = (l < r ? sqrt(r * r - l * l) : -off * ${f(SLOPE)}) - u;
  float h = max(${f(SOFT)} - abs(e), 0.0) / ${f(SOFT)};
  float most = mix(${f(MOST_ROOM)}, ${f(HEM[0])}, smoothstep(0.0, ${f(HEM[1])}, off));
  float here = 1.0 - smoothstep(0.0, ${f(BESIDE)}, off);
  float dark = smoothstep(${f(EDGE[0])}, ${f(EDGE[1])}, e) * (1.0 - smoothstep(${f(EDGE_BESIDE[0])}, ${f(EDGE_BESIDE[1])}, off));
  return vec2(min(max(e, 0.0) + h * h * ${f(SOFT / 4)}, most) * here, dark) * smoothstep(-r - ${f(REACH[1])}, -r - ${f(REACH[0])}, u);
}
float kickedLegs(float y) {
  float hips = dentRows(1)[3].x;
  return dentRows(0)[3].x * (1.0 - smoothstep(hips, hips + ${f(KICKED)}, y));
}
vec3 dentOf(vec3 p, float room) {
  mat4 l = dentRows(0);
  mat4 r = dentRows(1);
  float strength = l[3].w;
  vDent.y = r[3].w;
  if (strength <= 0.0 || room <= 0.001) return vec3(0.0);
  vec2 aside = vec2(l[2].w, r[2].w) - p.xz;
  vec3 inward = vec3(aside.x, 0.0, aside.y) / max(length(aside), 1e-4);
  float loose = smoothstep(${f(LOOSE[0])}, ${f(LOOSE[1])}, room);
  vec2 near = max(dentUnder(p, inward, loose, l[0].xyz, l[1].xyz, l[0].w), dentUnder(p, inward, loose, l[1].xyz, l[2].xyz, l[1].w));
  near = max(near, max(dentUnder(p, inward, loose, r[0].xyz, r[1].xyz, r[0].w), dentUnder(p, inward, loose, r[1].xyz, r[2].xyz, r[1].w)));
  float d = near.x;
  d += min(d, ${f(UNDER)}) * (1.0 - room / ${f(MOST_ROOM)});
  d = min(d, room) * strength;
  vDent.x = near.y * strength;
  return inward * d;
}
#endif
`;

const LAST = "finalWorld=finalWorld*influence;";
const VERTEX = `
vDent = vec2(0.0);
if (influence[3][3] > ${f(DENT_FLAG - 0.5)}) {
  float dentRoom = (influence[3][3] - ${f(DENT_FLAG)}) / ${f(DENT_SCALE)};
  influence /= influence[3][3];
  influence[3].xyz += dentOf((influence * vec4(positionUpdated, 1.0)).xyz, dentRoom);
  vDent.x = max(vDent.x, kickedLegs(positionUpdated.y));
}
${LAST}`;

const RIM = "* rimStrength *";
const NIGHT_RIM = "duskRim(color, rimTint.rgb, dot(n, v), dist)";
const SHEET_RIM = "* sheetEdge *";
/** The last shader dented and what came of it: one text for the hundreds of materials that hold it, not a copy each (G-2042). */
let dented: { readonly source: string; readonly out: string } | null = null;

/** The toon shader's fragment, a dent's edges and the broad sides of a turned chest with less of the light on edges. */
export const dentedFragment = (source: string): string => {
  if (dented?.source !== source) dented = { source, out: dent(source) };
  return dented.out;
};

const dent = (source: string): string => {
  if (![RIM, NIGHT_RIM, SHEET_RIM].every((rim) => source.includes(rim))) throw new Error("the toon shader's edge light is not the one the dent is written for");
  return source
    .replace("precision highp float;", `precision highp float;${VARYING}`)
    .replace(RIM, `* rimStrength * dentEdge() *`)
    // The rim painted at night too, and none at all on what has none by day.
    .replaceAll(NIGHT_RIM, `mix(color, ${NIGHT_RIM}, dentEdge() * step(0.001, rimStrength))`)
    // And the light from behind of the sheet shading (ADR-0142).
    .replace(SHEET_RIM, `${SHEET_RIM} dentEdge() *`)
    .replace("void main(void) {", `float dentEdge() {\n#ifdef DENTED\n  return 1.0 - max(${f(EDGE_LESS)} * vDent.x, ${f(TURNED_LESS)} * vDent.y);\n#else\n  return 1.0;\n#endif\n}\nvoid main(void) {`);
};

/** Writes the dent into the skinning of every shader compiled from now on, once: before the first material (`ToonMaterials`). */
export const letClothGive = (): void => {
  const parts = ShaderStore.IncludesShadersStore;
  const [declaration, vertex] = [parts["bonesDeclaration"], parts["bonesVertex"]];
  if (!declaration || !vertex?.includes(LAST)) throw new Error("the engine's skinning is not the one the dent is written for");
  if (declaration.includes("dentRows")) return;
  parts["bonesDeclaration"] = declaration + DECLARATION;
  parts["bonesVertex"] = vertex.replace(LAST, VERTEX);
};

/** Bones' weights as a file has them: those of the clothes sum up to one again. For a mesh whose skeleton has no arms to give way to (`DentRows`). */
export const plainWeights = (weights: ArrayLike<number>): Float32Array => {
  const out = Float32Array.from(weights);
  for (let i = 0; i < out.length; i += 4) {
    const sum = out[i]! + out[i + 1]! + out[i + 2]! + out[i + 3]!;
    if (sum >= DENT_FLAG - 0.5) for (let k = i; k < i + 4; k++) out[k]! /= sum;
  }
  return out;
};
