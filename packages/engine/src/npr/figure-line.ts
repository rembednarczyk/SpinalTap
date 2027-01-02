import { ShaderStore, geometryPixelShader } from "../babylon";

/*
 * The screen's line on a character in the sheet shading (ADR-0142), beside what the two inks draw everywhere: who is a character is told by the normals'
 * spare alpha, so the line of the city stays as it is to the pixel.
 */

/** How the line of a figure is kept whole or left out. */
export const FIGURE_LINE = {
  /** In a slit so many pixels wide at most there is no line: past it the same surface goes on, or so little nearer and farther (m). */
  slit: { px: 4, depth: 0.012 },
  /** What is no wider than so many pixels has a line only where that goes on to both sides: a hem has it, a row of dashes along a collar or the tip of a lock has none. */
  thin: 2,
  /** From how far off (m, from, to) the line is the screen's own again. */
  far: [4, 5],
} as const;

const NORMAL_OUT = "WRITE_GEOMETRY_FRAGMENT_OUTPUT(NORMAL_INDEX,vec4(normalOutput,1.0));";

/** Babylon's depth and normals with the figures told apart: what is moved by bones has 0 in the normals' alpha, all else 1. Two bits hold it. */
export const figureDepthFragment = (source: string): string => {
  if (source.includes("FIGURE_MARK")) return source;
  if (source.split(NORMAL_OUT).length !== 2) throw new Error(`Babylon's geometry shader has no single "${NORMAL_OUT}"`);
  return source.replace(NORMAL_OUT, () => `#if NUM_BONE_INFLUENCERS>0\n#define FIGURE_MARK 0.0\n#else\n#define FIGURE_MARK 1.0\n#endif\nWRITE_GEOMETRY_FRAGMENT_OUTPUT(NORMAL_INDEX,vec4(normalOutput,FIGURE_MARK));`);
};

/** The geometry buffers made from now on tell the figures. */
export const markFiguresInDepth = (): void => {
  ShaderStore.ShadersStore[geometryPixelShader.name] = figureDepthFragment(geometryPixelShader.shader);
};

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const L = FIGURE_LINE;

/** `figureAt(uv)`, 1 on a character, and `normalAt`, `depthAt` come before it. */
export const FIGURE_LINE_GLSL = /* glsl */ `/** Whether the surface at a pixel goes on at another: a figure's too, no nearer nor farther and turned no other way. */
float figureGoesOn(vec3 n, float d, vec2 at) {
  return figureAt(at) * step(abs(depthAt(at) - d), ${f(L.slit.depth)}) * step(1.0 - dot(n, normalAt(at)), lineParams.z);
}
/** 1 on all but a figure: the sky too, whose cleared pixels have a figure's mark but no depth. */
float figureEndsAt(vec2 at) {
  return max(1.0 - figureAt(at), step(depthAt(at), 0.0));
}
/** Whether the line towards \`to\` goes on beside the pixel, two pixels each way, or a step to or fro as a slanting one does. */
float figureRuns(vec2 to) {
  vec2 side = vec2(to.y / texel.y * texel.x, to.x / texel.x * texel.y);
  float all = 1.0;
  for (int k = -2; k <= 2; k++) {
    if (k == 0) continue;
    vec2 at = vUV + side * float(k);
    vec3 a = normalAt(at - to), b = normalAt(at), c = normalAt(at + to);
    all *= step(lineParams.z, 1.0 - min(dot(a, b), dot(b, c)));
  }
  return all;
}
/**
 * How much of a line a figure's pixel keeps towards its neighbour a step \`to\` away. Between two locks, a collar and its shirt or two bands of a shawl the eye sees a slit a pixel or two
 * wide, and a line on both its sides came and went with the pixel it fell on: dashes, and shreds of black among the locks. So did one all over the tip of a lock.
 */
float figureKeeps(vec3 n, float d, vec2 to) {
  float off = smoothstep(${L.far.map(f).join(", ")}, d);
  if (off >= 1.0) return 1.0;
  float slit = 0.0;
  for (int k = 2; k <= ${L.slit.px + 1}; k++) slit = max(slit, figureGoesOn(n, d, vUV + to * float(k)));
  float own = 0.0;
  for (int k = 1; k <= ${L.thin}; k++) own += figureGoesOn(n, d, vUV - to * float(k));
  // Against the city and the sky the tip keeps its line: it is the figure's outline.
  own += ${f(L.thin)} * figureEndsAt(vUV + to);
  if (own < ${f(L.thin - 0.5)}) own += ${f(L.thin)} * figureRuns(to);
  return mix((1.0 - slit) * step(${f(L.thin - 0.5)}, own), 1.0, off);
}
`;
