import { STEP_NORM, normTread } from "@seki/core";
import { DUSK_HOMES, MONUMENT_MARK } from "./dusk-look";
import { layerGlsl } from "./detail-layers";
import { NEON_DRAWN_GLSL } from "./neon-air";
import { SHOP_LIGHT, shopDark, shopLine } from "./shop-fronts";
import { FAR_PANES, HOME_LIGHT, LAMPED, LAMPED_GLSL, ROOMS } from "./toon-rooms";
import { LIT_HOMES_GLSL } from "./lit-homes";
import { TOWN_WALL } from "./town-mark";
import { WALL_PAINT } from "./wall-paint";
import { WORN_MARK, WORN_TOP } from "./worn-mark";

/**
 * Toon shader parts of the city from map data (ADR-0044), compiled in only with the FACADE or
 * MAP_GROUND define, so every other material is unchanged. They paint in metres from the UVs
 * the plans bake (`renderer/mapcity`), stepped like cels, and blend their detail out with
 * distance so far grids do not shimmer.
 */

/** Glass with nobody behind it, in `facadeGlass`: a night blue, lighter the more aslant one looks. */
const DARK_GLASS = "vec3(0.04, 0.055, 0.08) + vec3(0.06, 0.08, 0.12) * pow(1.0 - abs(dot(n, v)), 2.0)";

/**
 * Facades: uv = (along the wall, up from the ground floor) in metres; uv2.x = storey in
 * decimetres (integer) + 128 × the surface's detail layer (ADR-0092) + bay / 10, uv2.y = style (integer: window style, +8 shop front, 16 roof)
 * + seed. `selfLit` runs 1 at night to 0.5 by day: lit windows follow it.
 */
