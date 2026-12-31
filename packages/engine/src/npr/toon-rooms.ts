import { POND, POND_GLSL } from "./koi-pond";
import { SHOP_LIGHT, shopDark, shopLine } from "./shop-fronts";
import { SHOPS_GLSL } from "./toon-shops";
import { clinicWall } from "./worn-mark";

/**
 * Rooms behind the facades' glass (ADR-0143, `?look=okna`), compiled into the facade material with ROOMS. Interior
 * mapping (van Dongen 2008): the eye's ray goes on through the pane and meets the walls, the ceiling and the floor of a
 * box behind it, in the shader alone. Here they are flat cels in two tones with a lamp, curtains, shelves and now and
 * then somebody in the window (the shops: `toon-shops.ts`), and the pane lies back in the depth of the wall.
 *
 * It paints only inside the mask `facadeGlass` returns and never adds to its glow, so doors, signs and the haze see the
 * same windows; from `far` metres on the picture is `facadeGlass`'s own.
 */

/** The define of the facade material. */
export const ROOMS = "ROOMS";

/** The colour of a lit home by its roll r: `facadeGlass` and the rooms share it (a shop front's: `shop-fronts.ts`). */
export const HOME_LIGHT = "r > 0.96 ? vec3(1.0, 0.45, 0.8) : r > 0.9 ? vec3(0.55, 0.85, 1.0) : vec3(1.0, 0.72, 0.42)";

export const ROOM_LOOK = {
  /** Metres from the eye the rooms fade over into today's flat panes. */
  near: 28,
  far: 64,
  /** How deep the pane lies in the wall (m): homes, shops, and the courtyard's gate and a pulled shutter. */
  reveal: [0.2, 0.14, 0.26],
  /** How deep a home's room is (m), give or take a quarter. */
  depth: 3.4,
  /** Shares of the lit homes with curtains, with a drawn blind, with somebody standing in them and with a bookcase. */
  curtains: 0.62,
  blind: 0.14,
  somebody: 0.2,
  books: 0.25,
  /** The wall's edge round an opening: a line of ink this wide (m), and never under this many pixels. */
  edge: [0.022, 1.1],
  /** A repeating pattern is its mean where its narrowest part is under this many pixels, and all there from the second on. */
  fine: [2, 4],
  /** How far a pixel's width on the wall follows the slant: 0 as wide as from in front, 1 its true width across, the height then far too much. */
  slant: 0.7,
  /** A home's pane with its lamps out: its colour, a share more or less from field to field, and one slanting glint over it: how strong and half how wide (m); by night its reveal is never darker than the last. */
  unlit: { glass: [0.15, 0.17, 0.21], uneven: 0.12, glint: [0.4, 0.09], reveal: [0.09, 0.095, 0.12] },
  /** The steel of a home's frame and its bars, and what is left of it before a lit room; the two bars across at these shares of the pane's height, so a tenement's window has six fields; half as thick as so (m): the two upper ones and the lower one. */
  steel: { color: [0.381, 0.417, 0.49], lit: 0.34, bars: [0.64, 0.32], half: [0.036, 0.024] },
  /**
   * A shop front with more glass than `most` metres across is parted by piers so wide, each opening under a low arch that rises this
   * share of its width, its bars of steel by night: on the clinic, on the Siec beside it and on the rings' shop on the corner (world m: x from and to, z from and to).
   */
  parted: { most: 2.2, pier: 0.4, rise: 0.14, bars: [0.196, 0.212, 0.258], at: [[317.6, 338, -77, -71], [350, 369.5, -90, -76.5]] },
  /** The clinic's portal of 2077 (world m along x, `portal.ts`), and its door without one: an opening it leaves less than `least` metres of to see is wall. */
  portal: { from: 320.095, to: 322.705, least: 0.8 },
} as const;

/** The ground floor of the Stary Buks (world m: x from and to, z from and to), its windows lit by night in the bar's light; with the fronts of 2077 they are panes of its own (`STORY`). Nothing in them is lighter than `most`: a white lamp stood out of so small a pane. */
export const LAMPED = { color: [0.8, 0.518, 0.192], most: 0.56, hex: "#cc8431", at: [325.7, 334.6, -95.95, -94.2] } as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const L = ROOM_LOOK;
const P = ROOM_LOOK.parted;

