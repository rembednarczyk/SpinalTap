import { DEPTH_TEXEL_GLSL, NORMAL_DECODE_GLSL } from "./gbuffer-formats";

/**
 * Where the painted ink has nothing to draw (ADR-0079): most of the picture is the middle of a wall, a roof or the street, and
 * the ink looked round each of its pixels for an edge, some fifty reads for nothing. Two small passes over the geometry buffer
 * say it once for each tile of `INK_TILE` pixels. They only ever leave out what comes out as no ink and no shade.
 *
 * A tile is `flat` when all its texels and the ring of texels round it lie on one plane through its middle one, turned as the
 * normal there. Tiles side by side overlap, so what holds in each holds along the row, give or take each one's allowance: a
 * pixel, its tile's middle, the overlap, the next middle, the pixel looked at. Four steps, and six over two tiles (`inkLimits`).
 */
export const INK_TILE = 4;
/** The least drop the ink draws (`paintedLine`): anywhere, and on what lies flat, there by how far it is turned to the eye. */
export const INK_LEAST = { any: 0.014, floor: 0.028 } as const;

/**
 * What a tile may be off its plane by, for the shader's `limits`, so that it stays under what the ink draws.
 * x: a normal's stored channel (0..1) off the middle's, in the mean of two by two texels. One of the four may hide four times
 * as much, which in the normal is 13.9 times (twice, in three channels), and all steps together reach 0.8 of its length: less
 * than the turn of a crease (`normalThreshold` 0.35 is 0.84).
 * y: a depth off the plane, as a part of `INK_LEAST`. On one plane 1 / depth is linear over the picture and `inkDrop` is 0; the
 * steps on both sides of a pixel take half of the least drop, and more with depths of 16 bits, one of which rounds by 0.0005.
 * z: what the turn between two middles, twice 13.9 times x, adds to the drop over the pixels looked across, for the rest of it.
 */
export const inkLimits = (wide: boolean, half: boolean): readonly [number, number, number] => {
  const steps = wide ? 6 : 4;
  const off = half ? 1 / 14 : 1 / (4 * steps);
  return [0.0576 / steps, off, (2 * 13.9 * (wide ? 24 : 10)) / (1 - 2 * steps * off)];
};
/** Under this a face takes no contact shade: a little less than where its pass begins to see a floor (`smoothstep(0.6, ...)`). */
export const NO_FLOOR = 0.58;
/** Pixels in a direction that are as the tile where its neighbour there is flat too, and where the next one is: a tile or two and the ring. */
export const INK_CLEAR = [INK_TILE + 1, 2 * INK_TILE + 1] as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/**
 * Pass 1, a pixel for a tile: x flat, y no floor in it, so no contact shade: asked at the very places where that pass takes its
 * normals, the middles of its own pixels, half as many as the picture's.
 */
