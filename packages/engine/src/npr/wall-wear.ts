import { Constants, RawTexture, type Scene } from "../babylon";
import { FILM, SEEN } from "./film-curve";
import { NEON_LOOK } from "./neon-look";
import { PAINT_SAMPLER, WALL_PAINT } from "./wall-paint";
import { wearPattern } from "./wall-wear-pattern";
import { WORN_MARK, WORN_TOP } from "./worn-mark";

/**
 * The worn walls of the houses with a front of 2077 (ADR-0143 P3a-3, `?look=elewacje`): the plaster fallen off down to the
 * brick, cracks round it, damp at the foot and down the drainpipe, the blocks of the ground floor, the stucco of Lublin's
 * net over it and the lighter stucco of the trims. Patterns and numbers are the vision's (`docs/plany/karta-wizji.md`,
 * "Ściana"), in linear light, applied with the film's gamma as in `wall-paint.ts`; nothing here needs the brush. Which
 * walls: `WORN_MARK` in uv2.y (`facade2077/worn.ts`).
 */

/** The define of the facades' program with the fronts of 2077. */
export const WORN = "WORN";
/** And on a phone: the same patterns without their relief. */
export const WORN_LITE = "WORN_LITE";
/** The sampler of the patterns: r the vision's noise of 4 cells, g that of 14, b the cracks of the plaster, a how high the net stands; tiled. */
export const WEAR_SAMPLER = "wearSampler";

