import { FILM } from "./film-curve";
import { NEON_FIELD } from "./neon-field";
import { NEON_SAMPLER } from "./neon-look";

/** Past the top of the picture (ADR-0143, G-2152): as the eye looks down, what the wet street mirrors leaves the picture `wet-mirror.ts` marches in. */

/**
 * What hangs over the street past the edge of the picture, the lanterns and the curtains' rods: blunt strokes of the brush towards the eye, `turn` of them side by side all round it and `long` one behind another
 * from the horizon to the eye's feet, of a like height in the picture near and far, each row its own. Each has its own width (`wide`, half of it, of its place), its edges go out over `soft` of it (across, along) and are ragged by `torn`, and its own colour,
 * that of a lantern: a share (`near`) of them the one nearest to the grid's light at a height (m) and so far to a side (`aside`, m) of where the mirrored ray goes through as chance has it, the others any, or a field under lanterns alike would be of one colour.
 * From the roll `from` on there is one, `strong` at the most and half of it where the grid's light is `half`; `grey` of what its three colours share counts for nothing, or there would be as much under a grey light. Over `side` of the picture's width by either side they go down to so much and to `slim` of their width,
 * as a lens draws them out there. They are only where the ray goes through what hangs: under lanterns or a curtain (`NeonField.hung`), no farther than the grid is known (`NEON_FIELD.fade`): a shop front, a lamp or a sign
 * lights the grid too, and laid lanterns' strokes on squares without one. An eye that looks down steeper than `steep` (the sine: all of them, none) has less and less of them, or they would stand round its feet as a firework. Before the eye's feet, where the lanterns are few, they are `feet.more` times as strong: so far from the picture's middle and so high up it (whole, none).
 */
export const WET_BEYOND = { high: [5.2, 8], aside: 6.5, turn: 136, long: [5.3, 9], wide: [0.28, 0.54], soft: [0.24, 0.38], torn: 0.12, from: 0.1, strong: 3.3, half: 0.05, grey: 0.9, near: 0.35, side: [0.2, 0.55], slim: 0.62, feet: { more: 1.7, aside: [0.16, 0.3], up: [0.3, 0.45] }, steep: [0.51, 0.66] } as const;
/** The sampler of where lanterns and curtains hang (`NeonField.hung`). */
export const WET_HUNG_SAMPLER = "neonHung";
/** The lanterns' colours (`LANTERN_COLORS`, whose cables are the map's): amber, magenta, turquoise, vermilion and violet. */
export const WET_LANTERNS = ["#ffa410", "#ff2470", "#00d8f4", "#ff4a22", "#a04cff"] as const;
/** How surely the edge of the picture shows the front a ray meets past it: `aside` from where the ray went out, of the picture's width, all of it up to the first and none from the second on, and `over` its height. */
export const WET_SURE = { aside: [0.004, 0.02], over: [0.96, 0.99] } as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const B = WET_BEYOND;
const F = NEON_FIELD;
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
/** In linear light. */
const LIT = WET_LANTERNS.map((hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma));
/** Of a length of 1, so that the nearest of them is the one a light goes with the farthest. */
const hued = (c: readonly number[]): number[] => c.map((x) => x / Math.hypot(...c));

/** The colour of the lantern whose number the roll gives, and of the one nearest to a light. */
export const WET_LANTERNS_GLSL = /* glsl */ `
vec3 anyLantern(float roll) {
${LIT.slice(1).map((_, i) => `  if (roll < ${f((i + 1) / LIT.length)}) return ${vec3(LIT[i]!)};`).join("\n")}
  return ${vec3(LIT.at(-1)!)};
}
vec3 nearLantern(vec3 c) {
  vec3 its = ${vec3(LIT[0]!)};
  float best = dot(c, ${vec3(hued(LIT[0]!))});
  float is = best;
${LIT.slice(1).map((c) => `  is = dot(c, ${vec3(hued(c))});\n  if (is > best) { best = is; its = ${vec3(c)}; }`).join("\n")}
  return its;
}
`;

/** The strokes of the lanterns and curtains over the street where the picture does not hold them, linear; `look` the way the eye looks over the ground, `down` how steeply (its sine), `roll` the band's and `fine` the stone's own. */
export const WET_BEYOND_GLSL = /* glsl */ `${WET_LANTERNS_GLSL}
/** How much of the strokes an eye has by how steeply it looks down (down: its sine). */
float wetStrokes(float down) { return 1.0 - smoothstep(${B.steep.map(f).join(", ")}, down); }
vec3 wetBeyond(vec3 p, vec3 r, vec2 look, float down, float roll, float fine) {
  float across = atan(look.y, look.x) * ${f(B.turn / (2 * Math.PI))};
  float i = mod(floor(across), ${f(B.turn)});
  float its = wetHash(vec2(i, 3.0));
  float along = down * mix(${B.long.map(f).join(", ")}, its) + 31.0 * its;
  float j = floor(along);
  vec3 own = vec3(wetHash(vec2(i, j + 17.0)), wetHash(vec2(i + 211.0, j + 59.0)), wetHash(vec2(i + 401.0, j + 103.0)));
  vec2 in2 = vec2(across - floor(across), along - j);
  float side = smoothstep(0.0, ${f(B.side[0])}, min(vUV.x, 1.0 - vUV.x));
  float much = smoothstep(0.0, ${f(B.soft[0])}, mix(${B.wide.map(f).join(", ")}, own.z) * mix(${f(B.slim)}, 1.0, side) - abs(in2.x - 0.5) + (fine - 0.5) * ${f(B.torn)}) * smoothstep(0.0, ${f(B.soft[1])}, min(in2.y, 1.0 - in2.y))
    * smoothstep(${f(B.from)}, 1.0, own.x) * (0.7 + 0.5 * roll) * mix(${f(B.side[1])}, 1.0, side)
    * mix(1.0, ${f(B.feet.more)}, (1.0 - smoothstep(${B.feet.aside.map(f).join(", ")}, abs(vUV.x - 0.5))) * (1.0 - smoothstep(${B.feet.up.map(f).join(", ")}, vUV.y)));
  if (much <= 0.0) return vec3(0.0);
  float way = mix(${B.high.map(f).join(", ")}, fract(own.x * 7.0)) / r.y;
  vec3 up = p + r * way;
  much *= texture2D(${WET_HUNG_SAMPLER}, up.xz * ${f(1 / F.size)}).r * (1.0 - smoothstep(${F.fade.map(f).join(", ")}, way * length(r.xz)));
  if (much <= 0.0) return vec3(0.0);
  up.xz += (own.yz - 0.5) * ${f(2 * B.aside)};
  vec3 c = texture(${NEON_SAMPLER}, up * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)})).rgb;
  c *= c * ${f(F.most)};
  float grey = ${f(B.grey)} * min(c.r, min(c.g, c.b));
  float top = max(c.r, max(c.g, c.b));
  float pick = fract(own.y * 13.0);
  return (pick < ${f(B.near)} ? nearLantern(c - grey) : anyLantern((pick - ${f(B.near)}) * ${f(1 / (1 - B.near))})) * ((top - grey) / (top + ${f(B.half)}) * ${f(B.strong)} * much);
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
