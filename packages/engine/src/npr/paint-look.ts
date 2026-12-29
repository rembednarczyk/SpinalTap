import { Color3 } from "../babylon";
import { FILM, FILM_GLSL } from "./film-curve";
import { CABLE, PERSON_FLAG } from "./paint-flags";
import { INK_READ } from "./painted-ink";
import type { RenderQuality } from "./quality";
import { WALL_PAINT } from "./wall-paint";

/**
 * The paint of the trial look (ADR-0143 P1d-1, `?look=farba`): the vision's gouache, a Kuwahara filter. Round each pixel lie
 * eight sectors; the pixel takes the mean of the calmest ones, so a surface runs together into dabs and an edge stays an
 * edge. The ink goes over it afterwards and stays sharp; a line finer than the brush stays on it. The scene's alpha says what is painted (`INK_MARK`): the
 * characters, their weapons, the signs and the lights are not, and do not run into what is.
 */

/**
 * The marks for the brush alone, all over `INK_READ.world`: to the ink they are the world, as they were. `clean` nothing is
 * painted (the characters' outlines, the letters, the cables), `thin` a little (the panes with their rooms and frames, the far
 * towers with their windows, as in the vision, and the joints of the paving, which the brush beside them passes over); the world is 1. A pixel half outline and half wall lies between `clean` and
 * the world, and stays clean: hence `thin` under them both. Under `thin` lie the ink's own marks, and nothing of theirs is painted.
 */
export const PAINT_MARK = { clean: 253 / 255, thin: 252 / 255 } as const;
/** Alpha the thin paint starts and ends at, and that the full one starts at: half a step of the target round the marks. */
export const PAINT_READ = { thin: [251.5 / 255, 252.5 / 255], full: 254.5 / 255 } as const;
if (PAINT_MARK.thin <= INK_READ.world) throw new Error("a pane would read as a character to the ink");

export const PAINT = {
  /** Eighths of a turn: one sector each. */
  sectors: 8,
  /** The filter per quality: samples in a sector, and the radius in pixels of a picture of the vision's scale (`paintScale`). */
  tiers: {
    high: { taps: 6, radius: 3.4 },
    medium: { taps: 4, radius: 2.6 },
    low: { taps: 2, radius: 2.6 },
  },
  /** How much of the paint a thin place takes, and the radius left where there is next to none of it. */
  thin: 0.25,
  least: 0.6,
  /** Metres from which the radius falls, to which, and what is left of it there. */
  far: [60, 300, 0.62],
  /**
   * How sharply a sector is dropped for its spread. The vision's is 1800 in tone-mapped linear light. The scene here holds
   * the screen's own values, which move 3.96 times as fast at the brightness of the vision's pictures, and is 2.4 times as
   * dark as they are, so the same difference to the eye is that much smaller: 1800 / 3.96² * 2.4².
   */
  edge: 660,
  /**
   * From the one brightness to the other the spread counts by the square of what is missing to the second: the eye sees a
   * step by its share of the light, and the dusk's shadows on the ground would melt where the vision's keep their edge.
   */
  dim: [0.03, 0.2],
  /**
   * A pixel that differs from both sides of it by this share of the light, from and to, is a line finer than the brush: a
   * cornice's edge, a bar of a window, a rail. The vision draws its lines after the paint; the game's thin ledges are there before it.
   */
  line: [0.12, 0.25],
  /**
   * A line goes on along itself, a speck ends all round: where the least of the four differences, on both its sides, is this share of the
   * greatest, from and to, it is a crumb of the plaster's grain, and the brush takes it. Low looks at a sector in too few
   * places to tell the two apart, and keeps both.
   */
  speck: [0.88, 0.94],
} as const satisfies { sectors: number; tiers: Record<RenderQuality, { taps: number; radius: number }>; thin: number; least: number; far: readonly number[]; edge: number; dim: readonly number[]; line: readonly number[]; speck: readonly number[] };

