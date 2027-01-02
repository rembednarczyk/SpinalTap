import { ShaderStore, geometryPixelShader } from "../babylon";

/*
 * The screen's line on a character in the sheet shading (ADR-0142), beside what the two inks draw everywhere: who is a character is told by the normals'
 * spare alpha, so the line of the city stays as it is to the pixel.
 */

/** How the line of a figure is kept whole or left out. */
export const FIGURE_LINE = {
  /** In a slit so many pixels wide at most there is no line: past it the same surface goes on, or so little nearer and farther (m). */
  slit: { px: 3, depth: 0.05 },
  /** What is no wider than so many pixels is a line itself: the tip of a lock, a hem. */
  thin: 2,
  /** From how far off (m, from, to) the line is the screen's own again. */
  far: [5.5, 7.5],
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
  // Against the city the tip keeps its line: it is the figure's outline.
  own += ${f(L.thin)} * (1.0 - figureAt(vUV + to));
  return mix((1.0 - slit) * step(${f(L.thin - 0.5)}, own), 1.0, off);
}
`;
