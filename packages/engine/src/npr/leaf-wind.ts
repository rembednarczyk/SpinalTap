/**
 * The wind in the leaves of the generator's plants (ADR-0143 P3g-2, the user's order of 31.12): the graphics card moves
 * them, the crowns swaying with the gusts that cross the town and every leaf trembling, more in the rain. Trunks and
 * branches stand. How much a leaf gives way is told by the length of its normal, which every pass normalises and every
 * pass has: so the ink's depth and normals (`leaf-wind-clock.ts`) move with the picture (`toon-shader-vertex.ts`).
 */
export const LEAF_WIND = {
  /** Where to (x, z; one long). */
  to: [0.8, 0.6],
  /** How far the leaves that give way most swing (m), in dry weather and in the rain. */
  swing: [0.07, 0.2],
  /** The seconds after which it all comes round: every pace below is a whole number of tenths. */
  round: 20 * Math.PI,
  /** How fast the wind picks up as the rain comes, a share a second. */
  gain: 0.25,
} as const;

const W = LEAF_WIND;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5))));

/** A leaf's normal so long that it gives way by `sway` (0 stands, 1 swings the most). */
export const swayLength = (sway: number): number => 1 - 0.5 * Math.min(Math.max(sway, 0), 1);

/** `wind`: where to and how far (x, z in m), and the clock. A normal of full length, or none, stands: every thing but a leaf. */
export const LEAF_WIND_GLSL = /* glsl */ `uniform vec3 wind;
vec3 leafWind(vec3 at, vec3 marked) {
  float len = length(marked);
  float sway = len > 0.4 && len < 0.98 ? 2.0 * (1.0 - len) : 0.0;
  float along = dot(at.xz, vec2(${f(W.to[0])}, ${f(W.to[1])}));
  float gust = 0.65 + 0.35 * sin(0.7 * wind.z - 0.09 * along);
  float swing = 0.75 * sin(1.3 * wind.z - 0.45 * along + 0.25 * at.y) + 0.25 * sin(2.9 * wind.z + 0.8 * at.x - 0.6 * at.z);
  float tremble = sin(7.1 * wind.z + dot(at, vec3(5.3, 3.7, 6.1)));
  vec2 by = wind.xy * sway * gust * (0.35 + 0.65 * swing + 0.25 * tremble);
  return vec3(by.x, 0.3 * length(wind.xy) * sway * tremble, by.y);
}
`;
