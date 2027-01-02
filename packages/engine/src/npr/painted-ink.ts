import { type Camera, Color3, Matrix, Vector3 } from "../babylon";
import { DUSK_LOOK } from "./dusk-look";
import type { LightingRig } from "./lighting";

/**
 * The painted ink of the trial look (ADR-0143, `?look=kreska`), compiled into the line-art pass with PAINTED_INK. The
 * same edges as today's line, drawn as a hand would: broad on what is near and a hair far off, pressed and lifted by a
 * slow noise fixed to the world (so it does not crawl as the camera turns), on one side of an edge only, and in the
 * colour of the haze where the haze is thick. The scene's alpha says what a pixel is (INK_MARK): the characters keep
 * today's line and its dark ink, and what glows (lanterns, neon tubes, lit panes) takes no ink from its surroundings;
 * its outline lies on the dark next to it. Under the dusk look (P1b) a character's outline before the dark is lit in the
 * district's colour instead: there is no room for a rim of light inside a line on somebody twenty pixels tall.
 */

/** The define of the pass and of the materials, which mark the characters and the lights. */
export const PAINTED_INK = "PAINTED_INK";
/** The alpha the scene's target holds: 1 the world, `figure` a character, `gleam` a gleam on its glasses, which has no line (sheet shading, ADR-0142), `firm` a thing drawn in the characters' line, `glow` a light. */
export const INK_MARK = { figure: 0.875, gleam: 0.83, firm: 0.925, glow: 0 } as const;
/**
 * Reading the marks back. A pixel on an edge holds a mix of two, in halves or in quarters: `QualityTier.msaa` asks for two
 * samples and the driver may give four. The depth and the normals have one sample, so half of every edge lies on such pixels,
 * and read as something else they would fringe it with shreds of ink. The figure's mark is chosen for all mixes to differ:
 * over `world` the bare world; down to `figure` a character's edge before the world; down to `tinge` the world with a
 * quarter of a light in it; below, a light, but for the character's own edge before a light (`mixes`, each give or take its
 * second number). Under `pure` nothing else has a part in the pixel. `firm` reads as a figure in all of its mixes as well;
 * from `person` down a pixel is a character's alone, and from `gleam` down it is a gleam's.
 */
export const INK_READ = {
  world: 0.985,
  person: 0.9,
  figure: 0.8,
  gleam: 0.86,
  tinge: 0.7,
  mixes: [[INK_MARK.figure * 0.75, 0.04], [INK_MARK.figure * 0.5, 0.03], [INK_MARK.figure * 0.25, 0.015]],
  pure: 0.1,
} as const;

/** The mark in the toon shader: the characters are what has a fill light of its own, and in the dusk look the doors and the far monuments go with them. */
export const INK_MARK_GLSL = /* glsl */ `#elif defined(PAINTED_INK)
  float inkGlow = step(0.8, dot(emissiveColor, vec3(1.0)));
#ifdef CITYKIT
  inkGlow = max(inkGlow, step(0.5, selfLitMask * glowLevel));
#endif
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  inkGlow = max(inkGlow, litFlag);
#endif
#ifdef DUSK
  // What has to stay plain in the dark (ADR-0143 P1b) keeps today's firm line too.
  gl_FragColor = vec4(color, inkGlow > 0.5 ? ${INK_MARK.glow.toFixed(1)} : fill > 0.0 ? ${INK_MARK.figure} : duskFirm(kept, dist) > 0.0 ? ${INK_MARK.firm} : 1.0);
#else
  gl_FragColor = vec4(color, inkGlow > 0.5 ? ${INK_MARK.glow.toFixed(1)} : fill > 0.0 ? ${INK_MARK.figure} : 1.0);
#endif
#ifdef SHEET
  if (dot(vNormal, vNormal) < 0.5) gl_FragColor.a = ${INK_MARK.gleam};
#endif
`;

