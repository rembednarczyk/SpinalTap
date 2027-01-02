import { NEON_FIELD } from "./neon-field";
import { NEON_SAMPLER } from "./neon-look";

/** Past the top of the picture (ADR-0143, G-2152): as the eye looks down, what the wet street mirrors leaves the picture `wet-mirror.ts` marches in. */

/**
 * What hangs over the street past the edge of the picture, the lanterns and the curtains' rods: strokes towards the eye in the colour the grid has at two of their heights (m) where the mirrored ray goes
 * through, `strong` at the most and half of it where the grid's light is `half`; `grey` of what its three colours share is taken out, or many lanterns together would be white. As of lights far off,
 * so `many` to a radian and so `long` (to a doubling of the way from the eye), from and to which roll on.
 */
export const WET_BEYOND = { high: [5.8, 7.6], many: 95, long: 2.2, from: [0.54, 0.74], strong: 2, half: 0.14, grey: 0.9 } as const;
/** How surely the edge of the picture shows the front a ray meets past it: `aside` from where the ray went out, of the picture's width, all of it up to the first and none from the second on, and `over` its height. */
export const WET_SURE = { aside: [0.004, 0.02], over: [0.96, 0.99] } as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const B = WET_BEYOND;
const F = NEON_FIELD;

/** The strokes of what hangs over the street where the picture does not hold it, linear; `look` the way the eye looks over the ground, `away` how far off the street is. */
export const WET_BEYOND_GLSL = /* glsl */ `
vec3 wetBeyond(vec3 p, vec3 r, vec2 look, float away, float roll) {
  vec3 cell = vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)});
  vec2 at = vec2(atan(look.y, look.x) * ${f(B.many)}, log2(away) * ${f(B.long)});
  vec3 a = texture(${NEON_SAMPLER}, (p + r * (${f(B.high[0])} / r.y)) * cell).rgb;
  vec3 b = texture(${NEON_SAMPLER}, (p + r * (${f(B.high[1])} / r.y)) * cell).rgb;
  vec3 c = mix(a * a, b * b, wetNoise(at * 0.5 + 31.0)) * ${f(F.most)};
  float top = max(c.r, max(c.g, c.b));
  return (c - ${f(B.grey)} * min(c.r, min(c.g, c.b))) / (top + ${f(B.half)}) * ${f(B.strong)} * smoothstep(${B.from.map(f).join(", ")}, wetNoise(at)) * (0.7 + 0.5 * roll);
}
`;

/** In the trace's main, where the march met nothing: what stands where the ray goes out over the top of the picture, met past it, up to `front` metres over the street. */
export const wetFrontGlsl = (front: number): string => /* glsl */ `  // What stands where the ray goes out over the top of the picture, met past it.
  if (hit < 0.0 && leaves.x > 0.0 && leaves.x < 1.0 && rv.z > 0.01) {
    float on = (far(vec2(leaves.x, 0.995)) - at.z) / rv.z;
    leaves.x = onPicture(at + rv * on).x;
    on = (far(vec2(clamp(leaves.x, 0.0, 1.0), 0.995)) - at.z) / rv.z;
    if (on > 0.0 && on * r.y < ${f(front)}) {
      hit = on;
      uv = vec2(leaves.x, 0.995);
      vec2 met = onPicture(at + rv * on);
      sure = (1.0 - smoothstep(${WET_SURE.aside.map(f).join(", ")}, abs(met.x - leaves.x))) * smoothstep(${WET_SURE.over.map(f).join(", ")}, met.y);
    }
  }
`;
