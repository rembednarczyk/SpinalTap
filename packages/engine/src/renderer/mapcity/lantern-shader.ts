import { LANTERN } from "./lantern-lines";
import { LANTERN_SEED } from "./sign-plan";

/**
 * How the sign shader draws a lantern's glass (`lantern.ts`, ADR-0143 P3b-3), as the sketch of the look has it: a heart
 * pale and warm a little over its middle, its own colour towards its top and foot, and a frame round every pane where the
 * dark body shows, itself faintly of that colour. Farther off it has no frame and from afar no heart, one even light a
 * little dimmer on the panes seen aslant. It is held as the curtains' rods are (`ROD_LOOK`): never under two pixels wide
 * and as much dimmer as it is larger, so nothing of it flashes as the eye moves.
 */
export const LANTERN_LOOK = {
  /** The least pixels it is wide, a pixel's width a metre away as in `ROD_LOOK`. */
  least: 2,
  pixel: 0.0014,
  /** How far its glass is drawn before its body, towards the eye: this much, and this share of the distance (m). Less, and from 12 m on the body comes through it in black shreds. */
  lift: [0.004, 0.0015],
  /** The frame: from where to where across a pane it begins, of its width; a pixel spreads it by its own. */
  frame: [0.045, 0.075],
  /** The frame's own light at night, of the lantern's colour. */
  rim: 0.12,
  /** From where to where (m) its frame goes over to light, a dark line there a pixel wide that would flash: how bright its panes are then. */
  frameless: [11, 22],
  even: 0.92,
  /** A pane seen aslant is this much of one seen straight, so its corners still tell without the frame. */
  aslant: 0.72,
  /** From where to where (m) its heart goes over to one light all over the pane, this far to the heart's own. */
  flat: [18, 35],
  mean: 0.5,
  /** Its light: the heart's share of cream and its strength, its colour's at the top and the foot. */
  cream: [1, 0.949, 0.863],
  white: 0.38,
  heart: 1.2,
  edge: 0.5,
  /** Vermilion, the one colour with little green and less blue, would go coral in cream: this share of the cream, and its own edge. */
  ember: { green: 0.4, blue: 0.2, white: 0.65, edge: 0.72 },
  /** By day the glass of a lamp that is out, of its light at night; how much brighter its middle is than its edge. */
  day: 0.8,
  noon: 0.55,
  /** And so much brighter yet turquoise and violet, with more blue than red: against a grey sky their glass was dark. */
  cool: 0.62,
} as const;

const L = LANTERN_LOOK;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const past = ([from, to]: readonly [number, number], dist: string): string => `smoothstep(${f(from)}, ${f(to)}, ${dist})`;
const is = (seed: number): string => `uv2.x > ${f(seed - 0.5)} && uv2.x < ${f(seed + 0.5)}`;

/** In the vertex stage's branch of the tubes: `vPane` is a pixel's share of the lantern's width, 0 on any other sign, `vSwell` how many times its own size it is drawn. */
export const LANTERN_VERTEX = /* glsl */ `if (${is(LANTERN_SEED.pane)} || ${is(LANTERN_SEED.flat)}) {
      float dist = length(cameraPosition - position);
      vPane = dist * ${f(L.pixel)} / ${f(LANTERN.wide)};
      vSwell = max(1.0, vPane * ${f(L.least)});
      vec2 at = uv * 2.0 - 1.0;
      vec3 half3 = vec3(${f(LANTERN.wide / 2)}, ${f(LANTERN.high / 2)}, ${f(LANTERN.wide / 2)});
      if (uv2.x > ${f(LANTERN_SEED.flat - 0.5)}) {
        // A phone's: one quad, all its corners at the middle, turned to the eye.
        vec2 to = normalize(cameraPosition.xz - position.xz + 0.0001);
        vWorld += (vec3(-to.y, 0.0, to.x) * at.x + vec3(0.0, 1.0, 0.0) * at.y) * half3 * vSwell;
      } else {
        // A pane: out from the lantern's middle, the foot straight down.
        vec3 out3 = normal + (vec3(-normal.z, 0.0, normal.x) * at.x + vec3(0.0, 1.0, 0.0) * at.y) * (1.0 - abs(normal.y));
        vWorld += out3 * half3 * (vSwell - 1.0) + (cameraPosition - position) / dist * (${f(L.lift[0])} + dist * ${f(L.lift[1])});
      }
    }`;

/** Its colour and how much of it there is at a point of a pane; `px` a pixel's share of the pane, `facing` 1 where it looks straight at the eye, `lamp` 1 at night and 0 by day. */
export const LANTERN_GLSL = /* glsl */ `
vec4 lanternGlass(vec3 hue, vec2 uv, float px, float facing, float lamp) {
  float dist = px * ${f(LANTERN.wide / L.pixel)};
  float bare = ${past(L.frameless, "dist")};
  float ember = step(hue.g, ${f(L.ember.green)}) * step(hue.b, ${f(L.ember.blue)});
  vec2 e = min(uv, 1.0 - uv);
  float glass = smoothstep(${f(L.frame[0])} - px, ${f(L.frame[1])} + px, min(e.x, e.y));
  glass = mix(glass, ${f(L.even)}, bare) * mix(1.0, mix(${f(L.aslant)}, 1.0, smoothstep(0.2, 0.9, facing)), bare);
  float belt = 0.5 + 0.5 * (1.0 - smoothstep(0.1, 1.0, abs(uv.y * 2.0 - 1.0)));
  float heart = belt * belt * (1.0 - 0.4 * smoothstep(0.1, 0.5, length(uv - vec2(0.5, 0.42))));
  heart = mix(heart, ${f(L.mean)}, ${past(L.flat, "dist")});
  vec3 own = hue * mix(${f(L.edge)}, ${f(L.ember.edge)}, ember) * (1.0 + ${f(L.noon)} * heart * (1.0 - lamp)) * (1.0 + ${f(L.cool)} * (1.0 - step(hue.b, hue.r)) * (1.0 - lamp));
  vec3 lit = mix(own, mix(hue, ${vec3(L.cream)}, ${f(L.white)} * mix(1.0, ${f(L.ember.white)}, ember)) * ${f(L.heart)}, heart * lamp);
  return vec4(mix(hue * ${f(L.rim)} * lamp, lit, glass), mix(${f(L.day)}, 1.0, lamp));
}
`;