/** Weights in pixels of a 720-line picture; the pass scales them with the render height. */
export const INK = {
  /** Weight times distance (px·m): 2 px at 36 m, 1 px at 72 m. */
  reach: 72,
  hair: 0.8,
  broad: 3.6,
  /** The noise's factor on the weight, lifted to pressed, and its grain (cells per metre). */
  press: [0.6, 1.45],
  grain: 0.8,
  /** A crease within a surface against a silhouette: upright, and along a floor, a cornice or a sill. */
  crease: [1.3, 1.7],
  /** A line is at most this share of what it goes round: a post, a ledge or a cable keeps its own colour. */
  share: 0.2,
  /** The least the ground counts as turned to the eye: under it even the edge of a far roof would lose its line. */
  slant: 0.15,
  /** Up to so many pixels wide the top of a plinth or a sill is the line itself, from so many on the walls by it have it. */
  top: [3, 6],
  /** Metres up to which such a sliver is a line of its own, and from which it is none. */
  sliver: [6, 12],
  /**
   * Metres in depth from pixel to pixel up to which two faces make a corner; more only by as much as one of them itself runs
   * away from the eye (`run`). Past it one stands in front of the other, and the outline is the nearer one's. Between upright
   * faces `flush` is the most: a gutter or a door frame before its wall takes the line on itself, not in shreds on the wall.
   */
  corner: 0.35,
  flush: 0.04,
  run: 1.5,
  /** A face's depth is off its plane, so another one's, from this share of the distance, and from this many metres near. */
  face: [0.005, 0.04],
  /** Metres up to which a character's ink stays dark, and from which it is all the haze's. */
  figure: [40, 75],
  /** A character's cloth over its skin on the sheet shading (ADR-0142): from which drop in depth on the edge has a line (m), to how far off, and how unlike the colours of its two sides are; `lock`: the most that hair stands off the face under it (m, from, to); light hair, from which brightness on, has so much of that line (`over`), or the tips of a white fringe are black teeth. */
  hem: { drop: [0.004, 0.006], to: [2.5, 4], unlike: [0.12, 0.2], lock: [0.05, 0.08], light: [0.35, 0.5], over: 0.3 },
  /** What a line within a character's skin loses on the sheet shading, and from how far off (m). */
  bare: { less: 0.6, from: [2, 2.8] },
  /** What the haze takes of a line's strength where it is thickest. */
  haze: 0.7,
} as const;

/** Rings a line's surface has to go on for: the other way round of `INK.share`. */
const ROOM = Math.round(1 / INK.share);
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
/** The light on a character's outline before the dark, and how much of the dusk there is. */
uniform vec4 inkRim;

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

/** The line's weight (px at 720) d metres away; press 0..1 is the hand's. */
float inkWeight(float d, float press) {
  float w = clamp(${f(INK.reach)} / max(d, 0.1), ${f(INK.hair)}, ${f(INK.broad)});
  // Far off the grain would be finer than the line: an even hand there.
  float hand = mix(press, 0.5, smoothstep(40.0, 110.0, d));
  return w * mix(${f(INK.press[0])}, ${f(INK.press[1])}, smoothstep(0.25, 0.75, hand));
}

/** How much of the ring r (1, 2, ...) a line of weight w covers: the last ring in part, so the weight moves smoothly. */
float inkRing(float w, float r) {
  return clamp(w - (r - 1.0), 0.0, 1.0);
}

/** How deep the picture falls away behind this pixel along one axis (a and b the depths either side, 0 the sky): 0 on any plane. */
float inkDrop(float d, float a, float b) {
  return max(2.0 - (a > 0.0 ? d / a : 0.0) - (b > 0.0 ? d / b : 0.0), 0.0);
}

/** What a pixel of the scene is, from its alpha: 0 the world, 1 a character, 2 a light. */
float inkKind(float alpha) {
  if (alpha > ${f(INK_READ.figure)}) return alpha > ${f(INK_READ.world)} ? 0.0 : 1.0;
  if (alpha > ${f(INK_READ.tinge)}) return 0.0;
  return ${INK_READ.mixes.map(([at, by]) => `abs(alpha - ${f(at)}) < ${f(by)}`).join(" || ")} ? 1.0 : 2.0;
}