export const FACADE_GLSL = /* glsl */ `
#ifdef FACADE
/** The wall's or roof's surface (ADR-0092): uv2.x / 128, as WALL_DETAIL and ROOF_DETAIL number them. */
float facadeMaterial(vec2 meta) {
  return floor((meta.x + 0.0005) / 128.0);
}

void facadeDecode(vec2 meta, out float storey, out float bay, out float style, out float shop, out float seed) {
  storey = (floor(meta.x + 0.0005) - 128.0 * facadeMaterial(meta)) / 10.0;
  // Quantised: an interpolated constant wobbles in its last bits, and hashes of it would sparkle.
  bay = floor(fract(meta.x) * 1000.0 + 0.5) / 100.0;
  float code = floor(meta.y + 0.0005);
#ifdef WORN
  // The mark of a worn wall (WORN_MARK); over them all is a pane of the superstructures.
  code -= code < ${WORN_TOP}.0 ? ${WORN_MARK}.0 * floor(code / ${WORN_MARK}.0) : 0.0;
#endif
#ifdef DUSK
  code -= ${MONUMENT_MARK}.0 * step(${MONUMENT_MARK - 0.5}, code);
#endif
  seed = (floor(fract(meta.y) * 256.0) + 0.5) / 256.0;
  shop = step(7.5, code) * (1.0 - step(15.5, code));
  style = code - 8.0 * shop;
}

/** Plaster: dark plinth, rusticated ground floor, pilasters, lintels and sills, grime under the cornices, roof tiles. */
vec3 facadePaint(vec3 albedo, vec2 q, vec2 meta, vec3 n, vec3 p, float dist) {
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float near = 1.0 - smoothstep(50.0, 130.0, dist);
  float k = 1.0;
#ifdef DETAIL
  float fade = 1.0 - smoothstep(90.0, 220.0, dist);
  float mat = facadeMaterial(meta);
#endif
  if (style > 15.5) {
#ifdef DETAIL
    // Roofs (ADR-0092): the layer laid along the eave and up the slope, a flat roof's bitumen.
    float flatRoof = step(0.97, n.y);
    vec2 t = normalize(vec2(-n.z, n.x) + vec2(1e-5, 0.0));
    vec2 rq = mix(vec2(dot(p.xz, t), p.y / sqrt(max(1.0 - n.y * n.y, 0.05))), p.xz, flatRoof);
    vec4 rm;
    vec2 rl = roofLayer(mix(mat, 3.0, flatRoof), rm);
    k *= detailK(detailTex(detailRoofs, rq * rl.x), rm, rl.y * fade);
#else
    // Roofs: tile courses and a few repaired patches.
    k *= 0.86 + 0.14 * step(0.5, fract(p.y / 0.32 + 0.5 * step(0.5, fract((p.x + p.z) / 0.5)))) * near;
#endif
    k *= 1.0 - 0.12 * step(0.7, vnoise(p.xz * 0.3 + seed * 20.0));
    return albedo * k;
  }
  if (abs(n.y) > 0.5) return albedo * 0.9;
#ifdef DETAIL
  // Walls: the layer of the surface in metres along the wall and up it; a plastered wall stands on a stone plinth.
  float wcode = q.y < 0.55 && mat < 0.5 ? 2.0 : mat;
  vec4 wm;
  vec2 wl = wallLayer(wcode, wm);
  vec4 wt = wcode > 4.5 ? detailTex(detailExtra, q * wl.x) : wcode > 3.5 ? detailTex(detailRoofs, q * wl.x) : detailTex(detailWalls, q * wl.x);
  k *= detailK(wt, wm, wl.y * fade);
#endif
  if (q.y < 0.55) k *= 0.7;
#ifdef WORN
  // A wall with a front of 2077 has its own streaks, blocks and sills (\`wall-wear.ts\`).
  if (meta.y > ${WORN_MARK - 0.5} && meta.y < ${WORN_TOP}.0 && !${TOWN_WALL}) return albedo * k;
#endif
  k -= 0.09 * step(0.6, vnoise(vec2(q.x * 0.7 + seed * 40.0, q.y * 0.07)));
  if (storey < 0.05) return albedo * k;
  float ground = storey * 1.25;
  float u = fract(q.x / bay);
  if (q.y < ground) {
    if (style < 1.5 || (style > 2.5 && style < 3.5)) {
      float line = gridLine(q.y, 0.42, 0.022) * near;
      k -= 0.16 * line;
#ifdef PAINTED
      drawnLine = line;
#endif
    }
  } else if (style < 3.5) {
    float fy = fract((q.y - ground) / storey);
    if (style < 1.5 && seed > 0.45) k += 0.09 * (1.0 - step(0.07, min(u, 1.0 - u)));
    float inBay = step(0.24, u) * step(u, 0.76);
    float lintel = inBay * step(0.81, fy) * step(fy, 0.88);
    float sill = inBay * step(0.17, fy) * step(fy, 0.22);
    k += 0.18 * max(lintel, sill) * near;
  }
#ifdef DETAIL
  // Large-panel blocks (ADR-0092 stage 3): a joint at each storey and
  // every second bay, between the windows.
  if (mat > 2.5 && mat < 3.5 && style > 5.5 && style < 6.5 && q.y > ground) {
    k -= 0.2 * max(gridLine(q.y - ground, storey, 0.02), gridLine(q.x, bay * 2.0, 0.02)) * near;
  }
#endif
  return albedo * k;
}

/** Window rectangle of a style in the cell (u across the bay, fy up the storey). */
float facadeWindow(float style, float u, float fy) {
  if (style < 1.5) return step(0.3, u) * step(u, 0.7) * step(0.24, fy) * step(fy, 0.8);
  if (style < 2.5) return step(0.1, u) * step(u, 0.9) * step(0.25, fy) * step(fy, 0.84);
  if (style < 3.5) return step(0.28, u) * step(u, 0.72) * step(0.2, fy) * step(fy, 0.86);
  if (style < 4.5) {
    // Lancet: a tall slot with a pointed head.
    float x = abs(u - 0.5) / 0.14;
    float head = 0.9 - 0.1 * x * x;
    return step(x, 1.0) * step(0.14, fy) * step(fy, head);
  }
  if (style < 5.5) return step(0.04, u) * step(u, 0.96) * step(0.56, fy) * step(fy, 0.8);
  return step(0.2, u) * step(u, 0.8) * step(0.3, fy) * step(fy, 0.76);
}

/**
 * Glass of the windows and shop fronts: rgb, a = mask; glow = how much of it is self-lit. The wall between the panes leaves
 * before anything of a window is worked out, from afar with the windows' mean. Nothing here may take a derivative or read a
 * texture: past those returns the pixels of one quad go different ways, and the card would have no neighbour to measure by.
 */
vec4 facadeGlass(vec2 q, vec2 meta, vec3 n, vec3 v, float dist, float night, out float glow) {
  glow = 0.0;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  if (storey < 0.05 || style > 15.5 || abs(n.y) > 0.5) return vec4(0.0);
  float ground = storey * 1.25;
  float church = step(3.5, style) * step(style, 4.5);
  if (q.y < ground && shop > 0.5 && church < 0.5) {
    float sb = bay * (fract(seed * 3.1) > 0.5 ? 1.0 : 2.0);
    float fronts = q.x / sb;
    float c = floor(fronts);
    float u = fract(fronts);
    float top = ground - 0.85;
    float vit = step(0.05, u) * step(u, 0.95) * step(0.45, q.y) * step(q.y, top);
    if (vit < 0.5) return vec4(0.0);
    vec3 dark = ${DARK_GLASS};
${shopDark("its", "night")}
${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night", "its")}
    vec3 shopCol = ${SHOP_LIGHT};
${shopLine("    float shutter = step(0.8, hash(vec2(c, seed * 7.0))) * night;", "night", "its")}
    float lit = (1.0 - shutter) * (0.5 + 0.5 * night);
    float fall = clamp((q.y - 0.45) / max(top - 0.45, 0.5), 0.0, 1.0);
    vec3 col = mix(dark, shopCol * mix(1.2, 0.7, fall), lit);
    // Goods on shelves behind the glass.
    col *= 1.0 - 0.3 * step(0.55, fract(q.y / 0.5)) * step(0.4, hash(vec2(c, floor(q.y / 0.5)))) * lit;
    float frame = max(gridLine(u * sb, sb * 0.5, 0.035), gridLine(q.y - top + 0.55, 100.0, 0.03));
    col = mix(col, vec3(0.025, 0.03, 0.04), frame);
    if (shutter > 0.5) col = vec3(0.11, 0.12, 0.14) * (0.8 + 0.2 * step(0.5, fract(q.y / 0.12)));
#ifdef PAINTED
    if (shutter > 0.5) col *= wallDab;
#endif
    glow = lit * (1.0 - frame);
    return vec4(col, 1.0);
  }
  if (church > 0.5 && q.y > ground) return vec4(0.0);
  float storeys = (q.y - ground) / storey;
  float row = church > 0.5 ? 0.0 : floor(storeys) + 1.0;
  float fy = church > 0.5 || q.y < ground ? q.y / ground : fract(storeys);
  float bays = q.x / bay;
  float c = floor(bays);
  float u = fract(bays);
  float rect = facadeWindow(style, u, fy);
  // Gate of a tenement: one bay of the ground floor is a dark passage into the courtyard.
  float gate = 0.0;
  if (row < 0.5 && style < 1.5 && abs(c - 1.0) < 0.5) {
    gate = step(0.35, hash(vec2(seed, 3.0)));
    rect = max(rect * (1.0 - gate), gate * step(0.16, u) * step(u, 0.84) * step(q.y, ground * 0.8) * step(0.0, q.y));
  }
  float detail = 1.0 - smoothstep(120.0, 240.0, dist);
  // The wall between the windows.
  if (rect < 0.5 && detail >= 1.0) return vec4(0.0);
  vec3 dark = ${DARK_GLASS};
  float share = (0.34 + 0.28 * fract(seed * 7.7)) * night;
#ifdef DUSK
  // Fewer homes lit (ADR-0143 P1b); a church's lancets keep theirs, still and whole.
  if (church < 0.5) share *= ${DUSK_HOMES};
#endif
  // Far away: the average glow of the grid instead of single windows.
  vec3 avg = mix(dark, vec3(1.0, 0.72, 0.42), share * 0.8);
  if (detail <= 0.0) {
    glow = share * 0.3;
    return vec4(avg, 0.3);
  }
  float floorOn = step(0.22, hash(vec2(row, seed * 91.0)));
  float r = hash(vec2(c, row) + seed * 137.0);
  float lit = step(1.0 - share, r) * floorOn * step(0.5, row + church);
${LIT_HOMES_GLSL}
  vec3 litCol = vec3(0.0);
  if (lit > 0.0) {
    litCol = ${HOME_LIGHT};
    // Curtains and a half-drawn blind in some lit windows.
    litCol *= 1.0 - 0.45 * step(0.6, hash(vec2(c * 3.0, row))) * step(0.5, u);
#ifdef DUSK
    if (church < 0.5) litCol *= homeDim(c, row, seed, dist);
#endif
  }
  float mx = abs(u - 0.5) * bay;
#ifdef ${ROOMS}
${LAMPED_GLSL}
  if (lamped && gate < 0.5) {
    lit = night;
    litCol = vec3(${LAMPED.color.join(", ")});
  }
  vec3 col = mix(church + gate > 0.5 ? dark : kept * ${FAR_PANES.glass}, litCol, lit);
  float mullion = (1.0 - step(${FAR_PANES.half}, mx)) * step(style, 3.5);
  float transom = ${FAR_PANES.bars};
  if (gate < 0.5) col = mix(col, kept * ${FAR_PANES.steel}, max(mullion, transom) * detail);
#else
  float mullion = (1.0 - step(0.03, mx)) * step(style, 3.5);
  float transom = (1.0 - step(0.03 / storey, abs(fy - 0.66))) * step(style, 1.5);
  vec3 col = mix(dark, litCol, lit);
  col = mix(col, vec3(0.03, 0.035, 0.045), max(mullion, transom) * detail);
#endif
  float mask = mix(0.3, rect, detail);
  glow = mix(share * 0.3, rect * lit, detail);
  return vec4(mix(avg, col, detail), mask);
}
#endif
`;

