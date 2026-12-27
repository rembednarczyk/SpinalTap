import { ShaderStore } from "../babylon";

/*
 * Clothes that give way under the wearer's own arm (G-2110, a trial). A vertex of loose cloth inside the forearm or the
 * hand goes to their edge, level and in to the middle of the body, as far as there is room to the skin, and the cloth
 * round it goes along. Written into Babylon's skinning, so the toon pass, the moon's shadow, the geometry buffer of the
 * line art and the ink hull all draw the same dent.
 *
 * What it needs comes the way the skin's does. The room of a vertex is in its weights: those that may give way sum up to
 * `DENT_FLAG` and `DENT_SCALE` for each metre, not to one. The arms are the skeleton's last two "bones" (`DentRows`), whose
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
const SLOPE = 0.25;
/** Of the light on a cloth's edge a dent has so much less: pressed in, its sides turn to the eye with the normals of an edge. */
const EDGE_LESS = 0.7;
/** The dent (m) that has it all. */
const EDGE_FROM = 0.01;
/** An arm this far through the cloth and further is less and less beside it, and at last on the body's other side (m); a skirt's hem stands out over 10 cm past the hand. */
const REACH = [0.11, 0.18] as const;
/** The layer under, next to the skin, goes this much further, so that two pressed layers do not meet (m); `MOST_ROOM`: the most a layer over it gives way. */
const UNDER = 0.004;
export const MOST_ROOM = 0.07;

const f = (v: number): string => v.toFixed(4);

const VARYING = `
#if NUM_BONE_INFLUENCERS>0
#ifndef BAKED_VERTEX_ANIMATION_TEXTURE
varying float vDent;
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
float dentUnder(vec3 p, vec3 inward, vec3 a, vec3 b, float r) {
  vec3 ab = b - a;
  vec3 w = p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  float u = dot(w, inward);
  float l = length(w - u * inward);
  float e = (l < r ? sqrt(r * r - l * l) : (r - l) * ${f(SLOPE)}) - u;
  float h = max(${f(SOFT)} - abs(e), 0.0) / ${f(SOFT)};
  return (max(e, 0.0) + h * h * ${f(SOFT / 4)}) * (1.0 - smoothstep(0.0, ${f(BESIDE)}, l - r)) * smoothstep(-r - ${f(REACH[1])}, -r - ${f(REACH[0])}, u);
}
vec3 dentOf(vec3 p, float room) {
  mat4 l = dentRows(0);
  mat4 r = dentRows(1);
  float strength = l[3].w;
  if (strength <= 0.0) return vec3(0.0);
  vec2 aside = vec2(l[2].w, r[2].w) - p.xz;
  vec3 inward = vec3(aside.x, 0.0, aside.y) / max(length(aside), 1e-4);
  float d = max(dentUnder(p, inward, l[0].xyz, l[1].xyz, l[0].w), dentUnder(p, inward, l[1].xyz, l[2].xyz, l[1].w));
  d = max(d, max(dentUnder(p, inward, r[0].xyz, r[1].xyz, r[0].w), dentUnder(p, inward, r[1].xyz, r[2].xyz, r[1].w)));
  d += min(d, ${f(UNDER)}) * (1.0 - room / ${f(MOST_ROOM)});
  d = min(d, room) * strength;
  vDent = smoothstep(0.0, ${f(EDGE_FROM)}, d);
  return inward * d;
}
#endif
`;

const LAST = "finalWorld=finalWorld*influence;";
const VERTEX = `
vDent = 0.0;
if (influence[3][3] > ${f(DENT_FLAG - 0.5)}) {
  float dentRoom = (influence[3][3] - ${f(DENT_FLAG)}) / ${f(DENT_SCALE)};
  influence /= influence[3][3];
  influence[3].xyz += dentOf((influence * vec4(positionUpdated, 1.0)).xyz, dentRoom);
}
${LAST}`;

const EDGE = "* rimStrength *";
/** The toon shader's fragment, a dent's edges with less of the light on edges (`letClothGive` before it). */
export const dentedFragment = (source: string): string => {
  if (!gives) return source;
  if (!source.includes(EDGE)) throw new Error("the toon shader's edge light is not the one the dent is written for");
  return source
    .replace("precision highp float;", `precision highp float;${VARYING}`)
    .replace(EDGE, `* rimStrength * dentEdge *`)
    .replace("void main(void) {", `void main(void) {\n  float dentEdge = 1.0;\n#ifdef DENTED\n  dentEdge -= ${f(EDGE_LESS)} * vDent;\n#endif`);
};

let gives = false;
/** Writes the dent into the skinning of every shader compiled from now on. */
export const letClothGive = (): void => {
  const parts = ShaderStore.IncludesShadersStore;
  const [declaration, vertex] = [parts["bonesDeclaration"], parts["bonesVertex"]];
  if (!declaration || !vertex?.includes(LAST)) throw new Error("the engine's skinning is not the one the dent is written for");
  gives = true;
  if (declaration.includes("dentRows")) return;
  parts["bonesDeclaration"] = declaration + DECLARATION;
  parts["bonesVertex"] = vertex.replace(LAST, VERTEX);
};