/** The haze between the eye and d metres, as the toon shader's. */
float inkAir(float d) {
  return clamp(1.0 - exp(-pow(d * airDensity, 2.0)), 0.0, 1.0);
}
`;

/** The pass's own loop over the rings, in place of today's four taps: x the line, y how crowded it is round the pixel. */
export const PAINTED_LINE_GLSL = /* glsl */ `
/**
 * How much of a line's outer ring r the thing under it has room for, 0..1: it goes on for ${ROOM} such steps in from its edge.
 * step1 = one ring inwards, on = the depth there; the surface's own slant does not count. In thirds, so that a pixel more or
 * less of a post's width thins its line a little and leaves no knots along it.
 */
float inkRoom(vec2 step1, float d, float on, float edge) {
  if (on <= 0.0) return 0.0;
  float room = 0.0;
  for (int j = 2; j < ${ROOM}; j++) {
    float across = depthAt(vUV + step1 * float(j));
    if (across > 0.0) room += 1.0 - smoothstep(edge, edge * 3.0, abs(1.0 + float(j) * (d / on - 1.0) - d / across));
  }
  return room / ${f(ROOM - 2)};
}

/** How much a normal turns from n to the one at a pixel: 0 the same face, 1 another. */
float inkTurn(vec3 n, vec2 at) {
  return smoothstep(lineParams.z, lineParams.z * 1.6, 1.0 - dot(n, normalAt(at)));
}

/**
 * The same for a crease: how far its face goes on, by the normal and by the depth too: the wall behind a door
 * frame faces as the frame does, and a line as broad as the wall has room for would cover the frame.
 */
float inkFace(vec2 step1, vec3 n, float d) {
  float room = 0.0;
  float on = depthAt(vUV + step1);
  float off = max(${f(INK.face[0])}, ${f(INK.face[1])} / d);
  for (int j = 2; j < ${ROOM}; j++) {
    vec2 at = vUV + step1 * float(j);
    float across = depthAt(at);
    float step2 = on > 0.0 && across > 0.0 ? smoothstep(off, off * 2.0, abs(1.0 + float(j) * (d / on - 1.0) - d / across)) : 1.0;
    room += (1.0 - inkTurn(n, at)) * (1.0 - step2);
  }
  return room / ${f(ROOM - 2)};
}

/** How much of its line a face px pixels wide leaves to its neighbours: none up to ${INK.top[0]}, all from ${INK.top[1]}. */
float inkTop(float px) {
  return clamp((px - ${f(INK.top[0])}) / ${f(INK.top[1] - INK.top[0])}, 0.0, 1.0);
}

/**
 * The top of a plinth or a sill seen as a sliver takes the line on itself, from both its edges, to = a step over the edge
 * by this pixel. Far off, where the sliver is there in one column and gone in the next, it would be a row of dashes.
 */
float inkSliver(vec3 n, float d, vec2 to, float dn) {
  float px = 1.0;
  float on = d;
  for (int j = 1; j < ${INK.top[1]}; j++) {
    on = depthAt(vUV - to * float(j));
    if (inkTurn(n, vUV - to * float(j)) > 0.5) break;
    px += 1.0;
  }
  // Both its edges are a wall's: a railing or a bench in the open has its outline by its depth.
  return (1.0 - inkTop(px)) * step(max(abs(on - d), abs(dn - d)), 0.05 + 0.02 * d) * (1.0 - smoothstep(${f(INK.sliver[0])}, ${f(INK.sliver[1])}, d));
}

/** How far in depth a face runs on from uv to the pixel one step further, 0 where another face is there. */
float inkRun(vec3 n, float d, vec2 uv, vec2 step1) {
  float on = depthAt(uv + step1);
  return on > 0.0 ? abs(on - d) * (1.0 - inkTurn(n, uv + step1)) : 0.0;
}

/** Whether a pixel is a light through and through: no edge of a wall or of a character in it. */
float inkLit(vec2 at) {
  return 1.0 - step(${f(INK_READ.pure)}, markAt(at));
}

/** Whether a mark is a character's, not of a thing in the same line. */
float inkPerson(float alpha) {
  return step(${f(INK_READ.figure)}, alpha) * step(alpha, ${f(INK_READ.person)});
}

