/**
 * The neons' light in the mist once for the picture, not once for every surface drawn (ADR-0079, ADR-0143 P1d-2). Pattern:
 * froxel volumetric fog (Wronski, "Volumetric Fog", SIGGRAPH 2014): a small grid in front of the eye, here as tiles of one flat
 * texture, each the mist before a distance; a surface reads the two round its own in place of the eight readings of the 3D
 * grid on the way to it (`neonScatter`), also where something nearer is drawn over it later.
 */
export const MIST_TILES = {
  /** Places across the picture and up it in a tile, the first and the last on its very edges, and the tiles, one over another. */
  across: 96,
  up: 32,
  deep: 32,
  /** The distances of the first and of the last tile (m): nearer there is no mist, further on it is the same (`NEON_AIR_LOOK`). */
  from: 10,
  to: 96,
} as const;

export const MIST_TILES_SAMPLER = "neonTiles";
/** The uniforms of `mistTiled`: the eye the tiles are of (w 1: they are drawn), and the picture's size turned over. */
export const MIST_TILES_UNIFORMS = ["neonEye", "neonPixel"] as const;

const T = MIST_TILES;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(8))));

/** What the tiles hold: the root of the light's share of \`most\`, so that the dim one has steps enough. */
export const mistTilesGlsl = (most: number): string => /* glsl */ `
uniform sampler2D ${MIST_TILES_SAMPLER};
uniform vec4 neonEye;
uniform vec4 neonPixel;
/** Whether the tiles are of this picture: the first frames have none, and the wet street's probe looks from elsewhere (\`MistTilesPass\`). */
bool mistIsTiled() {
  return neonEye.w > 0.5 && distance(cameraPosition, neonEye.xyz) < 0.001;
}
/** The mist before a place \`dist\` metres off in this pixel, linear. */
vec3 mistTiled(float dist) {
  float deep = clamp((dist - ${f(T.from)}) * ${f((T.deep - 1) / (T.to - T.from))}, 0.0, ${f(T.deep - 1)});
  float tile = min(floor(deep), ${f(T.deep - 2)});
  vec2 at = (clamp(gl_FragCoord.xy * neonPixel.xy, 0.0, 1.0) * vec2(${f(T.across - 1)}, ${f(T.up - 1)}) + 0.5) * vec2(${f(1 / T.across)}, ${f(1 / (T.up * T.deep))});
  at.y += tile * ${f(1 / T.deep)};
  vec3 l = mix(textureLod(${MIST_TILES_SAMPLER}, at, 0.0).rgb, textureLod(${MIST_TILES_SAMPLER}, at + vec2(0.0, ${f(1 / T.deep)}), 0.0).rgb, deep - tile);
  return l * l * ${f(most)};
}
`;

/** Draws the tiles; \`scatter\` is the GLSL of \`neonScatter\` with its uniforms. */
export const mistTilesFragment = (scatter: string, most: number): string => /* glsl */ `
precision highp float;
uniform vec3 cameraPosition;
/** The projection's two scales and its two shifts. */
uniform vec4 lens;
uniform mat4 toWorld;
${scatter}
void main(void) {
  float tile = floor(gl_FragCoord.y * ${f(1 / T.up)});
  vec2 at = (gl_FragCoord.xy - vec2(0.0, tile * ${f(T.up)}) - 0.5) * vec2(${f(2 / (T.across - 1))}, ${f(2 / (T.up - 1))}) - 1.0;
  vec3 ray = normalize((toWorld * vec4((at - lens.zw) / lens.xy, 1.0, 0.0)).xyz);
  gl_FragColor = vec4(sqrt(neonScatter(ray, ${f(T.from)} + tile * ${f((T.to - T.from) / (T.deep - 1))}) * ${f(1 / most)}), 1.0);
}
`;