const rgb = (hex: string): readonly [number, number, number] => {
  const n = parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * A flight of the map's steps (G-840): its colours, its surface codes and where it turns into
 * one ramp. Past `far` (m from the camera) the vertex stage lifts each tread's back edge and each
 * riser's foot by uv2.y, up the flight's nosings, and the treads take the mean colour of a tread
 * and a riser of the norm: no row of dark risers, no ink line on each, from about 70 m on (the steps of a flight read clearly to some 60 m).
 * The tread is the squares' granite (`SURFACE_COLOR.square`, G-850): on the orthophoto the castle's
 * stairs are as light as Plac Zamkowy. The riser is the same stone, dark mostly by the light on it;
 * the fifth it is darker of its own keeps the edges where the light falls on both alike.
 */
export const STEP_LOOK = {
  tread: "#8f8d83",
  riser: "#727169",
  code: { tread: 9, riser: 10, cheek: 11 },
  far: [65, 75],
  /** The stone's shade, its lighter patches and its stains: fainter than the bare ground's, so a flight is as light as the square it goes down to (G-850). */
  mottle: { stone: 0.96, patch: 0.06, stain: 0.04 },
} as const;

const glslVec3 = (c: readonly number[]): string => `vec3(${c.map((v) => v.toFixed(4)).join(", ")})`;
const tread = normTread(STEP_NORM.riser);
/** The colour of a flight from far: a tread's and a riser's, by their share of the flight's run up. */
const STEPS_MEAN = rgb(STEP_LOOK.tread).map((t, i) => (t * tread + (rgb(STEP_LOOK.riser)[i] as number) * STEP_NORM.riser) / (tread + STEP_NORM.riser));

/**
 * The vertex stage's part for a flight (`STEP_LOOK`): from `far` the flight lies on its ramp. The
 * normal is the ramp's for the geometry buffer, so the line art finds no crease at a riser; the
 * shading takes a tread's up and a riser's face near, and the ramp's far.
 */
export const STEPS_VERTEX_GLSL = /* glsl */ `
#ifdef MAP_GROUND
uniform vec3 cameraPosition;
void stepsMorph(inout vec3 wp, inout vec3 n, vec2 meta) {
  float code = floor(meta.x + 0.5);
  if (code < ${STEP_LOOK.code.tread - 0.5}) return;
  float far = smoothstep(${STEP_LOOK.far[0].toFixed(1)}, ${STEP_LOOK.far[1].toFixed(1)}, length(cameraPosition - wp));
  vec3 face = code < ${STEP_LOOK.code.riser - 0.5} ? vec3(0.0, 1.0, 0.0) : normalize(vec3(n.x, 0.0, n.z) + vec3(1e-5, 0.0, 0.0));
  wp.y += meta.y * far;
  n = normalize(mix(face, n, far));
}
#endif
`;

const ASPHALT = layerGlsl("asphalt_02");
const PAVEMENT = layerGlsl("concrete_pavement");
const GRASS = layerGlsl("grass_path_2");
const EARTH = layerGlsl("forest_ground_04");
const GRANITE = layerGlsl("granite_tile");
const SETTS = layerGlsl("cobblestone_floor_08");
const BALLAST = layerGlsl("gray_rocks");
const COURSE = WALL_PAINT.course;

/**
 * The detail layer of a ground surface (ADR-0092): terrain the forest floor, a road its asphalt,
 * a sidewalk and a footway concrete slabs in the surface's own axes, a square granite, grass its
 * turf, the Old Town's setts the grain of granite setts over their own pattern, a railway its ballast;
 * steps keep their own. Returns albedo's factor.
 */
const GROUND_DETAIL_GLSL = /* glsl */ `
#ifdef DETAIL
float groundDetail(float code, vec2 q, vec2 w, float dist) {
  float fade = 1.0 - smoothstep(60.0, 160.0, dist);
  if (code > 7.5) return 1.0;
  if (code > 6.5) return detailK(detailTex(detailExtra, w * ${BALLAST.scale}.x), ${BALLAST.mask}, ${BALLAST.scale}.y * fade);
  if (code > 3.5 && code < 4.5) return detailK(detailTex(detailExtra, w * ${SETTS.scale}.x), ${SETTS.mask}, ${SETTS.scale}.y * fade);
  if (code > 2.5 && code < 3.5) return detailK(detailTex(detailRoofs, q * ${GRANITE.scale}.x), ${GRANITE.mask}, ${GRANITE.scale}.y * fade);
  bool slabs = (code > 1.5 && code < 2.5) || code > 4.5 && code < 5.5;
  vec2 l = code < 0.5 ? ${EARTH.scale} : code < 1.5 ? ${ASPHALT.scale} : slabs ? ${PAVEMENT.scale} : ${GRASS.scale};
  vec4 m = code < 0.5 ? ${EARTH.mask} : code < 1.5 ? ${ASPHALT.mask} : slabs ? ${PAVEMENT.mask} : ${GRASS.mask};
  return detailK(detailTex(detailGround, (slabs ? q : w) * l.x), m, l.y * fade);
}
#endif
`;

/**
 * Ground surfaces: uv = metres in the surface's box (along, across), uv2.x = surface code
 * (0 terrain, 1 road, 2 sidewalk, 3 square, 4 cobble, 5 footway, 6 grass, 7 rail, 8 kerb, 9 a
 * step's tread, 10 its riser, 11 a flight's side), uv2.y = width of a long strip (a railway's sleepers) or 0, on a
 * step its lift onto the flight's ramp (`STEP_LOOK`); road markings are geometry (ADR-0052).
 */
export const GROUND_GLSL = `${GROUND_DETAIL_GLSL}
#ifdef MAP_GROUND
vec3 groundPaint(vec3 albedo, vec2 q, vec2 meta, vec3 p, float dist) {
  float code = floor(meta.x + 0.5);
  float near = 1.0 - smoothstep(25.0, 75.0, dist);
  vec2 w = p.xz;
  float k = 1.0;
  // The joints and the like.
  float line = 0.0;
#ifdef PAINTED
  settsClear(w);
#endif
  if (code > ${STEP_LOOK.code.tread - 0.5}) {
    // A flight: the stone's mottle, and from far the mean of its treads and risers.
    albedo = mix(albedo, ${glslVec3(STEPS_MEAN)}, smoothstep(${STEP_LOOK.far[0].toFixed(1)}, ${STEP_LOOK.far[1].toFixed(1)}, dist));
    k = ${STEP_LOOK.mottle.stone.toFixed(2)} + ${STEP_LOOK.mottle.patch.toFixed(2)} * step(0.5, vnoise(w * 0.35)) - ${STEP_LOOK.mottle.stain.toFixed(2)} * step(0.7, vnoise(w * 1.7));
  } else if (code < 0.5) {
    k = 0.82 + 0.18 * step(0.5, vnoise(w * 0.35)) - 0.08 * step(0.7, vnoise(w * 1.7));
  } else if (code < 1.5) {
    k = 0.92 + 0.08 * step(0.6, vnoise(w * 0.3)) - 0.1 * step(0.74, vnoise(w * 0.07 + 3.0));
  } else if (code < 2.5) {
    // Sidewalk slabs of a metre, each its own shade (the comic version keeps them drawn, 19.11).
    line = max(gridLine(q.x, 1.0, 0.018), gridLine(q.y, 1.0, 0.018)) * near;
    k -= 0.24 * line;
    k += 0.06 * (hash(floor(q)) - 0.5);
  } else if (code < 3.5) {
    // Granite slabs in running bond.
    vec2 g = vec2(q.x / 1.2 + 0.5 * step(0.5, fract(q.y / 1.2)), q.y / 0.6);
    line = max(gridLine(g.x, 1.0, 0.015), gridLine(g.y, 1.0, 0.03)) * near;
    k -= 0.14 * line;
    k += 0.08 * (hash(floor(g)) - 0.5);
    // Bands of a darker stone every 6 m.
    k -= 0.07 * step(0.5, fract(q.y / 6.0)) * step(fract(q.y / 6.0), 0.6);
  } else if (code < 4.5) {
    // Old Town setts: small stones in courses, every stone its own shade.
    vec2 g = vec2(w.x / 0.2 + 0.5 * step(0.5, fract(w.y / 0.24)), w.y / 0.12);
    vec2 f = fract(g);
    float joint = 1.0 - step(0.12, min(min(f.x, 1.0 - f.x) * 1.6, min(f.y, 1.0 - f.y) * 0.9));
    k = 0.8 + 0.35 * hash(floor(g));
    float fine = 1.0 - smoothstep(12.0, 35.0, dist);
#ifdef PAINTED
    fine *= settsSeen;
#endif
    k = mix(0.95, k, fine) - 0.3 * joint * fine;
    // Every stone is drawn, not its joints alone: the brush would run their shades together.
    line = fine;
#ifdef PAINTED
    // To the last trace of them, or they would end at a line across the square.
    line = step(${WALL_PAINT.least}, fine);
    float course = coursesSeen * (1.0 - smoothstep(12.0, 35.0, dist)) * gridLine(w.y, ${COURSE.every}, courseHalf) * step(hash(vec2(floor(w.x / ${COURSE.dash}), floor(w.y / ${COURSE.every} + 0.5))), ${COURSE.on});
    k -= ${COURSE.dark} * course;
    line = max(line, step(${WALL_PAINT.least}, course));
#endif
  } else if (code < 5.5) {
    vec2 g = w / 0.3;
    float fine = 1.0 - smoothstep(12.0, 35.0, dist);
    line = max(gridLine(g.x, 1.0, 0.05), gridLine(g.y + 0.5 * step(0.5, fract(g.x * 0.5)), 1.0, 0.05)) * fine;
    k -= 0.14 * line;
  } else if (code < 6.5) {
    k = 0.75 + 0.3 * step(0.5, vnoise(w * 0.5)) + 0.12 * step(0.7, vnoise(w * 3.1));
  } else if (code < 7.5) {
    k = 0.8 + 0.2 * vnoise(w * 4.0);
    float sleeper = step(0.62, fract(q.x / 0.65)) * (1.0 - step(1.3, abs(q.y)));
    k = mix(k, 0.55, sleeper);
    float rail = step(0.68, abs(q.y)) * (1.0 - step(0.76, abs(q.y)));
    if (rail > 0.5) return vec3(0.62, 0.64, 0.68);
  }
#ifdef DETAIL
  k *= groundDetail(code, q, w, dist);
#endif
${NEON_DRAWN_GLSL}#ifdef PAINTED
  drawnLine = line;
  k *= dabAt(w);
#endif
  return albedo * k;
}
#endif
`;