/** Whether a mark is that of a gleam on a pair of glasses. */
float inkGleam(float alpha) {
  return inkPerson(alpha) * step(alpha, ${f(INK_READ.gleam)});
}

/** The characters' line, today's: x the line, y how much of it is an outline, z how bright it is behind that, w whether it is a character's. */
vec4 figureLine(vec3 n, float d, float alpha) {
  vec2 o = texel * lineParams.x;
  float dEdge = 0.0;
  float nEdge = 0.0;
  float behind = 0.0;
  float person = inkPerson(alpha);
  for (int i = 0; i < 4; i++) {
    vec2 at = vUV + (i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y));
    float dn = depthAt(at);
    float gap = dn <= 0.0 ? 1.0 : max(0.0, dn - d) / d;
    if (gap > lineParams.y) behind = max(behind, dot(sceneAt(at), vec3(0.299, 0.587, 0.114)));
    // The outermost pixel is a mix with what is behind it: the next one in says who it is.
    person = max(person, inkPerson(markAt(at)));
#ifdef SHEET_INK
    float turned = 1.0 - dot(n, normalAt(at));
    // What is a pixel or two wide (the frame of a pair of glasses) is a line itself: creases on both its sides broke it into dashes.
    if (turned > lineParams.z && d < ${f(INK.hem.to[1])} && person > 0.5) {
      vec2 to = at - vUV;
      vec3 m = normalAt(at);
      float wide = max(inkTurn(n, vUV + to * 3.0), inkTurn(n, vUV + to * 4.0)) * max(inkTurn(m, vUV - to * 2.0), inkTurn(m, vUV - to * 3.0));
      turned *= step(0.5, wide);
    }
    if ((gap > lineParams.y || turned > lineParams.z) && figureAt(vUV) > 0.5) {
      vec2 kept = vec2(gap, turned) * figureKeeps(n, d, at - vUV);
      gap = kept.x; turned = kept.y;
    }
    nEdge = max(nEdge, turned);
#else
    nEdge = max(nEdge, 1.0 - dot(n, normalAt(at)));
#endif
    dEdge = max(dEdge, gap);
  }
  float outline = smoothstep(lineParams.y, lineParams.y * 2.0, dEdge);
  float crease = smoothstep(lineParams.z, lineParams.z * 1.6, nEdge);
#ifdef SHEET_INK
  // A sleeve's end over the arm, a few millimetres of depth: the turn of its hem, a pixel wide, came out as a row of dots. Two things meet there, each of a colour
  // of its own: a nose over its cheek has none, nor locks over locks, dark or in the light of a sign.
  float near1 = 1.0 - smoothstep(${f(INK.hem.to[0])}, ${f(INK.hem.to[1])}, d);
  if (near1 > 0.0 && person > 0.5) {
    const vec3 eye = vec3(0.299, 0.587, 0.114);
    for (int i = 0; i < 2; i++) {
      vec2 to = i == 0 ? vec2(o.x, 0.0) : vec2(0.0, o.y);
      float drop = depthAt(vUV + to) + depthAt(vUV - to) - 2.0 * d;
      vec3 a = sceneAt(vUV + to * 2.0), b = sceneAt(vUV - to * 2.0);
      crease = max(crease, smoothstep(${f(INK.hem.drop[0])}, ${f(INK.hem.drop[1])}, drop) * (1.0 - smoothstep(0.03, 0.05, drop)) * near1 * smoothstep(0.1, 0.18, min(dot(a, eye), dot(b, eye))) * smoothstep(${f(INK.hem.unlike[0])}, ${f(INK.hem.unlike[1])}, length(a - b)));
    }
    // Hair over the face (warm, and the hair is not: a jaw over its neck has no such line), both with the head's own normals: its line lies on the skin as well, a pixel each side, so it is as broad all along.
    for (int i = 0; i < 4; i++) {
      vec2 to = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y);
      float lock = depthAt(vUV + to);
      float drop = d - lock - max(lock - depthAt(vUV + to * 2.0), 0.0);
      if (lock <= 0.0 || drop < ${f(INK.hem.drop[0])} || inkTurn(n, vUV + to) > 0.5 || inkGleam(markAt(vUV + to)) > 0.5) continue;
      vec3 a = sceneAt(vUV - to), b = sceneAt(vUV + to * 2.0);
      crease = max(crease, smoothstep(${f(INK.hem.drop[0])}, ${f(INK.hem.drop[1])}, drop) * (1.0 - smoothstep(${f(INK.hem.lock[0])}, ${f(INK.hem.lock[1])}, drop)) * near1 * smoothstep(0.1, 0.18, min(dot(a, eye), dot(b, eye))) * smoothstep(0.03, 0.08, a.r - a.g) * (1.0 - smoothstep(0.03, 0.08, b.r - b.g)) * (1.0 - ${f(1 - INK.hem.over)} * smoothstep(${f(INK.hem.light[0])}, ${f(INK.hem.light[1])}, dot(b, eye))));
    }
  }
