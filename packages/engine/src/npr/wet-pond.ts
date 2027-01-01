import { SEEN } from "./film-curve";
import { POND } from "./koi-pond";

/** Neon Koi's aquarium in the wet street (ADR-0143), a part of the pass that mirrors it (`wet-mirror.ts`): which of what is mirrored is the aquarium's, and how bright. */

const { x, y, z, panes, gives, pale, carp } = POND.street;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const middle = ([a, b]: readonly [number, number]): string => f((a + b) / 2);
const half = ([a, b]: readonly [number, number]): string => f((b - a) / 2);

/** Needs nothing. `pondOn`: how much of `c` the street mirrors at `at` is the water in the windows, what is turquoise there and not the lantern before them. */
export const WET_POND_GLSL = /* glsl */ `
float pondOn(vec3 at, vec3 c) {
  vec2 off = abs(at.xy - vec2(${middle(x)}, ${middle(y)})) - vec2(${half(x)}, ${half(y)});
  float on = step(max(off.x, off.y), 0.0) * step(abs(at.z - ${f(z)}), 0.8);
  return on * smoothstep(0.2, 0.6, 1.0 - c.r / max(min(c.g, c.b), 0.0001));
}
/** Is this place in the face of one of the windows? The carp are there, which are not turquoise; a lantern, a bench or a passer-by stands before it. */
float pondIn(vec3 at) {
  float on = ${panes.map((p) => `step(abs(at.x - ${middle(p)}), ${half(p)})`).join(" + ")};
  return on * step(abs(at.y - ${middle(y)}), ${half(y)}) * step(abs(at.z - ${f(z)}), 0.3);
}
/** How much of c at this place is the aquarium's: its water, and its water and carp. */
vec2 pondAt(vec3 at, vec3 c) { float on = pondOn(at, c); return vec2(on, max(on, pondIn(at))); }
/** What the street gives of what it sees, pond = the aquarium's in it. One strength for both: the water alone made brighter left the carp as dark holes in it. */
vec3 pondGives(vec3 seen, vec2 pond, float water) {
  vec3 c = mix(seen, vec3(dot(seen, vec3(${SEEN.map(f).join(", ")}))), ${f(pale)} * pond.x) * mix(1.0, mix(${f(gives.stone)}, ${f(gives.water)}, water), pond.y);
  return c * mix(vec3(1.0), mix(vec3(${carp.stone.map(f).join(", ")}), vec3(${carp.water.map(f).join(", ")}), water), pond.y - pond.x);
}
`;
