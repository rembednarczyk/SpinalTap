import { Constants, RawTexture, type Scene } from "../babylon";
import { FILM, SEEN } from "./film-curve";
import { WALL_PAINT } from "./wall-paint";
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
  /** The bare brick: metres of a tile of the two noises, their weights, how much more there is at the foot (to so high), and the edge; before it the plaster darkens from. Under the neons how much of their hue a brick takes, and how much lighter it is than they leave it. */
  brick: { size: [11, 2.7], weight: [0.66, 0.28], foot: 0.13, footTo: 2.6, less: 0.05, edge: [0.735, 0.741], from: 0.71, dark: 0.5, dim: "#5a2f33", pale: "#8a4a3e", joint: "#6d6470", tile: [0.26, 0.075], gap: [0.003, 0.009], lit: 0.3, night: 1.5 },
  /** The plaster's thickness: the shadow of its upper edge on the brick, metres and how dark. */
  lip: { high: 0.045, dark: 0.45 },
  /** Metres of a tile of the cracks, how dark they are, and from which sum of the brick's noise they open. */
  crack: { size: 3, dark: 0.6, from: [0.56, 0.68] },
  /** The damp at the foot: whole at, none over (m), how ragged, how dark; and down the pipe: half its width (m). */
  damp: { foot: [-0.3, 2.2], ragged: 1.6, dark: 0.35, pipe: 0.75, pipeDark: 0.45, pipeOff: 0.25 },
  /** The streaks of the stucco: metres of a tile along and up, from, whole, paint, and how much of them a trim has: whole, a front of pilasters was all icicles. */
  streak: { size: [1.3, 9], from: 0.55, to: 0.82, tint: [0.55, 0.5, 0.62], trim: 0.45 },
  /** The net: metres of its tile, from which height, on how many houses it is not, its rib and its field, the light on its edges, and by night the power of all of it: the light of the neons and the dusk flatten a drawing to half. */
  net: { size: 2.3, up: [4.4, 4.8], none: 0.22, rib: 1.36, field: 0.74, relief: 1, night: 1.9, seen: [2, 5], wide: 0.098 },
  /** The blocks of the ground floor: a course and a block (m), the joint's half width, its shade, the light of a block's upper edge and the shade of its lower one, the tone, and to which height a jamb has them (m); and how much of them is left where the shops' boards hang. */
  block: { high: 0.42, long: 0.84, joint: 0.016, dark: 0.68, edge: 0.05, light: 1.6, shade: 0.62, tone: 0.92, seen: [2, 5], foot: 2.3, board: 0.4 },
  /** The stucco: how much of a grey as bright as the house is in it, and how much of the noise. */
  stucco: { grey: 0.35, from: 0.82, more: 0.36, size: 6 },
  /** By day the sun burns plaster and stucco to one white: the plaster a tone down, the stucco less; and what brings a stucco darker than its wall back over it. */
  day: { plaster: 0.8, stucco: 1, overlit: 3 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const screen = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const W = WALL_WEAR;
const GAMMA = f(1 / FILM.gamma);
const EYE = `vec3(${SEEN.map(f).join(", ")})`;
const tex = (at: string): string => `texture2D(${WEAR_SAMPLER}, ${at})`;

export const WALL_WEAR_GLSL = /* glsl */ `
#if defined(${WORN}) && defined(FACADE)
uniform sampler2D ${WEAR_SAMPLER};

/** 1 where the wall is bare, and its brick: for \`wearLit\`. */
float wearBare = 0.0;
vec3 wearBrick = vec3(1.0);

/** How much of the wall has lost its plaster here: over the brick's edge it is bare. */
float wearLoss(vec2 q, float house) {
  return ${f(W.brick.weight[0])} * ${tex(`q / ${f(W.brick.size[0])} + house`)}.r + ${f(W.brick.weight[1])} * ${tex(`q / ${f(W.brick.size[1])} + house`)}.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)};
}

#ifdef NEON
/** The bare brick under the neons: they paint a house in the one hue of its plaster (\`neonHouse\`), in which a brick by a yellow lantern was olive as mould; it keeps its own, with a share of the light's. By day no neon paints it. */
vec3 wearLit(vec3 house, vec3 lit, float night) {
  if (wearBare * night <= 0.0) return house;
  vec3 own = wearBrick / max(dot(wearBrick, ${EYE}), 0.001);
  vec3 seen = mix(own, lit / max(dot(lit, ${EYE}), 0.001), ${f(W.brick.lit)});
  return mix(house, dot(house, ${EYE}) * ${f(W.brick.night)} * seen, wearBare * night);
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

/** The wear of a wall or a trim of a house of 2077 over its paint; q = metres along it and up from the ground floor, night 0..1; dim = how much the dusk took of the plaster's light: of a brick's nothing. */
vec3 wallWear(vec3 albedo, vec2 q, vec2 meta, vec3 n, float night, inout float dim) {
  float code = floor(meta.y + 0.0005);
  if (code < ${f(WORN_MARK - 0.5)} || code > ${f(WORN_TOP)} || abs(n.y) > 0.5) return albedo;
  float more = floor(code / ${f(WORN_MARK)});
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  vec2 px = max(fwidth(q), vec2(0.00001));
  float streak = ${tex(`q / vec2(${two(W.streak.size)}) + house`)}.g;
  streak = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, streak);
  vec3 streaked = mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), streak);
  if (style + shop < 0.5 && storey < 0.05 && fract(fract(meta.y) * 256.0) < 0.65) {
    // A trim.
    vec3 k = vec3(mix(${f(W.day.stucco)} * (more > 1.5 ? ${f(W.day.overlit)} : 1.0), 1.0, night));
    // Down by the street a jamb and a pedestal are of blocks too, and as damp.
    float low = 1.0 - smoothstep(${f(W.block.foot - 0.05)}, ${f(W.block.foot)}, q.y);
    float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
    float lined = low * smoothstep(${two(W.block.seen)}, ${f(8 * W.block.joint)} / px.y);
    k *= 1.0 - ${f(W.block.dark)} * lined * (1.0 - smoothstep(${f(W.block.joint)}, ${f(W.block.joint)} + px.y, abs(jy)));
    k *= 1.0 - ${f(W.damp.dark)} * (1.0 - smoothstep(${two(W.damp.foot)}, q.y + 0.4));
#ifndef PAINTED
    k *= (${f(W.stucco.from)} + ${f(W.stucco.more)} * ${tex(`q / ${f(W.stucco.size)} + 0.21 + house`)}.g) * mix(vec3(1.0), streaked, ${f(W.streak.trim)});
#endif
    return wearStucco(albedo) * pow(k, vec3(${GAMMA}));
  }
  float ground = storey * 1.25;
  vec4 s1 = ${tex(`q / ${f(W.brick.size[0])} + house`)};
  vec4 s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
  float loss = ${f(W.brick.weight[0])} * s1.r + ${f(W.brick.weight[1])} * s2.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)};
  float blocks = storey > 0.05 && style < 3.5 && q.y < ground - 0.05 ? 1.0 : 0.0;
  vec3 k = vec3(mix(${f(W.day.plaster)}, 1.0, night));

  // The net over the ground floor, its ribs lit from above.
  float up = max(${f(W.net.up[0])}, ground);
  float has = step(${f(W.net.none)}, fract(seed * 37.7)) * smoothstep(up, up + ${f(W.net.up[1] - W.net.up[0])}, q.y) * smoothstep(0.08, 0.22, s1.r);
  float fine = smoothstep(${two(W.net.seen)}, ${f(W.net.wide)} / max(px.x, px.y));
  vec2 nq = q / ${f(W.net.size)};
  float rib = smoothstep(0.10, 0.22, ${tex("nq")}.a);
  float net = mix(1.0, mix(${f(W.net.field)}, ${f(W.net.rib)}, rib), has * fine);
#ifndef ${WORN_LITE}
  net *= 1.0 + ${f(W.net.relief)} * has * fine * (${tex("nq - vec2(0.003, 0.005)")}.a - ${tex("nq + vec2(0.003, 0.005)")}.a);
#endif
  k *= pow(max(net, 0.05), mix(1.0, ${f(W.net.night)}, night));

  // The blocks of the ground floor.
  if (blocks > 0.5) {
    vec2 b = q / vec2(${f(W.block.long)}, ${f(W.block.high)});
    b.x += 0.5 * mod(floor(b.y), 2.0);
    vec2 at = (fract(b + vec2(0.0, 0.5)) - 0.5) * vec2(${f(W.block.long)}, ${f(W.block.high)});
    at.x = (0.5 - abs(fract(b.x) - 0.5)) * ${f(W.block.long)};
    float seen = smoothstep(${two(W.block.seen)}, ${f(2 * W.block.joint)} / max(px.x, px.y) * 4.0);
    // A shop's board is glass on some fronts: a joint would run through its letters.
    if (shop > 0.5) seen *= mix(${f(W.block.board)}, 1.0, smoothstep(${f(WALL_PAINT.board.half)}, ${f(WALL_PAINT.board.half + WALL_PAINT.board.edge)}, abs(q.y - ground + ${f(WALL_PAINT.board.under)})));
    float joint = 1.0 - smoothstep(${f(W.block.joint)}, ${f(W.block.joint)} + max(px.x, px.y), min(abs(at.y), at.x));
    // Under a joint the block's upper edge has the light, over it the lower one the shade.
    float edge = at.y < 0.0 && at.y > -${f(W.block.edge)} ? ${f(W.block.light)} : at.y > 0.0 && at.y < ${f(W.block.edge)} ? ${f(W.block.shade)} : 1.0;
    k *= ${f(W.block.tone)} * mix(1.0, mix(edge, 1.0 - ${f(W.block.dark)}, joint), seen);
    albedo = wearStucco(albedo);
  }

  // The damp at the foot, down the drainpipe and under the sills.
  float damp = ${f(W.damp.dark)} * (1.0 - smoothstep(${two(W.damp.foot)}, q.y + (s2.r - 0.5) * ${f(W.damp.ragged)}));
  float pipe = more < 1.5 ? -99.0 : more < 2.5 ? ${f(W.damp.pipeOff)} : (more - 2.0) * bay - ${f(W.damp.pipeOff)};
  damp = max(damp, ${f(W.damp.pipeDark)} * (1.0 - smoothstep(0.1, ${f(W.damp.pipe)}, abs(q.x - pipe) + (s2.g - 0.5) * 0.8)));
  k *= mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), damp / ${f(W.damp.dark)} * 0.7);

  // The cracks, and the plaster off its brick.
  float bare = 1.0 - blocks;
  float crack = ${tex(`q / ${f(W.crack.size)} + house`)}.b;
  k *= 1.0 - ${f(W.crack.dark)} * crack * bare * smoothstep(${two(W.crack.from)}, loss);
  k *= 1.0 - ${f(W.brick.dark)} * bare * smoothstep(${f(W.brick.from)}, ${f(W.brick.edge[0])}, loss);
  float soft = max(0.5 * fwidth(loss), ${f((W.brick.edge[1] - W.brick.edge[0]) / 2)});
  float edge = ${f((W.brick.edge[0] + W.brick.edge[1]) / 2)};
  float off = bare * smoothstep(edge - soft, edge + soft, loss);
  vec3 worn = albedo * pow(k, vec3(${GAMMA}));
  if (off <= 0.0) return worn;
  vec3 brick = wearBricks(q, px) * pow((1.0 - damp) * (0.75 + 0.5 * s2.r), ${GAMMA});
#ifndef ${WORN_LITE}
  // The upper edge of the plaster throws its shade on the brick.
  brick *= 1.0 - ${f(W.lip.dark)} * (1.0 - smoothstep(edge - soft, edge + soft, wearLoss(q + vec2(-0.4, 1.0) * ${f(W.lip.high)}, house)));
#endif
  wearBare = off;
  wearBrick = brick;
  dim = mix(dim, 1.0, off);
  return mix(worn, brick, off);
}
#endif
`;

/** After the dusk's paint of a wall and before the brush's coat. */
export const WALL_WORN_GLSL = /* glsl */ `#ifdef ${WORN}
#ifdef NEON
  albedo = wallWear(albedo, vUV, vUV2, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonDim);
#else
  float wornDim = 1.0;
  albedo = wallWear(albedo, vUV, vUV2, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), wornDim);
#endif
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