/** 1 for the paint of a cable. */
export const CABLE_GLSL = /* glsl */ `step(length(vColor.rgb - vec3(${Color3.FromHexString(CABLE.color).asArray().map((x) => x.toFixed(5)).join(", ")})), ${CABLE.near})`;

/** The define of the materials of what somebody holds (`ToonPreset.held`). */
export const UNPAINTED = "UNPAINTED";

/** At the end of the toon shader, over the ink's marks: what the brush goes over lightly, and what it leaves. */
export const PAINT_MARKS_GLSL = /* glsl */ `#if defined(PAINTED_INK) && defined(FACADE)
  // A pane with its frame and the room behind it: the brush goes over them lightly.
  if (mural) gl_FragColor.a = min(gl_FragColor.a, ${PAINT_MARK.clean.toFixed(5)});
  if (glass.a > 0.5 && gl_FragColor.a >= 1.0) gl_FragColor.a = ${PAINT_MARK.thin.toFixed(5)};
#endif
#if defined(PAINTED_INK) && defined(PAINTED)
  // The joints of the paving and of a rusticated wall lie on the paint.
  if (drawnLine > ${WALL_PAINT.line} && gl_FragColor.a >= 1.0) gl_FragColor.a = ${PAINT_MARK.thin.toFixed(5)};
#endif
#if defined(PAINTED_INK) && defined(VERTEXCOLOR)
  // A cable over the street, thinner than the brush, which would break it into dashes.
  if (${CABLE_GLSL} > 0.5) gl_FragColor.a = min(gl_FragColor.a, ${PAINT_MARK.clean.toFixed(5)});
#endif
#if defined(PAINTED_INK) && defined(VERTEXCOLOR) && defined(DRESS_FLAGS)
  // The still people on the benches and at the tables are people.
  if (abs(vColor.a - ${PERSON_FLAG}) < 0.015) gl_FragColor.a = min(gl_FragColor.a, ${PAINT_MARK.clean.toFixed(5)});
#endif
#ifdef UNPAINTED
  gl_FragColor.a = min(gl_FragColor.a, ${PAINT_MARK.clean.toFixed(5)});
#endif
`;

/** The vision's scale of the brush: 1.4 at 1280 x 720, by the narrow side when the picture stands upright. */
export const paintScale = (width: number, height: number): number => Math.max(0.55, (Math.min(width, height * 1.4) / 720) * (height > width ? 0.95 : 1));

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5))));

/** Near black a step of the target is no line. */
const LINE_DARK = "0.02";

/** Where a sector's samples lie, in radii, for the first of the sectors: the vision's, spread evenly over the area. */
export const paintTaps = (taps: number): readonly (readonly [number, number])[] =>
  Array.from({ length: taps }, (_, i) => {
    const turn = (((i % 2) * 0.5 - 0.25 + 0.12 * (i % 3)) * Math.PI) / 4;
    const r = Math.sqrt((i + 1) / taps);
    return [Math.cos(turn) * r, Math.sin(turn) * r] as const;
  });

export interface PaintProgram {
  readonly quality: RenderQuality;
  /** The line art's depth, for the paint far off; Low has none. */
  readonly depth: boolean;
  /** The ink comes after the paint and reads the marks; without it they end here and the picture is solid. */
  readonly keepMarks: boolean;
}

/** The pass: scene in, the painted and graded scene out. */
export const paintFragment = ({ quality, depth, keepMarks }: PaintProgram): string => /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
${depth ? "uniform sampler2D depthSampler;\n" : ""}/** xy: the brush's radius in the picture, z: how much of the paint there is. */
uniform vec3 paint;
${FILM_GLSL}
/** How much of the paint a mark takes: all of it 1, a thin place ${f(PAINT.thin)}, none 0. */
float brushed(float mark) {
  if (mark >= ${PAINT_READ.full.toFixed(5)}) return 1.0;
  return mark >= ${PAINT_READ.thin[0].toFixed(5)} && mark < ${PAINT_READ.thin[1].toFixed(5)} ? ${f(PAINT.thin)} : 0.0;
}

