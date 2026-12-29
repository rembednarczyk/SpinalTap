import { FILM, SEEN } from "./film-curve";
import { TOWN_CODE } from "./town-mark";
import { WALL_WEAR, WEAR_SAMPLER, WORN, WORN_LITE } from "./wall-wear";
import { WORN_MARK } from "./worn-mark";

/**
 * The worn walls of the houses without a front of 2077 (ADR-0143 P3a-3, `?look=elewacje`): plaster off its brick with a clean
 * ragged edge, by the foot, the corners, the drainpipe and under the cornice, cracks that run to it, damp and a few runs of water;
 * on a block of slabs chips and rust at the joints. The patterns are those of the fronts (`wall-wear.ts`); how much of them there
 * is comes from the wall's state alone (`TOWN_CODE`). The house's own paint and its painted windows stay.
 */
export const TOWN_WEAR = {
  /** From how far the wear fades and where it is gone (m); on a phone. */
  far: [95, 150],
  near: [55, 90],
  /** The plaster is off where the noise is over `from` less `more` for a whole of the state, `old` more between the states `oldAt` and `ease` less for a whole over 1; at the places it goes first so much sooner; a shop's ground floor has so much of that. */
  loss: { from: 0.99, more: 0.1, old: 0.03, oldAt: [0.65, 1], ease: 0.04, place: 0.14, shop: 0.4 },
  /** From how many metres to a pixel on a piece smaller than a hand is left out, by a reading of the noise so many levels blurred, and how far that may be under the edge. */
  crumb: { from: [0.022, 0.03], blur: 2.5, slack: 0.012 },
  /** The plinth: how high it goes, how far down from there it chips and is damp (m), how much of the loss of a foot it has, and how light its brick is by the wall's. */
  plinth: { top: 0.55, reach: [0.06, 0.4], loss: 0.6, brick: 0.7 },
  /** The weights of the noises of 11 m, of 2.7 m and of 0.9 m: the last one frays the edge. */
  weight: [0.66, 0.28, 0.06],
  /** Where it goes first (m from the wall's end, from the drainpipe, under the cornice, up from the foot), and how much a corner of a sill counts. */
  corner: [0.15, 0.95],
  pipe: [0.1, 0.8],
  eaves: [0.15, 1.15],
  foot: [0.55, 2.1],
  sill: 0.6,
  /** How far it keeps off the glass (m): the painted frame is 13 cm. */
  keep: 0.17,
  /** How light its broken edge is, how dark a crack is and from how far outside it runs. */
  rim: 1.45,
  crack: { dark: 0.5, from: [-0.17, -0.07] },
  /** From this state on a wall is an old one: it has the patches and the chips of its high plinth, and its runs of water are so much stronger. */
  aged: { from: 0.99, runs: 1.13 },
  /** The bare patches of an old wall, one between two windows of the first storeys over its ground floor: one to so many metres of the wall, where in its share of it, among how many storeys, half its width and its height (m), and how frayed. */
  patch: { every: 10, at: [0.35, 0.3], rows: 2, size: [0.38, 0.5], fray: 0.8 },
  /** The chips of a high plinth: one to so many metres along and down, where in them (the first and how much further, along by shares and down in m), half its width at the least and how much more (m), how high it is by that, and how frayed. */
  chip: { every: [7, 2], along: [0.2, 0.6], down: [0.9, 0.4], half: [0.17, 0.13], high: 0.8, fray: 0.25 },
  /** The damp: at state 0, more of it for a whole of the state, and at the most. */
  damp: [0.16, 0.2, 0.5],
  /** The runs of water under the cornice: how much of them, how far down (m, and more by the noise); none on a phone. */
  runs: { much: 0.42, long: [0.9, 1.6] },
  /** Rubbed paint, by the corners, the plinth and the sills only: how light on a kept house and on a worn one, from which state to which, its share there, how far from them it goes (m), and the size of its strokes along and up (m): upright ones. */
  rub: { light: [0.085, 0.17], state: [0.6, 0.95], share: 0.4, reach: [0.4, 0.6], size: [1.9, 3.7] },
  /** How light the brick is over the fronts' own, and its turn on a phone, whose picture is a little yellower. */
  brick: 1.4,
  phone: [1.03, 0.95, 0.9],
  /** On a house the neons turn red: how its brick is turned, its joint, how light it is, how much lighter a joint, and how much less of that is left from so many metres to a pixel on. */
  ember: { turn: [1.16, 0.77, 0.86], joint: "#a57c62", light: 0.53, seam: 0.72, far: [0.012, 0.02, 0.25] },
  /** The slabs: from which noise they chip and how much sooner at a joint, how dark a chip is by day and how light by night, how far apart its rods are (m), the rust, how much of it covers and how light it is by night; how light a chip's broken edge is by night; the rust down an upright joint: half its width at the most (m), the metres of a tile of the noise that breaks it, from which of it on it is there and whole, and how far its edge is frayed (m). */
  slab: { from: 1.03, joint: 0.15, chip: [0.54, 0.36], bright: [1.1, 0.3], rod: 0.21, rust: "#7a4436", cover: 0.62, night: 1.47, rim: 1.75, run: { half: 0.125, tile: 5.5, from: [0.56, 0.82], fray: 0.2 } },
} as const;