export const WALL_WEAR = {
  /** The bare brick: metres of a tile of the two noises, their weights, how much more there is at the foot (to so high), and the edge; before it the plaster darkens from. Under the neons how much of their hue a brick takes, and how much lighter it is than they leave it, how much of its hue is its own; a red house, whose brick is near its plaster, loses more of it by `red`. The mist of an amber lantern over a dark red is olive: a bare brick keeps so much of its own hue through it, up to so far (m); and over the first storey's windows, under their hoods, none is bare so high (m). */
  brick: { size: [11, 2.7], weight: [0.66, 0.28], foot: 0.13, footTo: 2.6, less: 0.05, red: 0.045, redFrom: [1.1, 1.2], edge: [0.735, 0.741], from: 0.71, dark: 0.5, dim: "#5a2a30", pale: "#8a3c3c", joint: "#70606c", tile: [0.26, 0.075], gap: [0.003, 0.009], lit: 0.04, night: 1.24, hue: 0.9, air: 0.9, airFar: [70, 130], hood: 0.22 },
  /** The plaster's thickness: the shadow of its upper edge on the brick, metres and how dark. */
  lip: { high: 0.045, dark: 0.45 },
  /** Metres of a tile of the cracks, how dark they are, and from which sum of the brick's noise they open. */
  crack: { size: 3, dark: 0.8, from: [0.5, 0.62] },
  /** The coat of the plaster, laid on with a trowel: metres of a tile of the strokes (0.4 m wide, 1 m long) and how soft they are read, the weights of the strokes, of the two noises and of the runs in it, from, whole, its dark and its light, and how much of it there is by day and on a trim. */
  coat: { size: 3.4, soft: 1, weight: [0.66, 0.18, 0.08, 0.08], from: 0.2, to: 0.8, dark: 0.76, light: 1.56, day: 1.2, trim: 0.5 },
  /** The ochre of the deepest houses (blue over red in their paint, from and from which on not), which the neons turn to a dark red: a calm wall, with so much of the net and of the coat, and by night so much darker, so much less of its brick bare, and that brick so dark. */
  calm: { from: [0.5, 0.55], net: 0.25, coat: 0.65, tone: 0.72, less: 0.045, brick: 0.65 },
  /** The damp: how much of the light it takes and in which colours; at the foot its ragged edge (m, and how ragged) and how high its haze goes; down the pipe the same from its middle; and from the ends of the sills: past the jamb, how far its edge wanders, the width it fades over, its length (m). */
  damp: { tint: [0.98, 1.04, 0.86], foot: 0.6, edge: [0.85, 1.2], ragged: 0.9, haze: 2.2, pipe: 0.65, pipeEdge: [0.2, 0.3], pipeHaze: 0.75, pipeOff: 0.25, sill: 0.42, sillOff: 0.12, sillWander: 0.3, sillWide: 0.22, sillLong: [0.6, 1.2] },
  /** The streaks of the stucco: metres of a tile along and up, from, whole, paint, and how much of them a trim has: whole, a front of pilasters was all icicles. */
  streak: { size: [1.3, 9], from: 0.55, to: 0.82, tint: [0.55, 0.5, 0.62], trim: 0.8 },
  /**
   * The net: metres of its tile, from which height, on how many houses it is not, its rib and its field, the light on its edges,
   * and by night the power of all of it: the light of the neons and the dusk flatten a drawing to half. On the open wall it is
   * a worn ghost of itself: it shows in patches (their two noises, how far a stroke of the coat wipes their edge, from, whole),
   * soft by so many mipmaps, and ends before a window's frame (m from the glass; `hood` higher over the first storey's).
   */
  net: { size: 2.3, up: [4.4, 4.8], none: 0.2, rib: 1.2, field: 0.91, relief: 0.8, reach: 0.008, soft: 2, patch: [0.55, 0.45], wipe: 0.5, shown: [0.46, 0.56], keep: [0.2, 0.42], hood: 0.4, night: 1.9, seen: [1.2, 3], wide: 0.098 },
  /** The blocks of the ground floor and of the corners over it: a course and a block (m), the joint's half width and how far it wanders, its shade, the light of a block's upper edge and the shade of its lower one, how far apart the blocks' own tones are, how big a corner is knocked off (m), the tone of all, from how far they show, and to which height a jamb has them (m); how much of them is left where the shops' boards hang; and the corner's long and short stones (m), and how much lighter they are than the wall. */
  block: { high: 0.42, long: 0.84, joint: 0.0125, wander: 0.007, dark: 0.55, edge: 0.035, light: 1.18, shade: 0.86, own: 0.2, chip: [0.03, 0.085], tone: 0.98, seen: [2, 5], sight: 0.19, foot: 2.3, board: 0.7, quoin: [0.34, 0.54], proud: 1.14 },
  /** The stucco: how much of a grey as bright as the house is in it, how much of the noise, and how much lighter it is by night; the plinth band by `band`. On a phone a frame is only painted round a window, by the neons: the wear keeps so far off the pane (m), and by night the frame has this light in place of the coat (`phone`). */
  stucco: { grey: 0.35, from: 0.82, more: 0.36, size: 6, night: 1.55, phone: 1.65, band: 1.2, keep: 0.19 },
  /** By day the sun burns plaster and stucco to one white: the plaster a tone down, the stucco less; and what brings a stucco darker than its wall back over it. In the shade the plaster keeps its tone, and the stucco and the brick are lighter: a brick so much of the plaster at the least. */
  day: { plaster: 0.8, stucco: 1, overlit: 3, shade: { plaster: 1, stucco: 1.9, brick: 1.05 } },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const screen = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const W = WALL_WEAR;
const GAMMA = f(1 / FILM.gamma);
const EYE = `vec3(${SEEN.map(f).join(", ")})`;
const tex = (at: string, soft = 0): string => `texture2D(${WEAR_SAMPLER}, ${at}${soft ? `, ${f(soft)}` : ""})`;

export const WALL_WEAR_GLSL = /* glsl */ `
#if defined(${WORN}) && defined(FACADE)
uniform sampler2D ${WEAR_SAMPLER};
#ifndef PAINTED
uniform sampler2D ${PAINT_SAMPLER};
#endif

/** 1 where the wall is bare, and its brick: for \`wearLit\`. */
float wearBare = 0.0;
vec3 wearBrick = vec3(1.0);
/** How dark that brick is on a calm house. */
float wearKiln = 1.0;
/** What the wear leaves of the light of a wall under the neons, whose knee would flatten it to half: for \`wearLit\`. */
vec3 wearTone = vec3(1.0);
/** And by day in the shade and in the sun. */
vec2 wearDay = vec2(1.0);

/** The hue of the bare brick, as bright as 1. */
vec3 wearHue() {
  return mix(vec3(1.0), wearBrick / max(dot(wearBrick, ${EYE}), 0.001), ${f(W.brick.hue)});
}

/** How much of the wall has lost its plaster here: over the brick's edge it is bare. */
float wearLoss(vec2 q, float house, float more) {
  return ${f(W.brick.weight[0])} * ${tex(`q / ${f(W.brick.size[0])} + house`)}.r + ${f(W.brick.weight[1])} * ${tex(`q / ${f(W.brick.size[1])} + house`)}.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)} + more;
}

#ifdef NEON
/** The bare brick under the neons: they paint a house in the one hue of its plaster (\`neonHouse\`), in which a brick by a yellow lantern was olive as mould; it keeps its own, with a share of the light's. By day no neon paints it. */
vec3 wearLit(vec3 house, vec3 lit, float night) {
  house *= mix(vec3(1.0), wearTone, night);
  if (wearBare * night <= 0.0) return house;
  vec3 seen = mix(wearHue(), lit / max(dot(lit, ${EYE}), 0.001), ${f(W.brick.lit)});
  return mix(house, dot(house, ${EYE}) * ${f(W.brick.night)} * wearKiln * seen, wearBare * night);
}
#endif

/** Bricks in a running bond, their joints gone where they are too fine to draw. */
vec3 wearBricks(vec2 q, vec2 px) {
  vec2 p = q / vec2(${two(W.brick.tile)});
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 e = min(fract(p), 1.0 - fract(p)) * vec2(${two(W.brick.tile)});
  float seen = 1.0 - smoothstep(0.12, 0.35, max(px.y / ${f(W.brick.tile[1])}, px.x / ${f(W.brick.tile[0])}));
  float joint = (1.0 - smoothstep(${f(W.brick.gap[0])}, ${f(W.brick.gap[1])} + 0.5 * max(px.x, px.y), min(e.x, e.y))) * seen;
  vec3 c = mix(${screen(W.brick.dim)}, ${screen(W.brick.pale)}, mix(0.5, hash(floor(p) + 3.0), seen));
  return mix(c, ${screen(W.brick.joint)}, joint);
}

/** A stucco of the house's plaster: greyer, as bright. */
vec3 wearStucco(vec3 c) {
  return mix(c, max(c.r, max(c.g, c.b)) * vec3(1.0, 0.95, 1.02), ${f(W.stucco.grey)});
}

/** A block: at.y metres over the nearest level joint, at.x from the nearest upright one, id = which block, rough = a noise, seen = how much of its drawing is left from here. A thin joint that wanders, corners knocked off, the light on the upper edge, the shade on the lower one, and a tone of its own. */
float wearBlock(vec2 at, vec2 id, float rough, float px, float seen) {
  float wander = (rough - 0.5) * ${f(2 * W.block.wander)};
  float joint = 1.0 - smoothstep(${f(W.block.joint)}, ${f(W.block.joint)} + px, min(abs(at.y + wander), at.x + wander));
  joint = max(joint, 0.6 * smoothstep(0.5, 0.62, rough) * (1.0 - smoothstep(${two(W.block.chip)}, length(at) + wander)));
  float edge = at.y < 0.0 && at.y > -${f(W.block.edge)} ? ${f(W.block.light)} : at.y > 0.0 && at.y < ${f(W.block.edge)} ? ${f(W.block.shade)} : 1.0;
  return mix(1.0, mix(edge * (1.0 + ${f(W.block.own)} * (hash(id + 11.0) - 0.5)), 1.0 - ${f(W.block.dark)}, joint), seen);
}

/** The tones of a wall by day, in the shade and in the sun, linear; by night 1. */
vec2 wearSunned(float shade, float sun, float night) {
  return mix(pow(vec2(shade, sun), vec2(${GAMMA})), vec2(1.0), night);
}

/** What the wear k (linear) leaves of a paint: under the neons none of it here, it goes to \`wearTone\`. */
vec3 wearLight(vec3 k, float power, float night) {
  vec3 tone = pow(max(k, 0.0), vec3(power * ${GAMMA}));
#ifdef NEON
  wearTone = tone;
  return mix(tone, vec3(1.0), night);
#else
  return tone;
#endif
}

/** The wear of a wall or a trim of a house of 2077 over its paint; q = metres along it and up from the ground floor, night 0..1; hue = the plaster before the dusk; dim = how much the dusk took of the plaster's light: of a brick's nothing. */
vec3 wallWear(vec3 albedo, vec2 q, vec2 meta, vec3 n, float night, vec3 hue, inout float dim) {
  float code = floor(meta.y + 0.0005);
  if (code < ${f(WORN_MARK - 0.5)} || code > ${f(WORN_TOP)} || abs(n.y) > 0.5) return albedo;
  float more = floor(code / ${f(WORN_MARK)});
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  vec2 px = max(fwidth(q), vec2(0.00001));
  float power = mix(1.0, ${f(W.net.night)}, night);
  float runs = ${tex(`q / vec2(${two(W.streak.size)}) + house`)}.g;
  float streak = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, runs);
  vec4 s1 = ${tex(`q / ${f(W.brick.size[0])} + house`)};
  vec4 s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
  float stroke = texture2D(${PAINT_SAMPLER}, q / ${f(W.coat.size)} + house, ${f(W.coat.soft)}).g;
  float calm = 1.0 - smoothstep(${two(W.calm.from)}, hue.b / max(hue.r, 0.001));
  float coat = mix(${f(W.coat.dark)}, ${f(W.coat.light)}, smoothstep(${f(W.coat.from)}, ${f(W.coat.to)}, ${f(W.coat.weight[0])} * stroke + ${f(W.coat.weight[1])} * s1.g + ${f(W.coat.weight[2])} * s2.r + ${f(W.coat.weight[3])} * runs));
  coat = mix(1.0, coat, mix(${f(W.coat.day)}, 1.0, night) * mix(1.0, ${f(W.calm.coat)}, calm * night));
  // The damp at the foot, its edge ragged.
  float level = q.y + (s2.r - 0.5) * ${f(W.damp.ragged)} + (runs - 0.5) * 0.12;
  float damp = ${f(W.damp.foot)} * (0.35 * (1.0 - smoothstep(0.0, ${f(W.damp.haze)}, level)) + 0.65 * (1.0 - smoothstep(${two(W.damp.edge)}, level)));
  vec3 streaked = mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), streak);
  if (style + shop < 0.5 && storey < 0.05 && fract(fract(meta.y) * 256.0) < 0.65) {
    // A trim.
    vec3 k = vec3(mix(1.0, ${f(W.stucco.night)}, night) * mix(1.0, coat, ${f(W.coat.trim)}));
    wearDay = wearSunned(${f(W.day.shade.stucco)}, ${f(W.day.stucco)} * (more > 1.5 && more < 2.5 ? ${f(W.day.overlit)} : 1.0), night);
    // The plinth band: stones of the house, no stucco; the board under a shop window is smooth. No streaks on either.
    bool band = more > 2.5;
    if (band) k = vec3(${f(W.stucco.band)});
    // Down by the street a jamb and a pedestal are of blocks too, and as damp.
    float low = 1.0 - smoothstep(${f(W.block.foot - 0.05)}, ${f(W.block.foot)}, q.y);
    float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
    float lined = more > 3.5 ? 0.0 : low * smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / px.y);
    float jx = band ? (0.5 - abs(fract(q.x / ${f(W.block.long)} + 0.5 * mod(floor(q.y / ${f(W.block.high)}), 2.0)) - 0.5)) * ${f(W.block.long)} : 1.0;
    k *= wearBlock(vec2(jx, jy), floor(vec2(band ? q.x / ${f(W.block.long)} + 0.5 * mod(floor(q.y / ${f(W.block.high)}), 2.0) : 0.0, q.y / ${f(W.block.high)})), s2.g, max(px.x, px.y), lined);
    k *= 1.0 - damp * vec3(${two(W.damp.tint)});
#ifndef PAINTED
    k *= (${f(W.stucco.from)} + ${f(W.stucco.more)} * ${tex(`q / ${f(W.stucco.size)} + 0.21 + house`)}.g) * mix(vec3(1.0), streaked, band ? 0.0 : ${f(W.streak.trim)});
#endif
    return (band ? albedo : wearStucco(albedo)) * wearLight(k, power, night);
  }
  float ground = storey * 1.25;
  // Over the ground floor: how far from the glass of its window (m), and the same with the hoods of the first storey.
  float open = 9.0;
  float hooded = 9.0;
  vec2 cell = vec2(q.x / max(bay, 0.05), (q.y - ground) / max(storey, 0.05));
  vec4 pane = style < 1.5 ? vec4(0.2, 0.24, 0.8, 1.0) : style < 2.5 ? vec4(0.4, 0.25, 0.84, 1.0) : vec4(0.22, 0.2, 0.86, 1.0);
  bool windows = style < 3.5 && q.y > ground && bay > 0.05;
  if (windows) {
    float high = fract(cell.y);
#ifdef ${WORN_LITE}
    float hood = 0.0;
#else
    float hood = cell.y < 1.0 ? ${f(W.brick.hood)} : 0.0;
#endif
    float past = (abs(fract(cell.x) - 0.5) - pane.x) * bay;
    open = max(past, max((pane.y - high) * storey, (high - pane.z) * storey - hood));
    hooded = max(past, max((pane.y - high) * storey, (high - pane.z) * storey - (cell.y < 1.0 ? ${f(W.net.hood)} : 0.0)));
  }
  // Neither the brick nor the net runs over a frame: on a phone it is only painted.
#ifdef ${WORN_LITE}
  float free = step(${f(W.stucco.keep)}, open);
  coat = mix(coat, ${f(W.stucco.phone)}, (1.0 - step(${f(NEON_LOOK.frame)}, open)) * night);
#else
  float free = smoothstep(0.03, 0.05, open);
#endif
  float red = ${f(W.brick.red)} * smoothstep(${two(W.brick.redFrom)}, hue.r / max(hue.g, 0.001)) * (1.0 - smoothstep(0.8, 0.88, hue.b / max(hue.r, 0.001))) - ${f(W.calm.less)} * calm;
  float loss = ${f(W.brick.weight[0])} * s1.r + ${f(W.brick.weight[1])} * s2.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)} + red;
  float blocks = storey > 0.05 && style < 3.5 && q.y < ground - 0.05 ? 1.0 : 0.0;
  vec3 k = vec3(coat * mix(1.0, ${f(W.calm.tone)}, calm * night));
  wearDay = wearSunned(${f(W.day.shade.plaster)}, ${f(W.day.plaster)}, night);

  // The mark of the wall: how many bays long it is, and at which end its drainpipe runs.
  float bays = floor((more - 1.0) / 3.0);
  float ends = more - 1.0 - 3.0 * bays;
  float fromEnd = min(q.x, bays > 0.5 ? bays * bay - q.x : 99.0);

  // The stones of the house's corners, long and short by turns.
  float course = floor(q.y / ${f(W.block.high)});
  float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
  float stone = min(mix(${two(W.block.quoin)}, mod(course, 2.0)), max(0.3 * bay - 0.2, 0.0));
  float quoin = windows && calm < 0.5 ? 1.0 - smoothstep(0.0, max(px.x, 0.01), fromEnd - stone) : 0.0;
  float drawn = smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / max(px.x, px.y));

  // What is left of the net over the ground floor, its ribs lit from above.
  float up = max(${f(W.net.up[0])}, ground);
  float shown = ${f(W.net.patch[0])} * s1.g + ${f(W.net.patch[1])} * s2.r + ${f(W.net.wipe)} * (stroke - 0.5);
  float has = step(${f(W.net.none)}, fract(seed * 41.3)) * smoothstep(up, up + ${f(W.net.up[1] - W.net.up[0])}, q.y) * smoothstep(${two(W.net.shown)}, shown);
  has *= smoothstep(${two(W.net.keep)}, hooded) * smoothstep(0.05, 0.25, fromEnd - stone) * free * mix(1.0, ${f(W.calm.net)}, calm);
  float fine = smoothstep(${two(W.net.seen)}, ${f(W.net.wide)} / max(px.x, px.y));
  vec2 nq = q / ${f(W.net.size)};
  float rib = smoothstep(0.06, 0.4, ${tex("nq", W.net.soft)}.a);
  float net = mix(1.0, mix(${f(W.net.field)}, ${f(W.net.rib)}, rib), has * fine);
#ifndef ${WORN_LITE}
  net *= 1.0 + ${f(W.net.relief)} * has * fine * (${tex(`nq - ${f(W.net.reach)} * vec2(0.5, 0.86)`, W.net.soft)}.a - ${tex(`nq + ${f(W.net.reach)} * vec2(0.5, 0.86)`, W.net.soft)}.a);
#endif
  k *= net;

  // The blocks of the ground floor.
  if (blocks > 0.5) {
    vec2 b = vec2(q.x / ${f(W.block.long)} + 0.5 * mod(course, 2.0), course);
    // A shop's board is glass on some fronts: a joint would run through its letters.
    if (shop > 0.5) drawn *= mix(${f(W.block.board)}, 1.0, smoothstep(${f(WALL_PAINT.board.half)}, ${f(WALL_PAINT.board.half + WALL_PAINT.board.edge)}, abs(q.y - ground + ${f(WALL_PAINT.board.under)})));
    k *= ${f(W.block.tone)} * wearBlock(vec2((0.5 - abs(fract(b.x) - 0.5)) * ${f(W.block.long)}, jy), floor(b), s2.g, max(px.x, px.y), drawn);
    albedo = wearStucco(albedo);
  } else if (quoin > 0.0) {
    k *= mix(1.0, ${f(W.block.proud)} * wearBlock(vec2(max(stone - fromEnd, 0.0), jy), vec2(floor(q.x / bay + 0.5), course), s2.g, max(px.x, px.y), drawn), quoin);
    albedo = mix(albedo, wearStucco(albedo), quoin);
  }

  // The damp down the drainpipe and from the ends of the sills.
  float pipe = ends < 0.5 ? -99.0 : ends < 1.5 ? ${f(W.damp.pipeOff)} : bays * bay - ${f(W.damp.pipeOff)};
  float beside = abs(q.x - pipe) + (s2.g - 0.5) * 0.35;
  damp = max(damp, ${f(W.damp.pipe)} * (0.4 * (1.0 - smoothstep(0.1, ${f(W.damp.pipeHaze)}, beside)) + 0.6 * (1.0 - smoothstep(${two(W.damp.pipeEdge)}, beside))));
  if (windows) {
    float under = (pane.y - fract(cell.y)) * storey;
    float side = fract(cell.x) - 0.5;
    float past = (abs(side) - pane.x) * bay - ${f(W.damp.sillOff)} + (0.6 * s2.g + 0.4 * runs - 0.5) * ${f(2 * W.damp.sillWander)};
    float run = mix(${two(W.damp.sillLong)}, hash(floor(cell) + vec2(step(0.0, side) * 7.0, house)));
    damp = max(damp, ${f(W.damp.sill)} * smoothstep(0.0, 0.1, under) * (1.0 - smoothstep(0.2 * run, run, under + 0.5 * (s2.r - 0.5))) * (1.0 - smoothstep(0.03, ${f(W.damp.sillWide)}, abs(past))));
  }
  k *= 1.0 - damp * vec3(${two(W.damp.tint)});

  // The cracks, and the plaster off its brick.
  float bare = (1.0 - blocks) * free;
  float crack = ${tex(`q / ${f(W.crack.size)} + house`)}.b;
  k *= 1.0 - ${f(W.crack.dark)} * crack * bare * smoothstep(${two(W.crack.from)}, loss);
  k *= 1.0 - ${f(W.brick.dark)} * bare * smoothstep(${f(W.brick.from)}, ${f(W.brick.edge[0])}, loss);
  float soft = max(0.5 * fwidth(loss), ${f((W.brick.edge[1] - W.brick.edge[0]) / 2)});
  float edge = ${f((W.brick.edge[0] + W.brick.edge[1]) / 2)};
  float off = bare * smoothstep(edge - soft, edge + soft, loss);
  float plaster = dot(albedo, ${EYE});
  vec3 worn = albedo * wearLight(k, power, night);
  if (off <= 0.0) return worn;
  vec3 brick = wearBricks(q, px) * pow((1.0 - damp) * (0.75 + 0.5 * s2.r), ${GAMMA});
#ifndef ${WORN_LITE}
  // The upper edge of the plaster throws its shade on the brick.
  brick *= 1.0 - ${f(W.lip.dark)} * (1.0 - smoothstep(edge - soft, edge + soft, wearLoss(q + vec2(-0.4, 1.0) * ${f(W.lip.high)}, house, red)));
#endif
  wearBare = off;
  wearBrick = brick;
  wearKiln = mix(1.0, ${f(W.calm.brick)}, calm);
  wearTone = mix(wearTone, vec3(1.0), off);
  // In the shade by day the brick is no darker than its plaster, or it was a smear of dirt.
  wearDay = mix(wearDay, vec2(mix(max(1.0, ${f(W.day.shade.brick)} * plaster / max(dot(brick, ${EYE}), 0.001)), 1.0, night), 1.0), off);
  dim = mix(dim, 1.0, off);
  return mix(worn, brick, off);
}
#endif
`;

/** After the dusk's paint of a wall and before the brush's coat. */
export const WALL_WORN_GLSL = /* glsl */ `#ifdef ${WORN}
#ifdef NEON
  albedo = wallWear(albedo, vUV, vUV2, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, neonDim);
#else
  float wornDim = 1.0;
  albedo = wallWear(albedo, vUV, vUV2, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), albedo, wornDim);
#endif
#endif
`;

/** Once the sun on a wall is known, before the light: its tones by day. */
export const WALL_WORN_DAY_GLSL = /* glsl */ `#if defined(${WORN}) && defined(FACADE)
  albedo *= mix(wearDay.x, wearDay.y, clamp(moon, 0.0, 1.0));
#endif
`;

/** After the mist: the brick's own hue through it. */
export const WALL_WORN_AIR_GLSL = /* glsl */ `#if defined(${WORN}) && defined(FACADE) && defined(NEON)
  color = mix(color, wearHue() * dot(color, ${EYE}), ${f(W.brick.air)} * wearBare * neonNight * (1.0 - glass.a) * (1.0 - smoothstep(${two(W.brick.airFar)}, dist)));
#endif
`;

/** The patterns on the graphics card, made once for a scene: 1.4 MB with its mipmaps at 512 texels to a side, 0.35 MB at a phone's 256. */
export const wearTexture = (scene: Scene, lite: boolean): RawTexture => {
  const size = lite ? 256 : 512;
  const t = new RawTexture(wearPattern(size), size, size, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.name = "wall-wear";
  t.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  return t;
};
