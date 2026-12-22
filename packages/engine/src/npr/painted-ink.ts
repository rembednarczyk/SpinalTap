import { type Camera, Color3, Matrix, Vector3 } from "../babylon";
import type { LightingRig } from "./lighting";

/**
 * The painted ink of the trial look (ADR-0143, `?look=kreska`), compiled into the line-art pass with PAINTED_INK. The
 * same edges as today's line, drawn as a hand would: broad on what is near and a hair far off, pressed and lifted by a
 * slow noise fixed to the world (so it does not crawl as the camera turns), on one side of an edge only, and in the
 * colour of the haze where the haze is thick. Characters, marked in the scene's alpha by INK_MARK, keep a thin line.
 */

/** The define of the pass and of the materials, which mark the characters. */
export const PAINTED_INK = "PAINTED_INK";
/** The alpha the characters write into the scene's target: below `figure` the pass draws the thin line. */
export const INK_MARK = { alpha: 0.5, figure: 0.75 } as const;

/** The mark in the toon shader: the characters are what has a fill light of its own. */
export const INK_MARK_GLSL = /* glsl */ `#elif defined(PAINTED_INK)
  gl_FragColor = vec4(color, fill > 0.0 ? ${INK_MARK.alpha.toFixed(1)} : 1.0);
`;

