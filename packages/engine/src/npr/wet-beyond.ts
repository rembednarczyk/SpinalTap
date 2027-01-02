import { NEON_FIELD } from "./neon-field";
import { NEON_SAMPLER } from "./neon-look";

/** Past the top of the picture (ADR-0143, G-2152): as the eye looks down, what the wet street mirrors leaves the picture `wet-mirror.ts` marches in. */

/**
 * What hangs over the street past the edge of the picture, the lanterns and the curtains' rods: blunt strokes of the brush towards the eye, `turn` of them side by side all round it and `long` one behind another
 * from the horizon to the eye's feet, of a like height in the picture near and far, each row its own. Each has its own width (`wide`, half of it, of its place), its edges go out over `soft` of it (across, along) and are ragged by `torn`, and its own colour:
 * the grid's at a height (m) and so far to a side (`aside`, m) of where the mirrored ray goes through as chance has it, or neighbours would be alike. From the roll `from` on there is one, `strong` at the most and half of it where the grid's light is `half`;
 * `grey` of what its three colours share is taken out, or many lanterns together would be white. Over `side` of the picture's width by either side they go down to so much.
 */
export const WET_BEYOND = { high: [5.2, 8], aside: 6.5, turn: 136, long: [8, 13.5], wide: [0.28, 0.54], soft: [0.24, 0.28], torn: 0.12, from: 0.1, strong: 2.1, half: 0.05, grey: 0.9, side: [0.2, 0.55] } as const;
/** How surely the edge of the picture shows the front a ray meets past it: `aside` from where the ray went out, of the picture's width, all of it up to the first and none from the second on, and `over` its height. */
export const WET_SURE = { aside: [0.004, 0.02], over: [0.96, 0.99] } as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const B = WET_BEYOND;
const F = NEON_FIELD;

/** The strokes of what hangs over the street where the picture does not hold it, linear; `look` the way the eye looks over the ground, `down` how steeply (its sine), `roll` the band's and `fine` the stone's own. */
export const WET_BEYOND_GLSL = /* glsl */ `
vec3 wetBeyond(vec3 p, vec3 r, vec2 look, float down, float roll, float fine) {
  float across = atan(look.y, look.x) * ${f(B.turn / (2 * Math.PI))};
  float i = mod(floor(across), ${f(B.turn)});
  float its = wetHash(vec2(i, 3.0));
  float along = down * mix(${B.long.map(f).join(", ")}, its) + 31.0 * its;
  float j = floor(along);
  vec3 own = vec3(wetHash(vec2(i, j + 17.0)), wetHash(vec2(i + 211.0, j + 59.0)), wetHash(vec2(i + 401.0, j + 103.0)));
  vec2 in2 = vec2(across - floor(across), along - j);
  float much = smoothstep(0.0, ${f(B.soft[0])}, mix(${B.wide.map(f).join(", ")}, own.z) - abs(in2.x - 0.5) + (fine - 0.5) * ${f(B.torn)}) * smoothstep(0.0, ${f(B.soft[1])}, min(in2.y, 1.0 - in2.y))
    * smoothstep(${f(B.from)}, 1.0, own.x) * (0.7 + 0.5 * roll) * mix(${f(B.side[1])}, 1.0, smoothstep(0.0, ${f(B.side[0])}, min(vUV.x, 1.0 - vUV.x)));
  if (much <= 0.0) return vec3(0.0);
  vec3 up = p + r * (mix(${B.high.map(f).join(", ")}, fract(own.x * 7.0)) / r.y);
  up.xz += (own.yz - 0.5) * ${f(2 * B.aside)};
  vec3 c = texture(${NEON_SAMPLER}, up * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)})).rgb;
  c *= c * ${f(F.most)};
  return (c - ${f(B.grey)} * min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + ${f(B.half)}) * ${f(B.strong)} * much;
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