/** The dab a pixel lies in, much = how much of it the pixel takes. */
vec3 painted(vec3 own, float much) {
  vec2 reach = paint.xy * mix(${f(PAINT.least)}, 1.0, much);
${
  depth
    ? `  float d = texture2D(depthSampler, vUV).r;
  reach *= d > 0.0 ? mix(1.0, ${f(PAINT.far[2])}, smoothstep(${f(PAINT.far[0])}, ${f(PAINT.far[1])}, d)) : ${f(PAINT.far[2])};
  filmFar = d > 0.0 ? smoothstep(${f(FILM.shadow.far[0])}, ${f(FILM.shadow.far[1])}, d) : 1.0;
`
    : ""
}  vec3 sum = vec3(0.0);
  float all = 0.0;
  vec2 turn = vec2(1.0, 0.0);
  // How bright the sectors are without the pixel itself: the first half turn of them and the ones across from these.
  vec4 here = vec4(0.0);
  vec4 across = vec4(0.0);
  float mine = (own.r + own.g + own.b) / 3.0;
  for (int k = 0; k < ${PAINT.sectors}; k++) {
    vec3 m = own;
    vec3 s = own * own;
    float n = 1.0;
    vec4 t = vec4(0.0);
    float on = 0.0;
${paintTaps(PAINT.tiers[quality].taps)
  .map(
    ([x, y]) => `    t = texture2D(textureSampler, vUV + vec2(${f(x)} * turn.x - ${f(y)} * turn.y, ${f(x)} * turn.y + ${f(y)} * turn.x) * reach);
    on = step(much, brushed(t.a));
    m += t.rgb * on;
    s += t.rgb * t.rgb * on;
    n += on;
`,
  )
  .join("")}    float side = n > 1.0 ? ((m.r + m.g + m.b) / 3.0 - mine) / (n - 1.0) : mine;
    if (k < ${PAINT.sectors / 2}) here = vec4(here.yzw, side);
    else across = vec4(across.yzw, side);
    m /= n;
    s = abs(s / n - m * m);
    float dim = ${f(PAINT.dim[1])} / clamp((m.r + m.g + m.b) / 3.0, ${PAINT.dim.map(f).join(", ")});
    float w = max(1.0 / (1.0 + pow(${f(PAINT.edge)} * dim * dim * (s.r + s.g + s.b), 3.0)), 0.000001);
    sum += m * w;
    all += w;
    turn = vec2(turn.x - turn.y, turn.x + turn.y) * 0.70710678;
  }
  // A line darker than both its sides, or brighter, stays on the paint.
  vec4 low = 1.0 - (mine + ${LINE_DARK}) / (min(here, across) + ${LINE_DARK});
  vec4 high = 1.0 - (max(here, across) + ${LINE_DARK}) / (mine + ${LINE_DARK});
  vec4 line = max(low, high);
  float most = max(max(line.x, line.y), max(line.z, line.w));
  float kept = smoothstep(${PAINT.line.map(f).join(", ")}, most);
${quality === "low" ? "" : `  // The way it goes on, taken on both its sides, so that a crumb of two pixels, which has one beside it, is still a crumb.
  vec4 on = 0.5 * (line + max(1.0 - (mine + ${LINE_DARK}) / (max(here, across) + ${LINE_DARK}), 1.0 - (min(here, across) + ${LINE_DARK}) / (mine + ${LINE_DARK})));
  kept *= 1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, min(min(on.x, on.y), min(on.z, on.w)) / max(most, 0.001));
`}  much *= 1.0 - kept;
  return mix(own, sum / all, much);
}

void main(void) {
  vec4 base = texture2D(textureSampler, vUV);
  vec3 color = base.rgb;
  float much = brushed(base.a);
  if (much > 0.0 && paint.z > 0.0) color = mix(color, film(painted(color, much), filmRim(vUV)), paint.z);
  gl_FragColor = vec4(color, ${keepMarks ? "base.a" : "1.0"});
}
`;