#endif
#ifdef SHEET_INK
  crease *= 1.0 - inkGleam(alpha);
  outline *= 1.0 - inkGleam(alpha);
  // Skin from afar: a face a few pixels high has its eyes and its mouth, a turn of its planes is a stain there.
  vec3 own = sceneAt(vUV);
  crease *= 1.0 - ${f(INK.bare.less)} * person * smoothstep(${f(INK.bare.from[0])}, ${f(INK.bare.from[1])}, d) * smoothstep(0.03, 0.08, own.r - own.g) * smoothstep(0.0, 0.03, own.g - own.b);
#endif
  return vec4(max(outline, crease), outline, behind, person);
}

/** How much of a character's outline is lit: before the dark, not before a shop window, and from some way off. */
float inkLift(vec4 line, float d) {
  return inkRim.a * line.w * line.y * (1.0 - smoothstep(${DUSK_LOOK.rim.behind.map(f).join(", ")}, line.z)) * smoothstep(${DUSK_LOOK.rim.over.map(f).join(", ")}, d);
}

/**
 * The line a light brings, light = 1 on the light itself. On it only the edges between its own faces and its outline against
 * the bare sky, on one side of an edge; next to it, on what is not a light, its outline.
 */
float lightLine(vec3 n, float d, float light) {
  float line = 0.0;
  float k0 = dot(n, inkSide);
  vec2 o = texel * lineParams.x;
  for (int i = 0; i < 4; i++) {
    vec2 at = vUV + (i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y));
    float other = step(1.5, inkKind(markAt(at)));
    if (light < 0.5 && other < 0.5) continue;
    float dn = depthAt(at);
    if (light < 0.5) line = max(line, step(dn, d * 1.02) * step(1e-4, dn));
    else if (dn <= 0.0) line = 1.0;
    else if (other > 0.5 && abs(dn - d) <= 0.06 * d + 0.05) {
      vec3 m = normalAt(at);
      float c = smoothstep(lineParams.z, lineParams.z * 1.6, 1.0 - dot(n, m)) * step(k0, dot(m, inkSide));
      // A lantern's faces have an edge between them, a neon tube a few pixels thick keeps all of its light.
      if (c > 0.0) c *= inkLit(vUV) * inkLit(at) * inkLit(vUV + (at - vUV) * 4.0) * inkLit(vUV - (at - vUV) * 3.0);
      line = max(line, c);
    }
  }
  return line;
}