const T = TOWN_WEAR;
const W = WALL_WEAR;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const screen = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const tex = (at: string): string => `texture2D(${WEAR_SAMPLER}, ${at} + house)`;
const EYE = `vec3(${SEEN.map(f).join(", ")})`;
const GAMMA = f(1 / FILM.gamma);
const BRICK_LIGHT = [W.brick.dim, W.brick.pale].reduce((s, hex) => s + SEEN.reduce((t, k, i) => t + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0) / 2, 0);

export const WALL_TOWN_GLSL = /* glsl */ `
#if defined(${WORN}) && defined(FACADE)
/** How far inside a bare spot p is (m from its edge), round its middle c, half as wide and as high as r. */
float townSpot(vec2 p, vec2 c, vec2 r) {
  return min(r.x, r.y) * (1.0 - length((p - c) / r));
}

/** How far inside a patch of an old wall q is (m): at every ten metres or so of the wall one of its piers has one. */
float townPatch(vec2 q, float bays, float bay, float ground, float storey, float floors, float house) {
  float pier = floor(q.x / bay + 0.5);
  float share = bays > 0.5 ? bays * bay / max(floor(bays * bay / ${f(T.patch.every)} + 0.5), 1.0) : ${f(T.patch.every)};
  float part = floor(pier * bay / share);
  float turn = hash(vec2(part + 0.5, house + bays));
  float chosen = max(floor((part + ${f(T.patch.at[0])} + ${f(T.patch.at[1])} * turn) * share / bay + 0.5), 1.0);
  if (abs(pier - chosen) > 0.5 || (bays > 0.5 && chosen > bays - 0.5)) return -9.0;
  float row = floor(hash(vec2(part + 7.5, house + bays)) * min(floors, ${f(T.patch.rows)})) + 0.5;
  return townSpot(q, vec2(pier * bay, ground + row * storey), vec2(${two(T.patch.size)}));
}

/** How far inside a chip of a high plinth it is (m), so far along and down from its upper edge. */
float townChip(vec2 at, float house) {
  vec2 every = vec2(${two(T.chip.every)});
  vec2 part = floor(at / every);
  vec2 turn = vec2(hash(part + house + 0.5), hash(part + house + 9.5));
  float half0 = ${f(T.chip.half[0])} + ${f(T.chip.half[1])} * turn.y;
  return townSpot(at, vec2((part.x + ${f(T.chip.along[0])} + ${f(T.chip.along[1])} * turn.x) * every.x, part.y * every.y + ${f(T.chip.down[0])} + ${f(T.chip.down[1])} * turn.y), vec2(half0, ${f(T.chip.high)} * half0));
}

/** The wear of a wall of the city over its paint; the arguments of \`wallWear\`, and dist = how far it is (m). */
vec3 townWear(vec3 albedo, vec2 q, vec2 meta, float alpha, vec3 n, float night, vec3 hue, float dist, inout float dim) {
#ifdef ${WORN_LITE}
  float seen = 1.0 - smoothstep(${two(T.near)}, dist);
#else
  float seen = 1.0 - smoothstep(${two(T.far)}, dist);
#endif
  if (seen <= 0.0 || abs(n.y) > 0.5) return albedo;
  float told = floor((${f(TOWN_CODE.from)} - alpha) * ${f(TOWN_CODE.steps)} + 0.5);
  float state = mod(told, ${f(TOWN_CODE.states)}) / ${f(TOWN_CODE.state)};
  told = floor(told / ${f(TOWN_CODE.states)});
  bool slab = mod(told, 2.0) > 0.5;
  float floors = floor(told / 2.0);
  float more = floor((meta.y + 0.0005) / ${f(WORN_MARK)});
  float bays = floor((more - 1.0) / 3.0);
  float ends = more - 1.0 - 3.0 * bays;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  vec2 px = max(fwidth(q), vec2(0.00001));
  float fine = max(px.x, px.y);
  vec4 s1 = ${tex(`q / ${f(W.brick.size[0])}`)};
  vec4 s2 = ${tex(`q / ${f(W.brick.size[1])}`)};
#ifdef ${WORN_LITE}
  // A phone has the foot's damp and what is bare, no runs of water: a third of the reads less.
  float runs = 0.5;
#else
  float runs = ${tex(`q / vec2(${two(W.streak.size)})`)}.g;
#endif

  // Where on the wall: from its end, its pipe, the cornice, the glass (m).
  float ground = storey * 1.25;
  bool low = q.y < ground;
  // The plinth, down from its upper edge.
  float down = storey < 0.05 && q.y < ${f(T.plinth.top + 0.01)} ? ${f(T.plinth.top)} - q.y : -1.0;
  bool plinth = down > -0.5;
  bool windows = storey > 0.05 && bay > 0.05 && style > 0.5 && (style < 3.5 || style > 5.5);
  float fromEnd = bays > 0.5 ? min(q.x, bays * bay - q.x) : 9.0;
  float top = storey > 0.05 && floors > 0.5 ? ground + floors * storey - q.y : 9.0;
  float beside = ends < 0.5 ? 9.0 : abs(q.x - (ends < 1.5 ? ${f(W.damp.pipeOff)} : bays * bay - ${f(W.damp.pipeOff)}));
  float open = 9.0;
  float under = 9.0;
  float side = 0.0;
  if (windows && !(low && shop > 0.5)) {
    float high = low ? ground : storey;
    vec3 pane = style < 1.5 ? vec3(0.2, 0.24, 0.8) : style < 2.5 ? vec3(0.4, 0.25, 0.84) : style < 3.5 ? vec3(0.22, 0.2, 0.86) : vec3(0.3, 0.3, 0.76);
    float fy = fract(low ? q.y / ground : (q.y - ground) / storey);
    side = (abs(fract(q.x / bay) - 0.5) - pane.x) * bay;
    under = (pane.y - fy) * high;
    open = max(side, max(under, (fy - pane.z) * high));
  }
  float corner = 1.0 - smoothstep(${two(T.corner)}, fromEnd);
  float pipe = 1.0 - smoothstep(${two(T.pipe)}, beside);
  float eaves = 1.0 - smoothstep(${two(T.eaves)}, top);
  float foot = 1.0 - smoothstep(${two(T.foot)}, q.y);
  if (plinth) foot = ${f(T.plinth.loss)} * (1.0 - smoothstep(${two(T.plinth.reach)}, down));
  float sill = under > 0.0 && under < 0.7 ? (1.0 - smoothstep(0.1, 0.45, abs(side))) * (1.0 - smoothstep(0.2, 0.7, under)) : 0.0;
  float place = max(max(corner, pipe), max(max(0.78 * eaves, foot), ${f(T.sill)} * sill));
  if (low && shop > 0.5) place *= ${f(T.loss.shop)};

  float noise = ${f(T.weight[0])} * s1.r + ${f(T.weight[1])} * s2.g;
#ifdef ${WORN_LITE}
  noise += ${f(T.weight[2] * 0.6)};
#else
  noise += ${f(T.weight[2])} * ${tex("q / 0.9")}.g;
#endif
  float joint = 0.0;
  float upright = 9.0;
  float below = 9.0;
  if (slab && windows) {
    float up = fract((q.y - ground) / storey) * storey;
    below = storey - up;
    upright = abs(fract(q.x / (2.0 * bay) + 0.5) - 0.5) * 2.0 * bay;
    joint = 1.0 - smoothstep(0.02, 0.32, min(min(up, below), upright));
  }
  float inside = slab ? noise + ${f(T.slab.joint)} * max(joint, 0.7 * max(corner, foot)) - (${f(T.slab.from)} - ${f(T.loss.more)} * state) : noise + ${f(T.loss.place)} * place - (${f(T.loss.from)} - ${f(T.loss.more)} * state - ${f(T.loss.old)} * smoothstep(${two(T.loss.oldAt)}, state) + ${f(T.loss.ease)} * max(state - 1.0, 0.0));
  if (plinth) inside = min(inside, 0.5 * (${f(T.plinth.reach[1])} - down));
#ifndef ${WORN_LITE}
  // From afar the crumbs go, whole: where the blurred noise is well under the edge there is no patch.
  if (fine > ${f(T.crumb.from[0])}) inside = min(inside, inside + ${f(T.weight[1])} * (texture2D(${WEAR_SAMPLER}, q / ${f(W.brick.size[1])} + house, ${f(T.crumb.blur)}).g - s2.g) + ${f(T.crumb.slack)} + 0.2 * (1.0 - smoothstep(${two(T.crumb.from)}, fine)));
#endif
  // An old wall has its patches, and its high plinth chips under the upper edge.
  bool aged = state > ${f(T.aged.from)};
  if (aged && !slab && plinth) inside = max(inside, ${f(W.kept.rise)} * (townChip(vec2(q.x, down), house) + ${f(T.chip.fray)} * (s2.g - 0.5)));
  if (aged && !slab && windows && floors > 0.5) inside = max(inside, ${f(W.kept.rise)} * (townPatch(q, bays, bay, ground, storey, floors, house) + ${f(T.patch.fray)} * (s2.g - 0.5)));
  inside = min(inside, ${f(W.kept.rise)} * (open - ${f(T.keep)}));
  float soft = max(${f(0.6 * W.kept.rise)} * fine, 0.001);
  float off = smoothstep(-soft, soft, inside) * seen;

  // The damp at the foot and down the pipe, and from the ends of the sills.
  float wet = min(${f(T.damp[0])} + ${f(T.damp[1])} * state, ${f(T.damp[2])});
  float level = q.y + (s2.r - 0.5) * ${f(W.damp.ragged)} + (runs - 0.5) * 0.12;
  float damp = 0.35 * (1.0 - smoothstep(0.0, ${f(W.damp.haze)}, level)) + 0.65 * (1.0 - smoothstep(${two(W.damp.edge)}, level));
  if (plinth) damp = 1.0 - smoothstep(0.1, 0.3, down + 0.5 * (s2.r - 0.5) + 0.12 * (runs - 0.5));
  float by = beside + (s2.g - 0.5) * 0.35;
  damp = max(damp, 0.4 * (1.0 - smoothstep(0.1, ${f(W.damp.pipeHaze)}, by)) + 0.6 * (1.0 - smoothstep(${two(W.damp.pipeEdge)}, by)));
#ifndef ${WORN_LITE}
  float past = side - ${f(W.damp.sillOff)} + (0.6 * s2.g + 0.4 * runs - 0.5) * ${f(2 * W.damp.sillWander)};
  damp = max(damp, 0.7 * (aged ? ${f(T.aged.runs)} : 1.0) * smoothstep(0.0, 0.1, under) * (1.0 - smoothstep(0.2, ${f(W.damp.sillLong[1])}, under + 0.8 * (s2.r - 0.5))) * (1.0 - smoothstep(0.03, ${f(W.damp.sillWide)}, abs(past))) * step(under, 3.0));
#endif
  damp *= wet;
  vec3 k = 1.0 - damp * vec3(${two(W.damp.tint)});
#ifndef ${WORN_LITE}
  // The runs of water under the cornice.
  float drip = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, runs) * (1.0 - smoothstep(0.35 * ${f(T.runs.long[0])}, ${f(T.runs.long[0])} + ${f(T.runs.long[1])} * s2.r, top)) * min(state, 1.5);
  k *= mix(vec3(1.0), vec3(${two(W.streak.tint)}), ${f(T.runs.much)} * (aged ? ${f(T.aged.runs)} : 1.0) * drip);
  // The paint rubbed off in upright strokes, close by the corners, the plinth and the sills.
  float rubAt = min(plinth ? 9.0 : min(fromEnd, windows || !low ? q.y - ${f(T.plinth.top)} : 9.0), under > 0.0 && side < 0.1 ? under : 9.0);
  float rubbed = coatLaid(coatRead(q / vec2(${two(T.rub.size)}) + 1.7 * house + 0.37), ${f(T.rub.share)} * (1.0 - smoothstep(${two(T.rub.reach)}, rubAt)));
  k *= 1.0 + mix(${two(T.rub.light)}, smoothstep(${two(T.rub.state)}, state)) * rubbed * (1.0 - smoothstep(0.03, 0.075, fine));
  float crack = ${tex(`q / ${f(W.crack.size)}`)}.b;
  float s = clamp(0.7 * fwidth(crack), 0.02, 0.45);
  k *= 1.0 - ${f(T.crack.dark)} * smoothstep(${f(W.kept.line)} - s, ${f(W.kept.line)} + s, crack) * smoothstep(${two(T.crack.from)}, inside) * min(0.4 + state, 1.0) * step(0.04, open);
#endif
  float rim = ${f(W.kept.rise)} * max(${f(W.kept.rim)}, 0.9 * fine);
  k *= mix(1.0, slab ? mix(${f(T.rim)}, ${f(T.slab.rim)}, night) : ${f(T.rim)}, smoothstep(-1.4 * rim, -rim, inside));

  float rust = 0.0;
  if (slab) {
    // A chip shows the rough inside of the slab and its rods; water draws their rust down from the joints.
    float chip = mix(pow(${f(T.slab.chip[0])} + ${f(T.slab.chip[1])} * s2.r, ${f(W.night)}), ${f(T.slab.bright[0])} + ${f(T.slab.bright[1])} * s2.r, night);
    k = mix(k, vec3(chip), off);
    float rod = abs(fract(q.y / ${f(T.slab.rod)} + house) - 0.5) * ${f(T.slab.rod)};
    rust = off * smoothstep(0.012, 0.03, inside) * (1.0 - smoothstep(0.011, 0.011 + fine, rod));
    float drop = ${tex("q / vec2(0.8, 7.0)")}.g;
    float run = smoothstep(0.7 - 0.07 * state, 0.8, drop) * (1.0 - smoothstep(0.1, 0.35 + 1.3 * s2.r, below));
    // Down an upright joint it runs a metre or two, wide and narrow by turns, and stops.
    float wide = smoothstep(${two(T.slab.run.from)}, ${tex(`vec2(0.31 * floor(q.x / (2.0 * bay) + 0.5) + 0.17, q.y / ${f(T.slab.run.tile)})`)}.r + 0.05 * state);
    float edge = upright - ${f(T.slab.run.half)} * wide + ${f(T.slab.run.fray)} * (0.6 - drop);
    run = max(run, step(0.02, wide) * (1.0 - smoothstep(-max(fine, 0.008), max(fine, 0.008), edge)));
    rust = max(rust, ${f(T.slab.cover)} * run * step(0.02, open)) * seen;
  }
  k = mix(vec3(1.0), k, seen);
  float plaster = dot(albedo, ${EYE});
  vec3 worn = albedo * wearLight(k, mix(1.0, ${f(W.night)}, night), night);
  if (slab) {
    if (rust <= 0.0) return worn;
    wearBare = rust;
    wearClay = rust;
    wearKiln = ${f(T.slab.night)};
    wearBrick = ${screen(T.slab.rust)};
    return mix(worn, wearBrick, rust);
  }
  if (off <= 0.0) return worn;

  float warm = 1.0 - smoothstep(${two(W.warm.from)}, hue.b / max(hue.r, 0.001));
  vec3 brick = wearBricks(q, px);
  float shade = pow((1.0 - damp) * (0.78 + 0.44 * s2.r), ${GAMMA});
  // On a house the neons turn red: a redder brick in a joint of a warm sand, or it was an olive net on a wall as light.
  vec3 ember = (brick + wearSeam * (${screen(T.ember.joint)} - ${screen(W.brick.joint)})) * vec3(${two(T.ember.turn)}) * shade;
  brick *= shade;
#ifndef ${WORN_LITE}
  // The upper edge of the plaster throws its shade on the brick.
  vec2 lip = q + wearLamp(n, night) * ${f(W.lip.high)};
  float over = inside + ${f(T.weight[1])} * (${tex(`lip / ${f(W.brick.size[1])}`)}.g - s2.g) + ${f(T.weight[2])} * (${tex("lip / 0.9")}.g - ${tex("q / 0.9")}.g);
  brick *= 1.0 - ${f(W.lip.dark)} * (1.0 - smoothstep(-soft, soft, over));
#endif
  brick *= mix(vec3(1.0), vec3(${two(W.brick.warm)}), warm * night) * mix(vec3(${two(W.brick.noon)}), vec3(1.0), night);
  wearBare = off;
  wearClay = off;
#ifdef ${WORN_LITE}
  brick *= vec3(${two(T.phone)});
#endif
  wearBrick = brick;
  wearKiln = ${f(T.brick)} * (plinth ? ${f(T.plinth.brick)} : 1.0) * mix(1.0, ${f(W.warm.brick)}, warm);
  float seam = 1.0 + wearSeam * mix(${two(W.brick.seam)}, warm);
  wearTone = mix(wearTone, vec3(seam), off);
  wearEmber = vec4(ember, ${f(T.ember.light)} * (1.0 + wearSeam * ${f(T.ember.seam)} * (1.0 - ${f(T.ember.far[2])} * smoothstep(${two(T.ember.far.slice(0, 2))}, fine))) / seam);
  wearDay = mix(wearDay, vec2(mix(max(1.0, mix(${f(W.day.shade.brick)}, ${f(W.day.shade.warm)}, warm) * plaster / ${f(BRICK_LIGHT)}), 1.0, night), mix(${f(W.day.brick ** (1 / FILM.gamma))}, 1.0, night)), off);
  dim = mix(dim, 1.0, off);
  return mix(worn, brick, off);
}
#endif
`;