/** Weights in pixels of a 720-line picture; the pass scales them with the render height. */
export const INK = {
  /** Weight times distance (px·m): 2 px at 22 m, 1 px at 44 m. */
  reach: 44,
  hair: 0.55,
  broad: 3.6,
  /** On a character, at any distance. */
  figure: 0.9,
  /** The noise's factor on the weight, lifted to pressed, and its grain (cells per metre). */
  press: [0.6, 1.45],
  grain: 0.8,
  /** A crease within a surface against a silhouette. */
  crease: 0.85,
  /** A line is at most this share of what it goes round: a lantern, a post or a cable keeps its own colour. */
  share: 0.2,
  /** The least a surface counts as turned to the eye: under it even the edge of a far roof would lose its line. */
  slant: 0.15,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

export const PAINTED_INK_GLSL = /* glsl */ `
/** The eye, and the world ray of a pixel at view depth 1: middle + across * x + up * y, x and y in -1..1. */
uniform vec3 inkEye;
uniform vec3 inkMiddle;
uniform vec3 inkAcross;
uniform vec3 inkUp;
/** A direction fixed in the world, in view space: which of a crease's two faces carries the line. */
uniform vec3 inkSide;
uniform vec3 airColor;
uniform float airDensity;

float inkHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float inkNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(inkHash(i), inkHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(inkHash(i + vec3(0.0, 1.0, 0.0)), inkHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(inkHash(i + vec3(0.0, 0.0, 1.0)), inkHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(inkHash(i + vec3(0.0, 1.0, 1.0)), inkHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}

/** The line's weight (px at 720) d metres away; press 0..1 is the hand's, figure 1 on a character. */
float inkWeight(float d, float press, float figure) {
  float w = clamp(${f(INK.reach)} / max(d, 0.1), ${f(INK.hair)}, ${f(INK.broad)});
  // Far off the grain would be finer than the line: an even hand there.
  float hand = mix(press, 0.5, smoothstep(40.0, 110.0, d));
  return mix(w * mix(${f(INK.press[0])}, ${f(INK.press[1])}, smoothstep(0.25, 0.75, hand)), ${f(INK.figure)}, figure);
}

/** How much of the ring r (1, 2, ...) a line of weight w covers: the last ring in part, so the weight moves smoothly. */
float inkRing(float w, float r) {
  return clamp(w - (r - 1.0), 0.0, 1.0);
}

/** How deep the picture falls away behind this pixel along one axis (a and b the depths either side, 0 the sky): 0 on any plane. */
float inkDrop(float d, float a, float b) {
  return max(2.0 - (a > 0.0 ? d / a : 0.0) - (b > 0.0 ? d / b : 0.0), 0.0);
}

/**
 * 1 where the thing under a line falls away on its other side too, on being the depth one step in and across the depth
 * ${f(1 / INK.share - 1)} steps in: narrower than so many lines, it takes no broad one. The surface's own slant does not count.
 */
float inkNarrow(float d, float on, float across, float edge) {
  if (on <= 0.0 || across <= 0.0) return 1.0;
  float level = 1.0 + ${f(1 / INK.share - 1)} * (d / on - 1.0);
  return step(edge * 2.0, level - d / across);
}

/** The haze between the eye and d metres, as the toon shader's. */
float inkAir(float d) {
  return clamp(1.0 - exp(-pow(d * airDensity, 2.0)), 0.0, 1.0);
}
`;

/** The pass's own loop over the rings, in place of today's four taps: x the line, y how crowded it is round the pixel. */
export const PAINTED_LINE_GLSL = /* glsl */ `
vec2 paintedLine(vec3 n, float d, float facing, float weight, float stepPx) {
  float line = 0.0;
  float crowd = 0.0;
  float k0 = dot(n, inkSide);
  // A step is a silhouette from 12 cm up, and more far off, counted square to the surface: along the ground a small one is
  // a long one in depth. On what lies flat from 30 cm up, over the road markings (13 cm, counted on both sides of a stripe).
  float flat1 = smoothstep(0.7, 0.85, k0);
  float edge = mix(max(0.014, 0.12 / d), max(0.03, 0.3 / d), flat1) / max(facing, ${f(INK.slant)});
  float whole = edge * mix(2.0, 1.3, flat1);
  for (int i = 0; i < 4; i++) {
    float r = float(i) + 1.0;
    float cover = inkRing(weight, r);
    if (cover <= 0.0) break;
    float creased = inkRing(weight * ${f(INK.crease)}, r);
    vec2 o = texel * stepPx * r;
    float hits = 0.0;
    for (int axis = 0; axis < 2; axis++) {
      vec2 a = axis == 0 ? vec2(o.x, 0.0) : vec2(0.0, o.y);
      float da = depthAt(vUV + a);
      float db = depthAt(vUV - a);
      float s = smoothstep(edge, whole, inkDrop(d, da, db));
      if (s > 0.0) {
        bool over = da <= 0.0 || (db > 0.0 && da > db);
        vec2 away = over ? a : -a;
        // A crack one pixel wide between two pieces of ground is no edge.
        s *= smoothstep(edge, whole, inkDrop(d, depthAt(vUV + away * (r + 1.0) / r), d));
        if (i > 0) s *= 1.0 - inkNarrow(d, over ? db : da, depthAt(vUV - away * ${f(1 / INK.share - 1)}), edge);
      }
      line = max(line, s * cover);
      hits += s * (step(d * 1.01, da) + step(d * 1.01, db) + step(da, 0.0) + step(db, 0.0));
      for (int side = 0; side < 2; side++) {
        float dn = side == 0 ? da : db;
        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        if (abs(dn - d) > 0.06 * d + 0.05) continue;
        vec3 m = normalAt(side == 0 ? vUV + a : vUV - a);
        float c = smoothstep(lineParams.z, lineParams.z * 1.6, 1.0 - dot(n, m)) * step(k0, dot(m, inkSide));
        // A sliver of a ledge, one pixel here and none beside, would be a row of dashes: a face takes its line as it widens to four.
        if (c > 0.0) {
          vec2 out1 = (side == 0 ? a : -a) / r;
          float wide = 0.0;
          for (int k = 1; k < 4; k++) wide += smoothstep(lineParams.z, lineParams.z * 1.6, 1.0 - dot(n, normalAt(vUV + out1 * (r + float(k)))));
          c *= wide / 3.0;
        }
        line = max(line, c * creased);
        hits += c;
      }
    }
    if (i == 0) crowd = hits;
  }
  return vec2(line, crowd);
}

/** The painted pixel: ink of the haze's colour over the shaded scene. */
vec3 paintedInk(vec3 shaded, float alpha, vec3 n, float d) {
  float figure = 1.0 - step(${f(INK_MARK.figure)}, alpha);
  vec2 at = vUV * 2.0 - 1.0;
  vec3 p = inkEye + (inkMiddle + inkAcross * at.x + inkUp * at.y) * d;
  float weight = inkWeight(d, inkNoise(p * ${f(INK.grain)}), figure);
  // The eye's ray in the picture's own axes, against the surface.
  vec3 right = normalize(inkAcross);
  vec3 up = normalize(inkUp);
  vec3 ray = normalize(inkMiddle + inkAcross * at.x + inkUp * at.y);
  float facing = abs(dot(n, vec3(dot(ray, right), dot(ray, up), dot(ray, cross(right, up)))));
  vec2 l = paintedLine(n, d, facing, weight, lineParams.x);
  // Lines on every side of a pixel (cables, far street furniture) would run together into a blot.
  float line = l.x * mix(1.0, 0.45, smoothstep(1.5, 3.0, l.y) * smoothstep(4.0, 16.0, d) * (1.0 - figure));
  line *= mix(1.0, 0.6, smoothstep(70.0, 260.0, d));
  vec3 ink = mix(inkColor * shaded + inkColor * 0.15, airColor, inkAir(d));
  return mix(shaded, ink, line * inkStrength);
}
`;

/** The uniforms of `PAINTED_INK_GLSL`. */
export const PAINTED_INK_UNIFORMS = ["inkEye", "inkMiddle", "inkAcross", "inkUp", "inkSide", "airColor", "airDensity"] as const;

/** The world direction whose side of a crease is left clean: tops and what faces north-east. */
const SIDE = new Vector3(0.33, 0.87, 0.37).normalize();

/** What of a Babylon effect the ink sets. */
interface InkEffect {
  setVector3(name: string, value: Vector3): unknown;
  setColor3(name: string, value: Color3): unknown;
  setFloat(name: string, value: number): unknown;
}

/** Hands the pass the camera's rays and the haze, once a frame. */
export class PaintedInk {
  private readonly toWorld = new Matrix();
  private readonly view = new Vector3();
  private readonly out = new Vector3();

  constructor(
    private readonly camera: Camera,
    private readonly rig: () => LightingRig,
  ) {}

  apply(effect: InkEffect): void {
    this.camera.getViewMatrix().invertToRef(this.toWorld);
    const p = this.camera.getProjectionMatrix().m;
    const [w, h] = [p[0] ?? 1, p[5] ?? 1];
    // A pixel's view ray at depth 1 is linear in x and y, whatever the field of view; a shifted lens moves its middle.
    const ray = (x: number, y: number, name: string): void => {
      Vector3.TransformNormalToRef(this.view.set(x / w, y / h, 0), this.toWorld, this.out);
      effect.setVector3(name, this.out);
    };
    ray(1, 0, "inkAcross");
    ray(0, 1, "inkUp");
    Vector3.TransformNormalToRef(this.view.set(-(p[8] ?? 0) / w, -(p[9] ?? 0) / h, 1), this.toWorld, this.out);
    effect.setVector3("inkMiddle", this.out);
    effect.setVector3("inkEye", this.toWorld.getTranslation());
    Vector3.TransformNormalToRef(SIDE, this.camera.getViewMatrix(), this.out);
    effect.setVector3("inkSide", this.out);
    const rig = this.rig();
    effect.setColor3("airColor", Color3.FromHexString(rig.fogColor));
    effect.setFloat("airDensity", rig.fogDensity);
  }
}
