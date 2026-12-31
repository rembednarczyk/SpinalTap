import { INSERT, INSERT_MARK, INSERT_UV } from "./worn-mark";

/**
 * What is drawn on the electronics of a front of 2077 (`facade2077/inserts.ts`, ADR-0143 P3a-3): the plate of a service panel with
 * its grille, its small dark display and three diodes; a conduit's channel with a flap to a storey and one window onto its cables;
 * a sensor's lens. No letters and no signs of a maker. Its light stands still.
 */
export const WALL_INSERTS = {
  /** A plate's edge to the light and from it, its seam, a screw. */
  edge: [1.45, 0.55],
  seam: 0.25,
  /** How light a flap of the channel is over its rails. */
  flap: 1.45,
  /** How light the house's metal is here over its own, by night and by day, and how much of its hue it keeps under the neons. */
  metal: [1.25, 2.2],
  own: 0.7,
  diodes: ["#39ff8a", "#ffb84a", "#ff5a6a"],
  screen: "#123238",
  graph: "#4fb8b0",
  /** The cables behind the window. */
  cables: ["#c23a6a", "#2f8fa8", "#c9a23a", "#8a8fa0", "#7a4ac0"],
  lens: "#10202c",
  glint: "#8fd8ff",
  /** From how many pixels to a centimetre the small things are drawn. */
  sight: [0.25, 0.7],
  /** The cables' one tone from afar, and by the same measure from where to where their own colours come in. */
  bundle: "#5f6a88",
  near: [0.45, 0.8],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const screen = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const I = WALL_INSERTS;
const { panel: P, channel: C, sensor: S } = INSERT;

const PLATE_GLSL = /* glsl */ `
/** A light of the electronics here: its colour, and how much of it. */
vec4 wearGlow = vec4(0.0);

float insertIn(vec2 p, vec2 at, vec2 half2, float s) {
  vec2 e = half2 - abs(p - at);
  return smoothstep(-s, s, min(e.x, e.y));
}

/** A plate's own light: its edge bright over and dark under, and a seam a hand in from it. */
float insertPlate(vec2 p, vec2 hs, float wide, float s) {
  vec2 e = hs - abs(p);
  float rim = 1.0 - smoothstep(-s, s, min(e.x, e.y) - wide);
  float k = e.y < e.x ? (p.y > 0.0 ? ${f(I.edge[0])} : ${f(I.edge[1])}) : 1.12;
  float seam = (1.0 - smoothstep(0.004 - s, 0.004 + s, abs(min(e.x, e.y) - wide)));
  return mix(mix(1.0, k, rim), ${f(I.seam)}, seam);
}
`;

/** `lite`: the define of a phone, whose walls have none but the panel painted upright on them. */
export const wallInsertsGlsl = (lite: string): string => /* glsl */ `${PLATE_GLSL}
/** The electronics at q (their own metres), \`more\` which of them; tone = what is left of the metal's light, own = a colour of its own (its weight in w). */
void wearInsert(vec2 q, float more, float storey, float night, float px, out float tone, out vec4 own) {
  vec2 p = vec2(mod(q.x, ${f(INSERT_UV.step)}) - ${f(INSERT_UV.step / 2)}, q.y - ${f(INSERT_UV.high)});
  bool wide = p.y > ${f(INSERT_UV.wide / 2)};
  if (wide) p.y -= ${f(INSERT_UV.wide)};
  float s = 0.6 * px;
  float seen = smoothstep(${two(I.sight)}, 0.01 / px);
  own = vec4(0.0);
#ifndef ${lite}
  if (more < ${f(INSERT_MARK.panel + 0.5)} && wide) {
    // The other plate, laid across: a round fan behind its grating, a tall display with a line on it, two diodes over a row of plugs.
    tone = insertPlate(p, vec2(${f(P.high)}, ${f(P.half)}), 0.022, s);
    float r = length(p - vec2(-0.13, 0.0));
    float ring = 1.0 - smoothstep(0.128 - s, 0.128 + s, r);
    float cut = mix(0.62, fract(r / 0.028) < 0.55 ? 0.2 : 1.05, seen * step(0.03, r));
    vec2 bar = abs(p - vec2(-0.13, 0.0));
    cut = mix(cut, 1.3, seen * step(min(bar.x, bar.y), 0.007));
    tone = mix(tone, cut, ring);
    tone = mix(tone, 0.45, (1.0 - smoothstep(0.004 - s, 0.004 + s, abs(r - 0.138))));
    tone = mix(tone, 0.3, insertIn(p, vec2(0.105, 0.035), vec2(0.07, 0.115), s));
    float pane = insertIn(p, vec2(0.105, 0.035), vec2(0.056, 0.1), s);
    float wave = abs(p.y - 0.035 - 0.035 * sin(p.x * 95.0) * step(0.07, p.x)) - 0.004;
    wearGlow = vec4(mix(${screen(I.screen)}, ${screen(I.graph)}, (1.0 - smoothstep(-s, s, wave)) * seen), pane * mix(0.75, 1.0, night));
    for (int i = 0; i < 2; i++) {
      float d = length(p - vec2(0.225, 0.11 - 0.05 * float(i)));
      tone = mix(tone, 0.25, 1.0 - smoothstep(0.016 - s, 0.016 + s, d));
      wearGlow = mix(wearGlow, vec4(i == 0 ? ${screen(I.diodes[1])} : ${screen(I.diodes[0])}, 1.0), 1.0 - smoothstep(0.011 - s, 0.011 + s, d));
    }
    float plug = abs(fract((p.x - 0.05) / 0.05) - 0.5) * 0.05;
    tone = mix(tone, 0.28, insertIn(vec2(plug, p.y), vec2(0.0, -0.135), vec2(0.014, 0.018), s) * step(0.05, p.x) * step(p.x, 0.25) * seen);
    return;
  }
#endif
  if (more < ${f(INSERT_MARK.panel + 0.5)}) {
    tone = insertPlate(p, vec2(${f(P.half)}, ${f(P.high)}), 0.022, s);
    // The grille: slots under small hoods.
    float grille = insertIn(p, vec2(0.0, 0.115), vec2(0.145, 0.13), s);
    float slot = fract(p.y / 0.0325);
    float cut = mix(0.62, slot < 0.55 ? 0.2 : slot < 0.72 ? 1.5 : 0.95, seen);
    tone = mix(tone, cut, grille);
    // The display.
    float bezel = insertIn(p, vec2(-0.055, -0.135), vec2(0.095, 0.07), s);
    float pane = insertIn(p, vec2(-0.055, -0.135), vec2(0.08, 0.055), s);
    tone = mix(tone, 0.3, bezel);
    float bar = floor((p.x + 0.135) / 0.02);
    float graph = step(fract((p.x + 0.135) / 0.02), 0.6) * step(p.y, -0.175 + 0.075 * fract(sin(bar * 12.99 + floor(q.x / ${f(INSERT_UV.step)}) * 7.0) * 437.5)) * step(-0.178, p.y) * seen;
    wearGlow = vec4(mix(${screen(I.screen)}, ${screen(I.graph)}, graph), pane * mix(0.75, 1.0, night));
    for (int i = 0; i < 3; i++) {
      float d = length(p - vec2(0.075 + 0.037 * float(i), -0.095));
      vec3 c = i == 0 ? ${screen(I.diodes[0])} : i == 1 ? ${screen(I.diodes[1])} : ${screen(I.diodes[2])};
      tone = mix(tone, 0.25, 1.0 - smoothstep(0.015 - s, 0.015 + s, d));
      float on = 1.0 - smoothstep(0.01 - s, 0.01 + s, d);
      wearGlow = mix(wearGlow, vec4(c, 1.0), on);
    }
    // A blank label and four screws.
    tone = mix(tone, 1.35, insertIn(p, vec2(0.112, -0.17), vec2(0.045, 0.022), s));
    float screw = length(abs(p) - vec2(${f(P.half - 0.04)}, ${f(P.high - 0.04)}));
    tone *= 1.0 - 0.65 * seen * (1.0 - smoothstep(0.008 - s, 0.008 + s, screw));
    return;
  }
#ifndef ${lite}
  if (more < ${f(INSERT_MARK.channel + 0.5)}) {
    float x = abs(p.x);
    float turn = floor(p.y / max(storey, 1.0));
    float y = p.y - turn * storey;
    // Two rails with a groove between them.
    tone = p.x < 0.0 ? 1.18 : 0.92;
    tone = mix(tone, ${f(I.seam)}, 1.0 - smoothstep(0.004 - s, 0.004 + s, abs(x - 0.052)));
    tone = mix(tone, 0.5, (1.0 - smoothstep(0.007 - s, 0.007 + s, x)));
    // A flap to a storey.
    // In the length with the window it hangs lower, clear of it.
    vec2 b = vec2(p.x, y - (turn > -0.5 && turn < 0.5 ? 0.3 : 0.62) * storey);
    float flap = insertIn(b, vec2(0.0), vec2(${f(C.half)}, 0.21), s);
    float face = insertPlate(b, vec2(${f(C.half)}, 0.21), 0.012, s) * ${f(I.flap)};
    face = mix(face, 0.35, insertIn(b, vec2(0.0, -0.12), vec2(0.03, 0.011), s));
    face *= 1.0 - 0.6 * seen * (1.0 - smoothstep(0.007 - s, 0.007 + s, length(vec2(x, abs(b.y)) - vec2(0.045, 0.175))));
    tone = mix(tone, face, flap);
    // Its shade on the rails under it.
    tone *= 1.0 - 0.45 * insertIn(b, vec2(0.0, -0.225), vec2(${f(C.half)}, 0.014), s);
    if (p.y > 0.0 && p.y < ${f(C.window + 0.6)}) {
      vec2 w = vec2(p.x, p.y - ${f(C.window)});
      float frame = insertIn(w, vec2(0.0), vec2(${f(C.half)}, 0.3), s);
      float pane = insertIn(w, vec2(0.0), vec2(0.056, 0.275), s);
      tone = mix(tone, insertPlate(w, vec2(${f(C.half)}, 0.3), 0.014, s) * 1.3, frame);
      float k = (w.x + 0.055) / 0.022;
      float i = clamp(floor(k), 0.0, 4.0);
      vec3 c = i < 0.5 ? ${screen(I.cables[0])} : i < 1.5 ? ${screen(I.cables[1])} : i < 2.5 ? ${screen(I.cables[2])} : i < 3.5 ? ${screen(I.cables[3])} : ${screen(I.cables[4])};
      float round2 = abs(fract(k) - 0.5);
      // From across the street the bundle is of one tone: its colours were a row of odd pixels.
      c = mix(${screen(I.bundle)}, c, smoothstep(${two(I.near)}, 0.01 / px));
      c *= mix(0.75, round2 > 0.4 ? 0.15 : fract(k) < 0.38 ? 1.25 : 0.85, seen);
      // A strap round the bundle, and the shade of the window's head.
      c = mix(c, vec3(0.16, 0.17, 0.2), insertIn(w, vec2(0.0, 0.02), vec2(0.06, 0.014), s));
      c *= w.y > 0.235 ? 0.4 : 1.0;
      own = vec4(c, pane);
    }
    return;
  }
  // The sensor's face.
  tone = insertPlate(p, vec2(${f(S.half)}, ${f(S.high)}), 0.01, s) * 1.15;
  float d = length(p - vec2(-0.025, 0.0));
  tone = mix(tone, 1.6, 1.0 - smoothstep(0.044 - s, 0.044 + s, d));
  float lens = 1.0 - smoothstep(0.034 - s, 0.034 + s, d);
  float shine = 1.0 - smoothstep(0.009 - s, 0.009 + s, length(p - vec2(-0.036, 0.013)));
  wearGlow = vec4(mix(${screen(I.lens)}, ${screen(I.glint)}, shine), lens);
  float led = 1.0 - smoothstep(0.008 - s, 0.008 + s, length(p - vec2(0.058, 0.03)));
  wearGlow = mix(wearGlow, vec4(${screen(I.diodes[1])}, 1.0), led);
#else
  tone = 1.0;
#endif
}
`;