/** What a home's unlit pane is brighter by, for the dusk takes most of all glass's light by day (`duskGlass`) and left black holes. */
const KEPT_GLSL = /* glsl */ `#ifdef DUSK
  float kept = 1.0 / duskGlass(0.0);
#else
  const float kept = 1.0;
#endif`;

/** Whether a window of the lowest row is one of `LAMPED`'s; never with the fronts of 2077. */
export const LAMPED_GLSL = /* glsl */ `${KEPT_GLSL}
#ifndef WORN
  bool lamped = row < 0.5 && ${["x", "z"].map((k, i) => `vWorldPos.${k} > ${f(LAMPED.at[2 * i]!)} && vWorldPos.${k} < ${f(LAMPED.at[2 * i + 1]!)}`).join(" && ")};
#else
  const bool lamped = false;
#endif`;

/** A home's dark pane and its bars from afar, in \`facadeGlass\`: u and fy as there, the pane of a tenement from 0.24 to 0.8 of its storey. */
export const FAR_PANES = {
  glass: vec3(L.unlit.glass),
  half: f(L.steel.half[0]),
  steel: `${vec3(L.steel.color)} * mix(1.0, ${f(L.steel.lit)}, lit)`,
  bars: `max(${L.steel.bars.map((b) => `step(abs(fy - ${f(Number((0.24 + 0.56 * b).toFixed(4)))}), ${f(L.steel.half[0])} / storey)`).join(", ")}) * step(style, 1.5)`,
} as const;