export const INK_FLAT_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D depthSampler;
uniform sampler2D normalSampler;
uniform vec2 texel;
/** How many tiles there are. */
uniform vec2 tiles;
/** The projection: its two scales and its two shifts. */
uniform vec4 lens;
/** The size of the contact shade's picture. */
uniform vec2 shares;
/** World up in view space, and the ink's own direction. */
uniform vec3 upView;
uniform vec3 inkSide;
/** inkLimits. */
uniform vec3 limits;
${DEPTH_TEXEL_GLSL}${NORMAL_DECODE_GLSL}
/** shadeNormal: as the shade's pass reads it, so far apart from the next one: the buffer is filtered with an anisotropy, which goes by that. */
#ifdef WEBGL2
vec4 normalTexel(vec2 uv) { return textureLod(normalSampler, uv, 0.0); }
vec4 shadeNormal(vec2 uv) { return textureGrad(normalSampler, uv, vec2(1.0 / shares.x, 0.0), vec2(0.0, 1.0 / shares.y)); }
#else
vec4 normalTexel(vec2 uv) { return texture2D(normalSampler, uv); }
vec4 shadeNormal(vec2 uv) { return texture2D(normalSampler, uv); }
#endif
void main(void) {
  vec2 tile = floor(vUV * tiles) * ${f(INK_TILE)};
  gl_FragColor = vec4(0.0, 1.0, 0.0, 1.0);
  vec2 first = floor(tile * texel * shares) + 0.5;
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
    if (dot(decodeNormal(shadeNormal((first + vec2(float(x), float(y))) / shares)), upView) > ${f(NO_FLOOR)}) gl_FragColor.y = 0.0;
  }
  // The middle of the tile's texel 2, 2.
  vec2 mid = (tile + 2.5) * texel;
  float d = depthTexel(mid);
  if (d <= 0.0) return;
  vec4 stored = normalTexel(mid);
  vec3 n = decodeNormal(stored);
  // Filtered, halfway between four texels: their mean, so one that is turned as far as a crease shows in it.
  float turn = 0.0;
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
    vec4 off = abs(normalTexel(mid + (vec2(float(x), float(y)) * 2.0 - 2.5) * texel) - stored);
    turn = max(turn, max(max(off.x, off.y), max(off.z, off.w)));
  }
  if (turn > limits.x) return;
  vec3 plane = vec3(n.xy / lens.xy, n.z);
  vec2 at = mid * 2.0 - 1.0 - lens.zw;
  float here = dot(plane, vec3(at, 1.0));
  float least = dot(n, inkSide) - 14.0 * turn > 0.851 ? ${f(INK_LEAST.floor)} / max(abs(here), 0.15) : ${f(INK_LEAST.any)};
  if (turn * limits.z * 2.0 * max(texel.x / lens.x, texel.y / lens.y) > least * abs(here)) return;
  here *= d;
  float most = abs(here) * least * limits.y;
  for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) {
    vec2 o = (vec2(float(x), float(y)) - 3.0) * texel;
    if (abs(depthTexel(mid + o) * dot(plane, vec3(at + o * 2.0, 1.0)) - here) > most) return;
  }
  gl_FragColor.x = 1.0;
}
`;

/**
 * Pass 2, as large: how many tiles next to a flat one are flat too, 0, 1 or 2, to the right and to the left in x and up and down
 * in y, a pair in one number as in base 3, over 8; z 1 where none next to it, corners too, has a floor. Nothing at the picture's
 * edge, where a read past it gets the last pixel again.
 */
export const INK_REACH_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
/** Pass 1, filtered: halfway between two tiles it is their mean, and only all ones give 1. */
uniform sampler2D textureSampler;
/** How many tiles there are. */
uniform vec2 tiles;
/** Whether the ink's rings go farther than one tile. */
uniform float wide;
vec2 flatAt(float x, float y) { return texture2D(textureSampler, vUV + vec2(x, y) / tiles).xy; }
void main(void) {
  gl_FragColor = vec4(0.0);
  vec2 here = floor(vUV * tiles);
  vec2 rim = min(here, tiles - 1.0 - here);
  float room = min(rim.x, rim.y);
  if (room < 2.0) return;
  vec2 mid = flatAt(0.0, 0.0);
  vec2 right = flatAt(1.0, 0.0);
  vec2 left = flatAt(-1.0, 0.0);
  vec2 up = flatAt(0.0, 1.0);
  vec2 down = flatAt(0.0, -1.0);
  float bare = min(mid.y, min(min(right.y, left.y), min(up.y, down.y)));
  if (bare > 0.0) bare = min(bare, min(min(flatAt(-1.0, -1.0).y, flatAt(1.0, -1.0).y), min(flatAt(-1.0, 1.0).y, flatAt(1.0, 1.0).y)));
  // Only a whole one counts: a card's filter lets a trace of the next tile into the middle of one that is not flat.
  vec4 far = step(1.0, vec4(right.x, left.x, up.x, down.x)) * step(1.0, mid.x);
  if (wide > 0.0 && room >= 3.0 && mid.x > 0.0) far += far * step(1.0, vec4(flatAt(1.5, 0.0).x, flatAt(-1.5, 0.0).x, flatAt(0.0, 1.5).x, flatAt(0.0, -1.5).x));
  gl_FragColor = vec4((far.xz * 3.0 + far.yw) / 8.0, step(1.0, bare), 1.0);
}
`;

/**
 * For a pass that asks. `reachHere`: this pixel's tile, with the size of a pixel of the picture; its z is 1 where nothing near is a
 * floor. `inkClear`: from that, how many pixels to the right, to the left, up and down of this one are one plane with it.
 */
export const INK_REACH_GLSL = /* glsl */ `
uniform sampler2D reachSampler;
/** How many tiles there are. */
uniform vec2 tiles;
vec4 reachHere(vec2 pixel) {
  return texture2D(reachSampler, (floor(vUV / (pixel * ${f(INK_TILE)})) + 0.5) / tiles);
}
vec4 inkClear(vec4 told) {
  vec2 pair = floor(told.xy * 8.0 + 0.5);
  vec2 first = floor((pair + 0.5) / 3.0);
  vec2 second = pair - first * 3.0;
  vec4 far = vec4(first.x, second.x, first.y, second.y);
  return step(0.5, far) * ${f(INK_CLEAR[0])} + step(1.5, far) * ${f(INK_CLEAR[1] - INK_CLEAR[0])};
}
`;