/** clear: so many pixels to the right, to the left, up and down are one plane with this one (ink-reach.ts), and a ring within them has no line there. */
vec2 paintedLine(vec3 n, float d, float facing, float weight, float stepPx, vec4 clear) {
  float line = 0.0;
  float crowd = 0.0;
  float k0 = dot(n, inkSide);
  // A step is a silhouette from 12 cm up, and more far off. On what lies flat from 30 cm up, over the road markings (13 cm,
  // counted on both sides of a stripe), and counted square to the ground: along it a small step is a long one in depth.
  float flat1 = smoothstep(0.7, 0.85, k0);
  float edge = mix(max(0.014, 0.12 / d), max(0.03, 0.3 / d), flat1) / mix(1.0, max(facing, ${f(INK.slant)}), flat1);
  float whole = edge * mix(2.0, 1.3, flat1);
  float most = 0.08 * d + 0.05;
  for (int i = 0; i < 5; i++) {
    float r = float(i) + 1.0;
    float cover = inkRing(weight, r);
    float level = inkRing(weight * ${f(INK.crease[1])}, r);
    if (level <= 0.0) break;
    vec2 o = texel * stepPx * r;
    float hits = 0.0;
    for (int axis = 0; axis < 2; axis++) {
      vec2 a = axis == 0 ? vec2(o.x, 0.0) : vec2(0.0, o.y);
      vec2 free = axis == 0 ? clear.xy : clear.zw;
      if (r * stepPx <= min(free.x, free.y)) continue;
      // The outermost rings are a crease's alone, which asks for a depth only where a face turns.
      float da = cover > 0.0 ? depthAt(vUV + a) : d;
      float db = cover > 0.0 ? depthAt(vUV - a) : d;
      float s = cover > 0.0 ? smoothstep(edge, whole, inkDrop(d, da, db)) : 0.0;
      if (s > 0.0) {
        bool over = da <= 0.0 || (db > 0.0 && da > db);
        vec2 away = over ? a : -a;
        float beyond = inkDrop(d, depthAt(vUV + away * (r + (i > 0 ? 3.0 : 1.0)) / r), d);
        // A crack one pixel wide between two pieces of ground is no edge; one under four between two walls is a single thin line.
        s *= i > 0 ? smoothstep(0.3, 0.7, beyond / inkDrop(d, over ? da : db, d)) : mix(1.0, smoothstep(edge, whole, beyond), flat1);
        if (i > 0) s *= inkRoom(-away, d, over ? db : da, edge);
      }
      line = max(line, s * cover);
      hits += s * (step(d * 1.01, da) + step(d * 1.01, db) + step(da, 0.0) + step(db, 0.0));
      for (int side = 0; side < 2; side++) {
        if (r * stepPx <= (side == 0 ? free.x : free.y)) continue;
        float dn = side == 0 ? da : db;
        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        if (abs(dn - d) > most) continue;
        vec2 to = side == 0 ? a : -a;
        vec3 m = normalAt(vUV + to);
        float c = smoothstep(lineParams.z, lineParams.z * 1.6, 1.0 - dot(n, m));
        // A character before the wall draws its own outline, however near the wall it stands.
        if (c <= 0.0 || abs(inkKind(markAt(vUV + to)) - 1.0) < 0.5) continue;
        if (cover <= 0.0) dn = depthAt(vUV + to);
        float gap = abs(dn - d);
        if (gap > most) continue;
        float km = dot(m, inkSide);
        float level2 = smoothstep(0.75, 0.86, max(abs(k0), abs(km)));
        float carries = step(k0, km);
        if (gap > ${f(INK.flush)}) {
          float run = ${f(INK.run)} * max(inkRun(n, d, vUV, -to), inkRun(m, dn, vUV + to, to));
          if (gap > ${f(INK.corner)} + run) continue;
          if (gap > ${f(INK.flush)} + run && level2 < 0.5) carries = step(d, dn);
        }
        if (i == 0 && c > 0.5 && k0 > 0.75 && km < k0) line = max(line, inkSliver(n, d, to, dn));
        c *= carries;
        if (c > 0.0) {
          // A sliver of a face has the line on itself (inkSliver), a wider one on its neighbours; nor has a wall one by a cable's end.
          float px = 1.0;
          for (int k = 1; k < ${INK.top[1]}; k++) px += inkTurn(n, vUV + to * (r + float(k)) / r);
          c *= inkTop(px);
          if (i > 0) c *= inkFace(-to, n, d);
        }
        // Along a floor, a cornice or a sill the hand leans on the line; upright it does not.
        line = max(line, c * mix(inkRing(weight * ${f(INK.crease[0])}, r), level, level2));
        hits += c;
      }
    }
    if (i == 0) crowd = hits;
  }
  return vec2(line, crowd);
}