export const ROOMS_GLSL = /* glsl */ `
#if defined(ROOMS) || defined(PANES)
/** 0 below e, 1 above, over a pixel's width px: a hard cel edge that does not crawl. */
float cut(float e, float x, float px) {
  return clamp((x - e) / px + 0.5, 0.0, 1.0);
}

/** 1 inside lo..hi. */
float span(float x, float lo, float hi, float px) {
  return cut(lo, x, px) * cut(-hi, -x, px);
}

/** How much of a repeating pattern the picture can hold, its narrowest part so many pixels wide: thinner ones crawl as the eye moves. */
float clear(float narrow) {
  return smoothstep(${f(L.fine[0])}, ${f(L.fine[1])}, narrow);
}

/** A repeating pattern's value x, its mean where its narrowest part is finer than the picture. */
float calm(float x, float mean, float narrow) {
  return mix(mean, x, clear(narrow));
}

/** How much wider across than px a pixel is on a wall seen at the slant s: \`facadeRoom\`'s px is only partly so. */
float leaning(vec2 s) {
  float facing = 1.0 / length(vec3(s, 1.0));
  return mix(1.0, facing, ${f(L.slant)}) / facing;
}

/** The light's colour k times as bright, deeper rather than greyer: the shade in a room of one light. */
vec3 dusk(vec3 light, float k) {
  return light * mix(vec3(1.0), light, 0.4) * k;
}

/** A room of the \`LAMPED\` light with its lamps and its palest things down to its own tone; any other as it is. */
vec3 lampLit(vec3 room, vec3 light) {
  if (length(light - ${vec3(LAMPED.color)}) > 0.01) return room;
  float k = min(${f(LAMPED.most)} / max(dot(room, vec3(0.2126, 0.7152, 0.0722)), 1e-3), 1.0);
  return mix(light, room * k, k * k);
}

/** Somebody seen against the room: head, neck, sloping shoulders and arms; p from the middle between their feet (m). */
float standing(vec2 p, float px) {
  float x = abs(p.x);
  float head = cut(-0.105, -length((p - vec2(0.0, 1.57)) * vec2(1.12, 0.85)), px);
  float neck = cut(-0.045, -x, px) * span(p.y, 1.3, 1.5, px);
  // Shoulders at 1.38 m falling away from the neck, the waist in at a metre, the coat out below it.
  float top = 1.42 - 0.35 * x - 3.0 * max(x - 0.17, 0.0);
  float half2 = p.y > 1.0 ? 0.15 + 0.2 * (p.y - 1.0) : 0.15 + 0.07 * (1.0 - p.y);
  float body = cut(-half2, -x, px) * cut(-top, -p.y, px);
  float arm = cut(-0.035, -abs(x - 0.2 - 0.05 * (1.3 - p.y)), px) * span(p.y, 0.82, 1.32, px);
  return max(max(head, neck), max(body, arm));
}

/** The night sky or the day's in a pane: the roofs across the street stand dark against it, slanting glints over both, \`glint\` of a tenement's strength. */
vec3 paneSky(vec2 at, vec3 out3, float pane, float px, float day, float glint) {
  float roofs = 0.1 + 0.16 * hash(vec2(floor(at.x * 0.45 + out3.x * 2.0), pane)) ;
  vec3 sky = mix(fogColor * 1.35 + vec3(0.06, 0.066, 0.11), fogColor * 0.95 + vec3(0.08, 0.1, 0.13), day);
  vec3 street = mix(vec3(0.028, 0.03, 0.05) + fogColor * 0.25, fogColor * 0.42, day);
  vec3 col = mix(street, sky, step(roofs, out3.y));
  float slant = fract((at.x + at.y * 0.55) / 1.9 + pane * 3.7);
  return col * mix(0.5, 0.8, day) * (1.0 + glint * (0.45 * span(slant, 0.2, 0.36, px / 1.9) + 0.3 * span(slant, 0.42, 0.46, px / 1.9)));
}

/** The first of a box's walls the ray from the pane meets: x its distance behind the pane, y 0 back, 1 side, 2 ceiling, 3 floor. */
vec2 roomHit(vec2 from, vec2 s, vec4 box, float depth) {
  float side = s.x > 0.0 ? (box.z - from.x) / max(s.x, 1e-4) : (box.x - from.x) / min(s.x, -1e-4);
  float level = s.y > 0.0 ? (box.w - from.y) / max(s.y, 1e-4) : (box.y - from.y) / min(s.y, -1e-4);
  float t = min(depth, min(side, level));
  float which = t >= depth ? 0.0 : side <= level ? 1.0 : s.y > 0.0 ? 2.0 : 3.0;
  return vec2(t, which);
}

/** The lamp of a room: a flex, a shade and the light in it; l from its middle across and up (m), lp a pixel there. */
vec3 hungLamp(vec3 col, vec2 l, vec3 paint, float lp) {
  col = mix(col, dusk(paint, 0.3), span(l.x, -0.012, 0.012, lp) * cut(0.1, l.y, lp));
  return mix(col, vec3(1.0, 0.95, 0.82) * 1.05, cut(-0.24 + 0.55 * l.y, -abs(l.x), lp) * span(l.y, -0.1, 0.12, lp));
}

/** What a pane shows of the room and of the sky: unlit a dim blue shape behind the reflection, under the lintel's shadow; lit the room with a sheen over it. */
vec3 glazed(vec3 room, vec3 mirror, float sheen, float under, float lit, float day) {
  // Unlit: the room as a dim blue shape behind the sky's reflection.
  vec3 dim = (dot(room, vec3(0.3, 0.5, 0.2)) * vec3(0.1, 0.105, 0.15) + room * 0.02) * mix(0.35, 1.5, day);
  vec3 unlit = mix(dim, mirror, 0.5 + 0.4 * sheen);
  // The lintel's shadow on the pane.
  unlit *= 1.0 - 0.45 * under;
  vec3 bright = room * (1.0 - 0.15 * sheen) + mirror * (0.12 + 0.3 * sheen);
  return mix(unlit, bright, lit);
}

/** A home's room: from = the pane's point in the cell (m), s = metres across and up per metre in, size = the cell, dist = the eye's. */
vec3 homeRoom(vec2 from, vec2 s, vec2 size, vec4 pane, vec3 light, float id, float px, float dist) {
  float depth = ${f(L.depth)} * (0.75 + 0.5 * hash(vec2(id, 2.0)));
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), depth);
  vec2 at = from + s * hit.x;
  float fine = px * (1.0 + hit.x / dist);
  // The paint of the walls: the light's own colour, a little towards white, warmer or cooler room by room.
  float tone = hash(vec2(id, 5.0));
  vec3 paint = mix(light, vec3(1.0), 0.1) * (tone > 0.72 ? vec3(1.0, 1.06, 1.1) : tone > 0.45 ? vec3(1.1, 1.02, 0.98) : vec3(1.1, 1.07, 1.03));
  vec3 col = paint;
  if (hit.y > 2.5) col = dusk(paint, 0.7);
  else if (hit.y > 1.5) col = paint * 0.98;
  else if (hit.y > 0.5) {
    col = dusk(paint, 0.94);
    // In one room of four a bookcase along the side wall: pale boards, and backs of three colours, thin and of all heights.
    float shelf = step(${f(1 - L.books)}, hash(vec2(id, 7.0))) * step(0.9, hit.x) * step(hit.x, 2.5);
    float deep = fine * leaning(s) / max(abs(s.x), 0.15);
    vec2 cell = vec2(hit.x / 0.075, at.y / 0.36);
    float h = hash(floor(cell) + id);
    float book = span(fract(cell.y) * 0.36, 0.03, 0.03 + 0.2 + 0.1 * h, fine) * step(0.12, h);
    vec3 back = h > 0.72 ? mix(light, vec3(1.0), 0.35) : h > 0.4 ? dusk(light, 0.6) * vec3(1.0, 0.72, 0.7) : dusk(light, 0.5) * vec3(0.72, 0.85, 1.0);
    vec3 mean = dusk(light, 0.68);
    col = mix(col, mix(mean, mix(dusk(paint, 0.72), back, book), clear(0.075 / deep)), shelf * cut(-2.1, -at.y, fine));
  } else {
    // The back wall: a door or a wardrobe, a picture, the skirting's darker band.
    float where = 0.2 + 0.6 * hash(vec2(id, 11.0));
    float door = span(at.x, size.x * where - 0.45, size.x * where + 0.45, fine) * cut(-2.05, -at.y, fine);
    col = mix(col, dusk(paint, 0.82), door);
    float off = size.x * fract(where + 0.45);
    float picture = span(at.x, off - 0.32, off + 0.32, fine) * span(at.y, 1.35, 1.85, fine);
    col = mix(col, paint * vec3(0.5, 0.52, 0.66), picture * (1.0 - door));
    col *= 1.0 - 0.07 * cut(-0.85, -at.y, fine);
  }
  // The lamp hangs in the middle of the room: a flex, a shade and the light on the ceiling round it.
  float lz = depth * 0.45;
  if (lz < hit.x) {
    vec2 l = from + s * lz - vec2(size.x * 0.5, size.y - 0.75);
    float lp = px * (1.0 + lz / dist);
    col = hungLamp(col, l, paint, lp);
  }
  // Somebody by the window, dark against the room.
  float who = step(1.0 - ${f(L.somebody)}, hash(vec2(id, 13.0)));
  float wz = 0.7 + 0.9 * hash(vec2(id, 17.0));
  if (who > 0.5 && wz < hit.x) {
    vec2 w = from + s * wz - vec2(mix(pane.x, pane.z, 0.25 + 0.5 * hash(vec2(id, 19.0))), 0.0);
    col = mix(col, light * vec3(0.16, 0.11, 0.17), standing(w, px * (1.0 + wz / dist)));
  }
  // What hangs behind the pane itself.
  float hang = hash(vec2(id, 23.0));
  if (hang < ${f(L.blind)}) {
    // A drawn blind, lit from behind, and the shadow of who stands at it.
    float slats = 0.92 + 0.08 * calm(step(0.5, fract(from.y / 0.14)), 0.5, 0.07 / px);
    vec3 blind = light * slats;
    blind = mix(blind, dusk(light, 0.55), who * standing(from - vec2(mix(pane.x, pane.z, 0.45), 0.1), px * 3.0));
    col = mix(col, blind, cut(pane.y + (pane.w - pane.y) * 0.22, from.y, px));
  } else if (hang < ${f(L.blind + L.curtains)}) {
    // Curtains drawn to the sides, folds in two tones, gathered at the bottom.
    vec2 c = from + s * 0.09;
    float w = pane.z - pane.x;
    float open = 0.26 + 0.1 * hash(vec2(id, 29.0)) - 0.09 * smoothstep(pane.w, pane.y, c.y);
    float inside = min(c.x - pane.x, pane.z - c.x);
    float drape = cut(-w * open, -inside, px);
    vec3 cloth = tone > 0.6 ? vec3(1.0, 0.82, 0.78) : tone > 0.3 ? vec3(1.05, 0.98, 0.86) : vec3(0.88, 0.92, 1.0);
    float fold = px * leaning(s) / 0.13;
    float folds = calm(1.0 - span(fract(inside / 0.13 + 0.275), 0.275, 0.725, fold), 0.55, 0.45 / fold);
    col = mix(col, light * cloth * mix(0.96, 1.16, folds), drape);
  }
  return col;
}
${SHOPS_GLSL}
#endif
#ifdef ROOMS
${POND_GLSL}/** Whether a front here is one of those with piers. */
bool shopParted() {
  return ${P.at.map(([a, b, c, d]) => `vWorldPos.x > ${f(a!)} && vWorldPos.x < ${f(b!)} && vWorldPos.z > ${f(c!)} && vWorldPos.z < ${f(d!)}`).join(" || ")};
}

/** Where the opening of a shop front at x metres along it begins and ends: a front with too much glass has several, piers between them. */
vec2 shopOpening(float x, float wide) {
  float glassy = 0.9 * wide;
  if (!shopParted()) return vec2(0.05, 0.95) * wide;
  float count = max(-floor(0.001 - (glassy + ${f(P.pier)}) / ${f(P.most + P.pier)}), 1.0);
  float pitch = (glassy + ${f(P.pier)}) / count;
  float from = 0.05 * wide + clamp(floor((x - 0.05 * wide + ${f(P.pier / 2)}) / pitch), 0.0, count - 1.0) * pitch;
  return vec2(from, from + pitch - ${f(P.pier)});
}

/** How far under its top the head of such an opening is at x: a low arch, none over a front in one piece. */
float shopArch(float x, vec2 opening, float wide) {
  float across = opening.y - opening.x;
  float t = (x - 0.5 * (opening.x + opening.y)) / (0.5 * across);
  return across > 0.89 * wide ? 0.0 : ${f(P.rise)} * across * t * t;
}

/** Whether what \`facadeGlass\` has as a shop's glass is a pier here, or the wall over an arch. */
bool shopPier(vec2 q, vec2 meta) {
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float ground = storey * 1.25;
  if (!shopParted() || shop < 0.5 || q.y > ground || style > 3.5 && style < 4.5) return false;
  float wide = fract(seed * 3.1) <= 0.5 ? bay * 2.0 : bay;
  float c = floor(q.x / wide);
  if (pondPane(meta, c)) return false;
  float x = q.x - c * wide;
  vec2 opening = shopOpening(x, wide);
  // On the clinic no window looks out over the door, and beside it no sliver of one from behind the column.
  if (${clinicWall("vWorldPos")}) {
    vec2 o = opening + vWorldPos.x - x;
    if (max(min(o.y, ${f(L.portal.from)}) - o.x, 0.0) + max(o.y - max(o.x, ${f(L.portal.to)}), 0.0) < ${f(L.portal.least)}) return true;
  }
  return x < opening.x || x > opening.y || q.y > ground - 0.85 - shopArch(x, opening, wide);
}

/**
 * The glass of \`facadeGlass\` with a room behind it. wall = the wall's lit colour here, along = the world direction the
 * wall's first coordinate grows in, v = towards the eye; glow stays that of the pane and goes out on the reveal.
 */
vec3 facadeRoom(vec4 glass, vec3 wall, vec2 q, vec2 meta, vec3 n, vec3 v, vec3 along, float dist, float night, inout float glow) {
  if (glass.a < 0.5) return glass.rgb;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float ground = storey * 1.25;
  if (style > 3.5 && style < 4.5) return glass.rgb;
  bool front = q.y < ground && shop > 0.5;
  float wide = front && fract(seed * 3.1) <= 0.5 ? bay * 2.0 : bay;
  float c = floor(q.x / wide);
  bool pond = front && pondPane(meta, c);
  if (pond && pondDoor(q)) {
    glow = 0.0;
    return wall * 0.1 + vec3(0.008, 0.008, 0.014);
  }
  float show = pond ? 1.0 - smoothstep(${f(POND.near)}, ${f(POND.far)}, dist) : 1.0 - smoothstep(${f(L.near)}, ${f(L.far)}, dist);
  if (show <= 0.0 && !pond) return glass.rgb;
  float row = q.y < ground ? 0.0 : floor((q.y - ground) / storey) + 1.0;
  float high = row < 0.5 ? ground : storey;
  vec2 size = vec2(wide, high);
  vec2 at = q - vec2(c * wide, row < 0.5 ? 0.0 : ground + (row - 1.0) * storey);
  // The hole in the wall, as facadeWindow and the shop fronts cut it.
  vec2 opening = front && !pond ? shopOpening(at.x, wide) : vec2(0.05, 0.95) * wide;
  vec4 pane = front ? vec4(opening.x, 0.45, opening.y, ground - 0.85) : style < 1.5 ? vec4(0.3 * wide, 0.24 * high, 0.7 * wide, 0.8 * high) : style < 2.5 ? vec4(0.1 * wide, 0.25 * high, 0.9 * wide, 0.84 * high) : style < 3.5 ? vec4(0.28 * wide, 0.2 * high, 0.72 * wide, 0.86 * high) : style < 5.5 ? vec4(0.04 * wide, 0.56 * high, 0.96 * wide, 0.8 * high) : vec4(0.2 * wide, 0.3 * high, 0.8 * wide, 0.76 * high);
  // The dark gate into the courtyard and a pulled shutter lie in the wall as the windows do, with no room behind them.
  bool gate = !front && row < 0.5 && style < 1.5 && abs(c - 1.0) < 0.5 && hash(vec2(seed, 3.0)) >= 0.35;
  if (gate) pane = vec4(0.16 * wide, 0.0, 0.84 * wide, 0.8 * ground);
${shopDark("its", "night", "front")}
${shopLine("  bool closed = gate || (front && step(0.8, hash(vec2(c, seed * 7.0))) * night > 0.5);", "night", "its")}
  // The aquarium is lit day and night.
  if (pond) {
    closed = false;
    glow = 1.0;
  }
  float facing = max(dot(v, n), 0.05);
  vec2 s = vec2(-dot(v, along), -v.y) / facing;
  // A pixel on the wall in metres, wider at a slant.
  float px = max(dist * 0.0014 / mix(1.0, facing, ${f(L.slant)}), 0.0015);
  float deep = closed ? ${f(L.reveal[2])} : front ? ${f(L.reveal[1])} : ${f(L.reveal[0])};
  float r = hash(vec2(c, row) + seed * 137.0);
  float lit = closed ? 0.0 : front ? 0.5 + 0.5 * night : glow > 0.5 ? 1.0 : 0.0;
  vec3 light = ${HOME_LIGHT};
  if (front) {
${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night", "its")}
    light = pond ? vec3(0.133, 0.878, 0.941) : ${SHOP_LIGHT};
  }
#ifdef DUSK
  else light *= homeDim(c, row, seed, dist);
#endif
${LAMPED_GLSL}
  if (lamped) light = ${vec3(LAMPED.color)};
  vec2 in2 = at + s * deep;
  float open = min(min(in2.x - pane.x, pane.z - in2.x), min(in2.y - pane.y, pane.w - (front ? shopArch(in2.x, opening, wide) : 0.0) - in2.y));
  // The reveal: the lintel's underside in shadow, one jamb darker than the other, the sill catching the light;
  // a lit room shines out onto all of it, most by the pane.
  float tx = s.x > 0.0 ? (pane.z - at.x) / max(s.x, 1e-4) : (pane.x - at.x) / min(s.x, -1e-4);
  float ty = s.y > 0.0 ? (pane.w - at.y) / max(s.y, 1e-4) : (pane.y - at.y) / min(s.y, -1e-4);
  float tone = ty < tx ? (s.y > 0.0 ? 0.18 : 0.75) : (s.x > 0.0 ? 0.4 : 0.22);
  vec3 col = wall * tone + light * lit * night * (ty < tx ? 0.5 : 0.38) * smoothstep(-0.5 * deep, deep, min(tx, ty));
  if (!front && !closed) col = max(col, ${vec3(L.unlit.reveal)} * night * (1.0 - lit));
  float self = 0.0;
  if (open > -px) {
    float day = 1.0 - night;
    vec3 seen = glass.rgb * (1.0 - 0.5 * cut(pane.w - 0.24, in2.y, px));
    float frame = 0.0;
    if (!closed) {
      float id = floor(seed * 256.0) + c * 17.0 + row * 61.0;
      // The pane's frame: the border, the mullion and the transom, lit along their upper edges.
      float mid = (pane.x + pane.z) * 0.5;
      float tall = pane.w - pane.y;
      float bar = front ? pane.w - 0.55 : pane.y + ${f(L.steel.bars[0])} * tall;
      float low = pane.y + ${f(L.steel.bars[1])} * tall;
      float thick = front ? 0.03 : ${f(L.steel.half[0])};
      frame = cut(-0.04, -open, px);
      if (style < 3.5 || front) frame = max(frame, span(in2.x, mid - thick, mid + thick, px));
      if (style < 1.5 || front) frame = max(frame, span(in2.y, bar - thick, bar + thick, px));
      if (style < 1.5 && !front) frame = max(frame, span(in2.y, low - ${f(L.steel.half[1])}, low + ${f(L.steel.half[1])}, px));
      vec3 mirror = paneSky(in2, reflect(-v, n), floor(seed * 256.0) + c, px, day, front ? 1.0 : day);
      float sheen = pow(1.0 - facing, 3.0);
      if (pond) lit = 1.0;
      // One call for both kinds of shop, and none where nobody is home: the grey glass below is all one sees there.
      vec3 room = pond ? pondWater(in2 - 0.5 * (pane.xy + pane.zw), s, pane.zw - pane.xy, c, px, dist, show) * mix(${f(POND.day)}, 1.0, night) : front || lamped ? shopRoom(in2, s, size, pane, light, id, front ? shopKind(floor(seed * 256.0)) : 1.0, px, dist) : lit > 0.0 ? homeRoom(in2, s, size, pane, light, id, px, dist) : vec3(0.0);
      if (lamped && !front) room = lampLit(room, light);
      seen = glazed(room, mirror, sheen, cut(pane.w - 0.16, in2.y, px), front ? lit * lit : lit, day);
      if (!front && lit < 0.5) {
        // Nobody home: grey glass that holds a little of the street's light, every field its own shade, and one glint across it.
        float field = hash(vec2(step(mid, in2.x) + 2.0 * (step(low, in2.y) + step(bar, in2.y)), id));
        float across = in2.x - mid + 0.55 * (in2.y - 0.5 * (pane.y + pane.w)) - (hash(vec2(id, 31.0)) - 0.5) * 0.6 * (pane.z - pane.x);
        vec3 grey = ${vec3(L.unlit.glass)} * (1.0 + ${f(L.unlit.uneven)} * (2.0 * field - 1.0) + ${f(L.unlit.glint[0])} * span(across, -${f(L.unlit.glint[1])}, ${f(L.unlit.glint[1])}, px));
        seen = mix(seen, kept * (0.9 * grey + mix(0.25, 0.12, day) * mirror) * (1.0 - 0.3 * cut(pane.w - 0.16, in2.y, px)), 1.0 - lit);
      }
      vec3 bars = front ? shopParted() ? mix(vec3(0.03, 0.035, 0.045), ${vec3(P.bars)}, night) : vec3(0.03, 0.035, 0.045) : kept * ${vec3(L.steel.color)} * mix(1.0, ${f(L.steel.lit)}, lit);
      seen = mix(seen, mix(bars, wall * 0.32, front ? 0.6 * day : 0.0), frame);
    }
    float inside = cut(0.0, open, px);
    col = mix(col, seen, inside);
    self = inside * (1.0 - frame);
  }
  // The edge of the wall round the opening, drawn as the ink draws a corner.
  float brink = min(min(at.x - pane.x, pane.z - at.x), min(gate ? 1.0 : at.y - pane.y, pane.w - (front ? shopArch(at.x, opening, wide) : 0.0) - at.y));
  float ink = cut(-max(${f(L.edge[0])}, ${f(L.edge[1])} * px), -brink, px);
  col = mix(col, wall * 0.1 + vec3(0.008, 0.008, 0.014), 0.85 * ink);
  if (pond) show = 1.0;
  glow *= mix(1.0, self * (1.0 - ink), show);
  return mix(glass.rgb, col, show);
}
#endif
`;

/** The material's own lines, between `facadeGlass` and the glass laid over the wall. */
export const ROOMS_MAIN_GLSL = /* glsl */ `#if defined(ROOMS) || defined(PANES)
  // Rooms behind the panes (ADR-0143): the way uv.x grows, read off the picture, whichever end the wall starts at.
  vec3 wallward = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-6, 0.0, 0.0));
  wallward *= sign(dot(wallward, dFdx(vWorldPos)) * dFdx(vUV.x) + dot(wallward, dFdy(vWorldPos)) * dFdy(vUV.x) + 1e-12);
#endif
#ifdef ROOMS
  // A pier between two shop windows is the wall itself.
  if (glass.a > 0.5 && shopPier(vUV, vUV2)) {
    glass = vec4(0.0);
    facadeGlow = 0.0;
  }
  glass.rgb = facadeRoom(glass, color, vUV, vUV2, n, v, wallward, dist, night, facadeGlow);
#endif
`;