/** The painted pixel: ink of the haze's colour over the shaded scene. clear: as in paintedLine. */
vec3 paintedInk(vec3 shaded, float alpha, vec3 n, float d, vec4 clear) {
  float kind = inkKind(alpha);
  vec3 dark = inkColor * shaded + inkColor * 0.15;
  float air = inkAir(d);
  float beside = lightLine(n, d, step(1.5, kind));
  if (kind > 1.5) return mix(shaded, dark, beside * inkStrength);
  if (kind > 0.5) {
    // A character stays a dark shape in the haze: today's line, with no colour of the air in it until far off.
    float off = smoothstep(${f(INK.figure[0])}, ${f(INK.figure[1])}, d);
    vec4 line = figureLine(n, d, alpha);
    vec3 ink = mix(mix(dark, max(shaded, inkRim.rgb), inkLift(line, d)), airColor, air * off);
    return mix(shaded, ink, line.x * (1.0 - 0.5 * off) * inkStrength);
  }
  // All rings of the heaviest hand on one plane, whichever way: no line.
  if (min(5.0, inkWeight(d, 1.0) * ${f(INK.crease[1])}) <= floor(min(min(clear.x, clear.y), min(clear.z, clear.w)) / lineParams.x)) return beside > 0.0 ? mix(shaded, mix(dark, airColor, air), beside * (1.0 - ${f(INK.haze)} * air) * inkStrength) : shaded;
  vec2 at = vUV * 2.0 - 1.0;
  vec3 p = inkEye + (inkMiddle + inkAcross * at.x + inkUp * at.y) * d;
  float weight = inkWeight(d, inkNoise(p * ${f(INK.grain)}));
  // The eye's ray in the picture's own axes, against the surface.
  vec3 right = normalize(inkAcross);
  vec3 up = normalize(inkUp);
  vec3 ray = normalize(inkMiddle + inkAcross * at.x + inkUp * at.y);
  float facing = abs(dot(n, vec3(dot(ray, right), dot(ray, up), dot(ray, cross(right, up)))));
  vec2 l = paintedLine(n, d, facing, weight, lineParams.x, clear);
  // Lines on every side of a pixel (cables, far street furniture) would run together into a blot.
  float line = l.x * mix(1.0, 0.45, smoothstep(1.5, 3.0, l.y) * smoothstep(4.0, 16.0, d));
  line = max(line, beside) * (1.0 - ${f(INK.haze)} * air);
  return mix(shaded, mix(dark, airColor, air), line * inkStrength);
}
`;

/** The uniforms of `PAINTED_INK_GLSL`. */
export const PAINTED_INK_UNIFORMS = ["inkEye", "inkMiddle", "inkAcross", "inkUp", "inkSide", "airColor", "airDensity", "inkRim"] as const;

/** The world direction whose side of a crease is left clean: tops and what faces north-east. */
export const PAINTED_SIDE = new Vector3(0.33, 0.87, 0.37).normalize();

/** What of a Babylon effect the ink sets. */
interface InkEffect {
  setVector3(name: string, value: Vector3): unknown;
  setColor3(name: string, value: Color3): unknown;
  setFloat(name: string, value: number): unknown;
  setFloat4(name: string, x: number, y: number, z: number, w: number): unknown;
}

/** What the pass follows: the light rig whose haze colours the ink, and the light on the characters' outlines (rgb, share). */
export interface InkLight {
  readonly rig: () => LightingRig;
  readonly rim: () => readonly [number, number, number, number];
}

/** Hands the pass the camera's rays and the haze, once a frame. */
export class PaintedInk {
  private readonly toWorld = new Matrix();
  private readonly view = new Vector3();
  private readonly out = new Vector3();

  constructor(
    private readonly camera: Camera,
    private readonly light: InkLight,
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
    Vector3.TransformNormalToRef(PAINTED_SIDE, this.camera.getViewMatrix(), this.out);
    effect.setVector3("inkSide", this.out);
    effect.setFloat4("inkRim", ...this.light.rim());
    const rig = this.light.rig();
    effect.setColor3("airColor", Color3.FromHexString(rig.fogColor));
    effect.setFloat("airDensity", rig.fogDensity);
  }
}
