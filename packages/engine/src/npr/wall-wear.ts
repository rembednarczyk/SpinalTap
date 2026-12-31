import { FILM, SEEN } from "./film-curve";
import { NEON_LOOK } from "./neon-look";
import { TOWN_WALL } from "./town-mark";
import { PAINT_SAMPLER, WALL_PAINT } from "./wall-paint";
import { wallBlockGlsl } from "./wall-block";
import { wallBrickGlsl } from "./wall-brick";
import { WALL_INSERTS, wallInsertsGlsl } from "./wall-inserts";
import { WALL_COAT, wallCoatGlsl } from "./wall-coat";
import { LATTICE, wallLatticeGlsl } from "./wall-lattice";
import { WALL_NET, wallNetGlsl } from "./wall-net";
import { WALL_PHONE_GLSL } from "./wall-phone";
import { WALL_SPOTS_GLSL } from "./wall-spots";
import { EAVES, INSERT, INSERT_MARK, INSERT_UV, MURAL_MARK, WALL_CODE, WEAR_SAMPLER, WORN_MARK, WORN_SPOTS, WORN_TOP, clinicWall, muralPlain } from "./worn-mark";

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
/** The sampler of the patterns: r the vision's noise of 4 cells, g that of 14, b the cracks of the plaster, a how far inside the ribs of the net; tiled. */
export { WEAR_SAMPLER };

export const WALL_WEAR = {
  /** The bare brick: metres of a tile of the two noises, their weights, how much more there is at the foot (to so high), and the edge; before it the plaster darkens from. Under the neons how much of their hue a brick takes, and how much lighter it is than they leave it, how much of its hue is its own; a red house, whose brick is near its plaster, loses more of it by `red`. The mist of an amber lantern over a dark red is olive: a bare brick keeps so much of its own hue through it, up to so far (m); and over the first storey's windows, under their hoods, none is bare so high (m). A joint is `gap` wide each way (m), no less than `thin` of a pixel; every second one is left from `far` courses to a pixel on, and none is at `gone`; by night it is lighter by `seam`, on a warm house by the second. By day all of it is turned by `noon` and keeps so much of that hue in the picture (`noonHue`), or the violet light of a house's shade made it crimson; by night on a warm house it is turned by `warm`, or it was olive. */
  brick: { size: [11, 2.7], weight: [0.66, 0.28], foot: 0.13, footTo: 2.6, less: 0.05, red: 0.045, redFrom: [1.1, 1.2], edge: [0.735, 0.741], from: 0.71, dark: 0.5, dim: "#59332c", pale: "#8a4e43", joint: "#a8978c", tile: [0.26, 0.075], gap: 0.006, thin: 0.4, far: [0.2, 0.32], gone: [0.3, 0.45], noon: [1, 1.05, 1.01], noonHue: 0.92, warm: [1.05, 1.01, 1], lit: 0.04, seam: [0.3, 1.2], night: 1.24, hue: 0.8, air: 0.9, airFar: [70, 130], hood: 0.22 },
  /** The plaster's thickness: the shadow of its upper edge on the brick, metres and how dark. */
  lip: { high: 0.045, dark: 0.45 },
  /** Metres of a tile of the cracks, how dark they are, and from which sum of the brick's noise they open. */
  crack: { size: 3, dark: 0.8, from: [0.5, 0.62] },
  /** The wall's own colour: over which power its hue is stronger in the light tone and in the dark one, the cold a bluish house's dark takes, from and from which blue over red on; and by day. */
  hue: { light: 1.45, dark: 1.95, cold: [0.86, 0.96, 1.1], blue: [1.02, 1.12], day: 1.5 },
  /** A kept wall (state under 1) is bare in few places (`wall-spots.ts`): how fast the loss rises into one (of the noise to a metre), of which noises its edge is ragged (that of 67 cm, that of 19 and that of 6), how wide the broken plaster is pale round it (m) and how light, from how far outside a crack runs to it (m) and how wide and dark it is; how much of the damp is left at state 0, and how far a place keeps off a field of the net (m). */
  kept: { rise: 0.6, ragged: [0.5, 0.25, 0.25], rim: 0.02, bright: 1.6, crack: [-0.3, -0.12], line: 0.45, ink: 0.5, damp: 0.45, off: 0.12 },
  /** A warm plaster (blue over red in its paint, from and from which on not): by night so much of the light of the others, and its hue by lower powers, for the light tone and the dark. Under a green or an amber sign it turned to olive: from how much green over red on it goes back to its own hue, how much of it, and the power of that hue; and how dark its brick is, near its plaster in hue. */
  warm: { from: [0.66, 0.72], tone: 0.68, hue: [1.1, 1.4], olive: [0.62, 0.86], back: 0.92, own: [1.4, 2.1], red: [1.14, 0.93, 0.84], brick: 0.7 },
  /** From how much red over blue under the neons a house of the city is a red one, and whole. */
  ember: [0.85, 1.15],
  /** A grey plaster (green over red in its paint, from and whole, and over which it is a bluish one) is the silver house: its hue by night, light and dark, and by day, or by day it was a grey green. By a violet light it was the violet of its neighbour: under so much green over red it goes back to its own by so much. */
  silver: { from: [0.88, 0.93], until: [1.02, 1.06], night: [0.86, 1.07, 1.0], light: "#6e7ab4", dark: "#2d3464", cold: [1, 1.14], back: 0.8, noon: [0.86, 0.98, 1.16] },
  /** The ochre of the deepest houses (blue over red in their paint, from and from which on not), which the neons turn to a dark red: a calm wall, with so much of the coat in its light strokes and in its dark ones, and by night so much darker, so much less of its brick bare, and that brick so dark. */
  calm: { from: [0.5, 0.55], coat: [0.84, 0.63], tone: 0.55, less: 0.045, brick: 0.65 },
  /** The damp: how much of the light it takes and in which colours; at the foot its ragged edge (m, and how ragged) and how high its haze goes; down the pipe the same from its middle; and from the ends of the sills: past the jamb, how far its edge wanders, the width it fades over, its length (m). */
  damp: { tint: [0.98, 1.04, 0.86], foot: 0.6, edge: [0.85, 1.2], ragged: 0.9, haze: 2.2, pipe: 0.65, pipeEdge: [0.2, 0.3], pipeHaze: 0.75, pipeOff: 0.25, sill: 0.42, sillOff: 0.12, sillWander: 0.3, sillWide: 0.22, sillLong: [0.6, 1.2] },
  /** The streaks of the stucco: metres of a tile along and up, from, whole, paint, and how much of them a trim has: whole, a front of pilasters was all icicles. */
  streak: { size: [1.3, 9], from: 0.55, to: 0.82, tint: [0.55, 0.5, 0.62], trim: 0.8 },
  /** By night a drawing on the wall has this power: the light of the neons and the dusk flatten it to half. */
  night: 1.9,
  /** The blocks of the ground floor and of the corners over it: a course and a block (m), the joint's half width and how far it wanders, its shade, the light of a block's upper edge and the shade of its lower one, how far apart the blocks' own tones are, how big a corner is knocked off (m), the tone of all, from how far they show, and to which height a jamb has them (m); how much of them is left where the shops' boards hang; and the corner's long and short stones (m), and how much lighter they are than the wall. */
  block: { high: 0.42, long: 0.84, joint: 0.0125, wander: 0.007, dark: 0.6, edge: 0.024, light: 1.42, shade: 0.6, own: 0.26, chip: 0.085, tone: 0.98, seen: [2, 5], sight: 0.19, foot: 2.3, board: 0.4, quoin: [0.34, 0.54], proud: 1.14 },
  /** How light the belt of the net over the shop fronts is over the wall: it lies among the lighter stones of the ground floor. */
  belt: 1.4,
  /** How deep in the wall's own colour the ground floor is, its blocks and the belt alike. */
  low: 0.3,
  /** How high over the street the belt is (m), about: the light of the shop fronts goes by it. */
  beltAt: 3.8,
  /** And its hue by night, turned by what those windows spill on the blocks round it: without it it was bluer than its house; the silver one has its own. */
  beltHue: [1.2, 0.95, 1],
  /** The net's fields on the clinic: from which of its light to which a thread begins, how much more the ground's is taken down and the thread's up, and what turns the thread by night from the wall's blue to a pale stone; the same for all of its belt, by night and by day, for in the shade of the slab the sky made it a sharp blue, how much of the belt's hue is gone by day, and how dark the dirt on a field is. */
  lace: { from: [0.8, 1.1], ground: 0.84, thread: 1.12, hue: [1.35, 1.06, 0.9], belt: [1.22, 1, 0.98], noon: [1.35, 1.06, 0.72], grey: 0.55, dirt: 0.14 },
  /** Gilding: how much of its colour it keeps, and how much more by night. */
  gilt: [0.9, 1.7],
  /** The stucco: how much of a grey as bright as the house is in it, how much of the noise, and how much lighter it is by night; the plinth band by `band`. On a phone a frame is only painted round a window, by the neons: the wear keeps so far off the pane (m), and by night the frame has this light in place of the coat (`phone`), and under the cornice so much of the dark strokes (`eaves`). */
  stucco: { grey: 0.35, from: 0.82, more: 0.36, size: 6, night: 1.55, phone: 1.65, eaves: 0.72, band: 1.2, keep: 0.19 },
  /** By day the sun burns plaster and stucco to one white: the plaster a tone down, the stucco less; and what brings a stucco darker than its wall back over it; the brick a tone down too. In the shade the plaster keeps its tone, and the stucco and the brick are lighter: a brick so much of the plaster at the least, `warm` of a warm one, its joints lighter by as much as the brick is. */
  day: { plaster: 0.8, stucco: 1, overlit: 3, brick: 0.68, shade: { plaster: 1, stucco: 1.9, brick: 0.82, warm: 0.72 } },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const screen = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const W = WALL_WEAR;
const GAMMA = f(1 / FILM.gamma);
/** How light the bare brick is on the screen, without its joints: by them too its shade by day was one flat red. */
const BRICK_LIGHT = [W.brick.dim, W.brick.pale].reduce((s, hex) => s + SEEN.reduce((t, k, i) => t + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0) / 2, 0);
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
/** How much of a joint of it is here: the neons' knee flattens it. */
float wearSeam = 0.0;
/** How much of what is bare is brick, not steel. */
float wearClay = 0.0;
/** How dark that brick is on a warm house and on a calm one. */
float wearKiln = 1.0;
/** The brick of a wall of the city where the neons turn its house red, and how dark (\`wall-town.ts\`); none on a front of 2077. */
vec4 wearEmber = vec4(0.0);
/** What the wear leaves of the light of a wall under the neons, whose knee would flatten it to half: for \`wearLit\`. */
vec3 wearTone = vec3(1.0);
/** How deep in the wall's own colour it is, 0 its light tone .. 1 its dark one, on a wall alone. */
float wearDeep = 0.0;
float wearWall = 0.0;
/** How much higher a fragment's own metres are than it is over the street. */
float wearLift = 0.0;
/** How warm its plaster is, yellow, orange or red: the neons already turn it to a full red. */
float wearWarm = 0.0;
/** How much of the silver house it is, and the hue of its paint, as bright as 1. */
float wearSilver = 0.0;
vec3 wearOwn = vec3(1.0);
/** And by day in the shade and in the sun. */
vec2 wearDay = vec2(1.0);

/** The hue of the bare brick, as bright as 1. */
vec3 wearHue() {
  return mix(vec3(1.0), wearBrick / max(dot(wearBrick, ${EYE}), 0.001), ${f(W.brick.hue)});
}

/** A place on a wall in a hue of its own, as the bare brick, by \`share\` of it and \`light\` over what the neons leave of it. */
void wearKeep(vec3 hue, float share, float light) {
  wearBare = share;
  wearBrick = hue;
  wearKiln = light / ${f(W.brick.night)};
}

/** How much of the wall has lost its plaster here: over the brick's edge it is bare. */
float wearLoss(vec2 q, float house, float more) {
  return ${f(W.brick.weight[0])} * ${tex(`q / ${f(W.brick.size[0])} + house`)}.r + ${f(W.brick.weight[1])} * ${tex(`q / ${f(W.brick.size[1])} + house`)}.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)} + more;
}

/** A colour as light as it is, its hue stronger by the power k, a bluish one colder in its dark. */
vec3 wearRich(vec3 c, float k) {
  float top = max(c.r, max(c.g, c.b));
  vec3 hue = pow(max(c, 0.0) / max(top, 0.0001), vec3(k));
  hue *= mix(vec3(1.0), vec3(${two(W.hue.cold)}), wearDeep * smoothstep(${two(W.hue.blue)}, c.b / max(c.r, 0.0001)));
  return hue * dot(c, ${EYE}) / max(dot(hue, ${EYE}), 0.0001);
}

/** Turned by a hue, as light as before. */
vec3 wearTinted(vec3 c, vec3 hue, float k) {
  vec3 t = c * mix(vec3(1.0), hue, k);
  return t * dot(c, ${EYE}) / max(dot(t, ${EYE}), 0.0001);
}

#ifdef NEON
/** The bare brick under the neons: they paint a house in the one hue of its plaster (\`neonHouse\`), in which a brick by a yellow lantern was olive as mould; it keeps its own, with a share of the light's. By day no neon paints it. */
vec3 wearLit(vec3 house, vec3 lit, float night) {
  house = mix(house, wearRich(house, mix(mix(${f(W.hue.light)}, ${f(W.hue.dark)}, wearDeep), mix(${two(W.warm.hue)}, wearDeep), wearWarm)), wearWall * night);
  // A warm plaster by a green sign goes back to its own hue, and a grey one is silver.
  float olive = wearWarm * wearWall * night * smoothstep(${two(W.warm.olive)}, house.g / max(house.r, 0.0001));
  house = mix(house, dot(house, ${EYE}) * wearRich(wearOwn * vec3(${two(W.warm.red)}), mix(${two(W.warm.own)}, wearDeep)), ${f(W.warm.back)} * olive);
  house = wearTinted(house, vec3(${two(W.silver.night)}), wearSilver * wearWall * night);
  vec3 silver = mix(${screen(W.silver.light)}, ${screen(W.silver.dark)}, wearDeep);
  house = mix(house, silver * dot(house, ${EYE}) / dot(silver, ${EYE}), ${f(W.silver.back)} * wearSilver * wearWall * night * (1.0 - smoothstep(${two(W.silver.cold)}, house.g / max(house.r, 0.0001))));
  house = wearTinted(house, vec3(${two(W.beltHue)}), step(1.0, wearLift) * night * (1.0 - wearSilver));
  house *= mix(vec3(1.0), wearTone, night);
  if (wearBare * night <= 0.0) return house;
  float ember = step(0.001, wearEmber.a) * smoothstep(${two(W.ember)}, house.r / max(house.b, 0.0001));
  wearBrick = mix(wearBrick, wearEmber.rgb, ember);
  vec3 seen = mix(wearHue(), lit / max(dot(lit, ${EYE}), 0.001), ${f(W.brick.lit)});
  return mix(house, dot(house, ${EYE}) * ${f(W.brick.night)} * mix(wearKiln, wearEmber.a, ember) * seen, wearBare * night);
}
#endif

${wallBrickGlsl(W.brick, screen)}/** A stucco of the house's plaster: greyer, as bright. */
vec3 wearStucco(vec3 c) {
  return mix(c, max(c.r, max(c.g, c.b)) * vec3(1.0, 0.95, 1.02), ${f(W.stucco.grey)});
}

${wallNetGlsl(WEAR_SAMPLER, WORN_LITE)}${wallInsertsGlsl(WORN_LITE)}${wallLatticeGlsl(WEAR_SAMPLER)}${WALL_PHONE_GLSL}${wallCoatGlsl(PAINT_SAMPLER)}${WALL_SPOTS_GLSL}
${wallBlockGlsl(W.block)}/** The tones of a wall by day, in the shade and in the sun, linear; by night 1. */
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

/** The wear of a wall or a trim of a house of 2077 over its paint; q = metres along it and up from the ground floor, night 0..1; hue = the plaster before the dusk; alpha = the wall's code (\`wallAlpha\`); dim = how much the dusk took of the plaster's light: of a brick's nothing. */
vec3 wallWear(vec3 albedo, vec2 q, vec2 meta, float alpha, vec3 n, float night, vec3 hue, inout float dim) {
  float code = floor(meta.y + 0.0005);
  if (code < ${f(WORN_MARK - 0.5)} || code > ${f(WORN_TOP)} || abs(n.y) > 0.5) return albedo;
  // The patron saint's picture has its own paint (wall-mural.ts).
  if (code > ${f(WORN_MARK * MURAL_MARK - 0.5)} && code < ${f(WORN_MARK * MURAL_MARK + 0.5)} && meta.x < 0.5) return albedo;
  float more = floor(code / ${f(WORN_MARK)});
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float seed0 = floor(fract(meta.y) * 256.0);
  float house = seed0 * 0.137;
  vec2 px = max(fwidth(q), vec2(0.00001));
  vec2 qx = dFdx(q);
  vec2 qy = dFdy(q);
  float power = mix(1.0, ${f(W.night)}, night);
  float runs = ${tex(`q / vec2(${two(W.streak.size)}) + house`)}.g;
  float streak = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, runs);
  vec4 s1 = ${tex(`q / ${f(W.brick.size[0])} + house`)};
  vec4 s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
  vec2 lamp = wearLamp(n, night);
  // The wall's code: how worn it is, and where its fields of the net are.
  float told = floor((${f(WALL_CODE.from)} - alpha) * ${f(WALL_CODE.steps)} + 0.5);
  float state = told < -0.5 ? 0.5 : mod(told, ${f(WALL_CODE.states)}) / ${f(WALL_CODE.state)};
  float places = max(floor(told / ${f(WALL_CODE.states)}), 0.0);
  float rows = mod(places, ${f(WALL_CODE.rows)});
  bool under2 = mod(floor(places / ${f(WALL_CODE.rows)}), 2.0) > 0.5;
  bool tracks = mod(floor(places / ${f(2 * WALL_CODE.rows)}), 2.0) > 0.5;
  bool whole2 = tracks && under2;
  under2 = under2 && !tracks;
  float floors = floor(places / ${f(4 * WALL_CODE.rows)});
  float kept = clamp(1.0 - state, 0.0, 1.0);
  float calm = 1.0 - smoothstep(${two(W.calm.from)}, hue.b / max(hue.r, 0.001));
  wearWarm = 1.0 - smoothstep(${two(W.warm.from)}, hue.b / max(hue.r, 0.001));
  wearSilver = smoothstep(${two(W.silver.from)}, hue.g / max(hue.r, 0.001)) * (1.0 - smoothstep(${two(W.silver.until)}, hue.g / max(hue.r, 0.001)));
  wearOwn = hue / max(dot(hue, ${EYE}), 0.001);
  float dusky = mix(1.0, mix(mix(1.0, ${f(W.warm.tone)}, wearWarm), ${f(W.calm.tone)}, calm), night);
  float plain = ${f(WALL_COAT.tone[2])} * mix(${f(WALL_COAT.noon)}, 1.0, night);
  // The damp at the foot, its edge ragged.
  float level = q.y + (s2.r - 0.5) * ${f(W.damp.ragged)} + (runs - 0.5) * 0.12;
  float damp = ${f(W.damp.foot)} * (0.35 * (1.0 - smoothstep(0.0, ${f(W.damp.haze)}, level)) + 0.65 * (1.0 - smoothstep(${two(W.damp.edge)}, level))) * mix(1.0, ${f(W.kept.damp)}, kept);
  vec3 streaked = mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), streak);
  if (storey < 0.05 && more > ${f(INSERT_MARK.belt - 0.5)}) {
    // The belt of the net over the shop fronts, on the wall's own even tone.
    vec2 at = wearOwnAt(q);
    if (more > ${f(INSERT_MARK.lattice - 0.5)}) return wearLattice(at, vec2(bay, ${f(LATTICE.high / 2)}), vColor.rgb, lamp, max(px.x, px.y), qx, qy, night);
    if (more > ${f(INSERT_MARK.clean - 0.5)}) return wearLight(vec3(mix(1.0, ${f(W.stucco.night)}, night)), power, night) * wearStucco(albedo);
    if (more > ${f(INSERT_MARK.gilt - 0.5)}) {
      // Gilding keeps its own hue under the neons, as the brick does.
      wearBare = 1.0;
      wearBrick = albedo;
      // The neons bring all of it to one light: what is to be darker by night says by how much.
      wearKiln = 1.0 - bay;
      return wearLight(vec3(${f(W.gilt[0])}) * mix(1.0, ${f(W.gilt[1])}, night), power, night) * albedo;
    }
    if (more > ${f(INSERT_MARK.teeth - 0.5)}) {
      float toneT = wearTeeth(q.x, at.y, px.x);
      return wearLight(vec3(toneT), power, night) * wearStucco(albedo);
    }
    // How big a pixel is at its middle: it fades all at once.
    vec3 mid = vWorldPos - vec3(-n.z, 0.0, n.x) * at.x - vec3(0.0, at.y, 0.0);
    float px0 = px.y * length(cameraPosition - mid) / max(length(cameraPosition - vWorldPos), 0.01);
    vec2 belt = netBelt(at, floor(bay * 4.0 + 0.5), lamp, px, qx, qy, px0);
    wearWall = 1.0;
    wearLift = ${f(INSERT_UV.high - W.beltAt)};
    wearDeep = ${f(W.low)};
    wearDay = wearSunned(${f(W.day.shade.plaster)}, ${f(W.day.plaster)}, night);
    vec3 lace2 = mix(vec3(1.0), vec3(${two(W.lace.hue)}), smoothstep(${two(W.lace.from)}, belt.x) * night * (${clinicWall("vWorldPos")} ? 1.0 : 0.0));
    bool clinic2 = ${clinicWall("vWorldPos")};
    if (clinic2) {
      lace2 *= mix(vec3(${two(W.lace.noon)}), vec3(${two(W.lace.belt)}), night);
      albedo = mix(albedo, vec3(dot(albedo, vec3(0.3, 0.59, 0.11))), ${f(W.lace.grey)} * (1.0 - night));
    }
    return wearStucco(albedo) * wearLight(lace2 * vec3(${f(W.belt)} * plain * dusky * pow(belt.x, ${f(FILM.gamma)} / power * mix(1.0, ${f(WALL_NET.belt.bold)}, smoothstep(${two(WALL_NET.belt.from)}, px0)))), power, night);
  }
  if (style + shop < 0.5 && storey < 0.05 && fract(fract(meta.y) * 256.0) < 0.65) {
#ifndef ${WORN_LITE}
    if (more > 4.5) {
      // The electronics let into the wall: the house's metal, lighter. A phone's fronts have no box of them.
      float tone; vec4 own;
      wearInsert(q, more, bay, night, max(px.x, px.y), tone, own);
      vec3 made = wearLight(vec3(tone * mix(${f(WALL_INSERTS.metal[1])}, ${f(WALL_INSERTS.metal[0])}, night)), power, night) * albedo;
      wearBare = max(own.w, ${f(WALL_INSERTS.own)});
      wearBrick = mix(albedo, own.rgb, own.w);
      wearTone = mix(wearTone, vec3(1.0), own.w);
      return mix(made, own.rgb, own.w);
    }
#endif
    // A trim.
    vec3 k = vec3(mix(1.0, ${f(W.stucco.night)}, night));
    wearDay = wearSunned(${f(W.day.shade.stucco)}, ${f(W.day.stucco)} * (more > 1.5 && more < 2.5 ? ${f(W.day.overlit)} : 1.0), night);
    // The plinth band: stones of the house, no stucco; the board under a shop window is smooth. No streaks on either.
    bool band = more > 2.5;
    if (band) k = vec3(${f(W.stucco.band)});
    // Down by the street a jamb and a pedestal are of blocks too, and as damp.
    float low = 1.0 - smoothstep(${f(W.block.foot - 0.05)}, ${f(W.block.foot)}, q.y);
    float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
    float lined = more > 3.5 ? 0.0 : low * smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / px.y);
    float jx = band ? (fract(q.x / ${f(W.block.long)} + 0.5 * mod(floor(q.y / ${f(W.block.high)}), 2.0) + 0.5) - 0.5) * ${f(W.block.long)} : 1.0;
    k *= wearBlock(vec2(jx, jy), floor(vec2(band ? q.x / ${f(W.block.long)} + 0.5 * mod(floor(q.y / ${f(W.block.high)}), 2.0) : 0.0, q.y / ${f(W.block.high)})), s2.g, max(px.x, px.y), lined, lamp);
    k *= 1.0 - damp * vec3(${two(W.damp.tint)});
#ifndef PAINTED
    k *= (${f(W.stucco.from)} + ${f(W.stucco.more)} * ${tex(`q / ${f(W.stucco.size)} + 0.21 + house`)}.g) * mix(vec3(1.0), streaked, band ? 0.0 : ${f(W.streak.trim)});
#endif
    return (band ? albedo : wearStucco(albedo)) * wearLight(k, power, night);
  }
  float ground = storey * 1.25;
  // Over the ground floor: how far from the glass of its window (m).
  float open = 9.0;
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
  }
  // The brick runs over no frame: on a phone it is only painted.
#ifdef ${WORN_LITE}
  float free = step(${f(W.stucco.keep)}, open);
#else
  float free = smoothstep(0.03, 0.05, open);
#endif
  float red = ${f(W.brick.red)} * smoothstep(${two(W.brick.redFrom)}, hue.r / max(hue.g, 0.001)) * (1.0 - smoothstep(0.8, 0.88, hue.b / max(hue.r, 0.001))) - ${f(W.calm.less)} * calm;
  float loss = ${f(W.brick.weight[0])} * s1.r + ${f(W.brick.weight[1])} * s2.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)} + red;
  float blocks = storey > 0.05 && style < 3.5 && q.y < ground - 0.05 ? 1.0 : 0.0;
  wearDay = wearSunned(${f(W.day.shade.plaster)}, ${f(W.day.plaster)}, night);

  // The mark of the wall: how many bays long it is, and at which end its drainpipe runs.
  float bays = floor((more - 1.0) / 3.0);
  float ends = more - 1.0 - 3.0 * bays;
  float fromEnd = min(q.x, bays > 0.5 ? bays * bay - q.x : 99.0);

  // The coat: strokes under the cornice, the sills, by the frames and the corners, few between.
  float below = windows && abs(fract(cell.x) - 0.5) < pane.x + 0.12 / bay ? (pane.y - fract(cell.y)) * storey : 9.0;
  vec2 hang = coatPlaces(windows ? ground + max(floors, 1.0) * storey + ${f(EAVES)} - q.y : 9.0, below < 0.0 ? 9.0 : below, max(open, 0.0), windows ? fromEnd : 9.0);
#ifdef ${WORN_LITE}
  // On a phone the strokes under the cornice ran into one dark blot.
  hang.x *= mix(1.0, ${f(W.stucco.eaves)}, windows ? 1.0 - smoothstep(0.1, ${f(WALL_COAT.reach[0])}, ground + max(floors, 1.0) * storey + ${f(EAVES)} - q.y) : 0.0);
#endif
  vec2 laid = wallCoat(q, hang, house, s1.r, max(px.x, px.y), night);
  float coat = plain * mix(1.0, pow(laid.x / ${f(WALL_COAT.tone[2])}, mix(${f(WALL_COAT.day)}, 1.0, night) * mix(1.0, laid.x > ${f(WALL_COAT.tone[2])} ? ${f(W.calm.coat[0])} : ${f(W.calm.coat[1])}, calm)), 1.0 - blocks);
#ifdef ${WORN_LITE}
  coat = mix(coat, ${f(W.stucco.phone)}, (1.0 - step(${f(NEON_LOOK.frame)}, open)) * night);
#endif
  vec3 k = vec3(coat * dusky);

  // The stones of the house's corners, long and short by turns.
  float course = floor(q.y / ${f(W.block.high)});
  float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
  float stone = min(mix(${two(W.block.quoin)}, mod(course, 2.0)), max(0.3 * bay - 0.2, 0.0));
  float quoin = windows && calm < 0.5 ? 1.0 - smoothstep(0.0, max(px.x, 0.01), fromEnd - stone) : 0.0;
  float drawn = smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / max(px.x, px.y));

#ifdef ${WORN_LITE}
  // No box hangs on a phone's wall: the panel is painted, with its tracks.
  vec2 box = windows ? phonePanel(pane, bay, bays, storey, ground, floors, rows, under2, seed0) : vec2(0.0);
  bool hung2 = rows > 1.5 && rows < 2.5;
  float over = q.y - box.y;
  if (box.y > 0.0 && abs(q.x - box.x) < 0.52 && over > (hung2 ? 0.0 : -storey) && over < (hung2 ? 1.36 : ${f(INSERT.panel.high)})) tracks = true;
#endif

  // The net, in whole fields between the windows or under them.
  vec2 fp; vec2 fs; vec2 way;
  float motif = windows && bays > 0.5 && rows > 0.5 && !${muralPlain("vWorldPos")} ? wearField(q, pane, bay, bays, storey, ground, rows, under2, tracks && !whole2, fp, fs, way) : 0.0;
  vec2 field = motif > 0.0 ? netField(fp, fs, motif, way, lamp, px, qx, qy) : vec2(1.0, 0.0);
  float off2 = motif > 0.0 ? max(abs(fp.x) - fs.x, abs(fp.y) - fs.y) : 9.0;
  wearWall = 1.0;
  wearDeep = laid.y;
  if (field.y > 0.0) {
    // On one even tone of the coat, seen through the power the night takes off a drawing.
    float drawn2 = mix(1.0, field.x, mix(1.0, mix(${f(WALL_NET.calm)}, ${f(WALL_NET.calmFar)}, night * smoothstep(${two(WALL_NET.fine)}, max(px.x, px.y))), calm));
    // On the clinic the ground between the threads is a tone down and the threads pale: lace on the dark, not one blue.
    float laced = ${clinicWall("vWorldPos")} ? 1.0 : 0.0;
    float thread = smoothstep(${two(W.lace.from)}, field.x);
    vec3 pale = mix(vec3(1.0), vec3(${two(W.lace.hue)}), thread * night * laced);
    float dirt = 1.0 - ${f(W.lace.dirt)} * laced * smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(q.x * 5.1 + 2.0 * sin(q.y * 3.7)) * sin(q.y * 6.3 + 1.7 * sin(q.x * 4.3)));
    k = mix(k, vec3(dirt * plain * dusky * pow(drawn2 * mix(1.0, mix(${f(W.lace.ground)}, ${f(W.lace.thread)}, thread), laced), ${f(FILM.gamma)} / power)) * pale, field.y);
    wearDeep = mix(wearDeep, clamp(1.35 - drawn2, 0.0, 1.0), field.y);
  }
  if (tracks) {
    // The tracks from the field's edge to the panel.
    bool hung = rows > 1.5 && rows < 2.5;
    float t = (hung ? -fp.y : fp.y) - fs.y;
    float fine = max(px.x, px.y);
    float wire = netTracks(fp.x, t, fine);
    float shade = netTracks(fp.x + 0.012 * lamp.x, t + (hung ? -0.014 : 0.014), fine);
    k = mix(k * mix(1.0, 0.45, shade), vec3(${f(WALL_NET.track)} * mix(${f(WALL_COAT.noon)}, 1.0, night)), wire);
    wearDeep = mix(wearDeep, 0.0, wire);
    wearWall = 1.0 - 0.8 * wire;
    wearBare = wire * ${f(WALL_INSERTS.own)};
    wearBrick = vec3(${two(WALL_NET.steel)});
  }

  // The blocks of the ground floor.
  if (blocks > 0.5) {
    vec2 b = vec2(q.x / ${f(W.block.long)} + 0.5 * mod(course, 2.0), course);
    // A shop's board is glass on some fronts: a joint would run through its letters.
    if (shop > 0.5) drawn *= mix(${f(W.block.board)}, 1.0, smoothstep(${f(WALL_PAINT.board.half)}, ${f(WALL_PAINT.board.half + WALL_PAINT.board.edge)}, abs(q.y - ground + ${f(WALL_PAINT.board.under)})));
    k *= ${f(W.block.tone)} * wearBlock(vec2((fract(b.x + 0.5) - 0.5) * ${f(W.block.long)}, jy), floor(b), s2.g, max(px.x, px.y), drawn, lamp);
    albedo = wearStucco(albedo);
    wearDeep = ${f(W.low)};
  } else if (quoin > 0.0) {
    k = mix(k, vec3(plain * dusky) * ${f(W.block.proud)} * wearBlock(vec2((q.x < bay ? -1.0 : 1.0) * max(stone - fromEnd, 0.0), jy), vec2(floor(q.x / bay + 0.5), course), s2.g, max(px.x, px.y), drawn, lamp), quoin);
    wearDeep = mix(wearDeep, 0.2, quoin);
    albedo = mix(albedo, wearStucco(albedo), quoin);
  }

#ifdef ${WORN_LITE}
  if (box.y > 0.0) {
    vec2 at = q - box;
    float on = insertIn(at, vec2(0.0), vec2(${f(INSERT.panel.half)}, ${f(INSERT.panel.high)}), 0.6 * max(px.x, px.y));
    float under3 = insertIn(at, vec2(0.0, -0.03), vec2(${f(INSERT.panel.half + 0.012)}, ${f(INSERT.panel.high)}), 0.6 * max(px.x, px.y));
    k *= 1.0 - 0.5 * under3 * (1.0 - on);
    if (on > 0.0) {
      float tone; vec4 own;
      wearInsert(vec2(${f(INSERT_UV.step / 2)}, ${f(INSERT_UV.high)}) + at, ${f(INSERT_MARK.panel)}, storey, night, max(px.x, px.y), tone, own);
      wearGlow.a *= on;
      k = mix(k, vec3(1.2 * tone * plain), on);
      wearWall = 1.0 - on;
      wearBare = on * ${f(WALL_INSERTS.own)};
      wearBrick = vec3(${two(WALL_NET.steel)});
    }
  }
#endif

  // The damp down the drainpipe and from the ends of the sills.
  float pipe = ends < 0.5 ? -99.0 : ends < 1.5 ? ${f(W.damp.pipeOff)} : bays * bay - ${f(W.damp.pipeOff)};
  float beside = abs(q.x - pipe) + (s2.g - 0.5) * 0.35;
  damp = max(damp, step(${f(WORN_SPOTS.whole)}, state) * ${f(W.damp.pipe)} * (0.4 * (1.0 - smoothstep(0.1, ${f(W.damp.pipeHaze)}, beside)) + 0.6 * (1.0 - smoothstep(${two(W.damp.pipeEdge)}, beside))));
  if (windows) {
    float under = (pane.y - fract(cell.y)) * storey;
    float side = fract(cell.x) - 0.5;
    float past = (abs(side) - pane.x) * bay - ${f(W.damp.sillOff)} + (0.6 * s2.g + 0.4 * runs - 0.5) * ${f(2 * W.damp.sillWander)};
    float run = mix(${two(W.damp.sillLong)}, hash(floor(cell) + vec2(step(0.0, side) * 7.0, house)));
    damp = max(damp, ${f(W.damp.sill)} * step(${f(WORN_SPOTS.whole)}, state) * smoothstep(0.0, 0.1, under) * (1.0 - smoothstep(0.2 * run, run, under + 0.5 * (s2.r - 0.5))) * (1.0 - smoothstep(0.03, ${f(W.damp.sillWide)}, abs(past))));
  }
  k *= 1.0 - damp * vec3(${two(W.damp.tint)});

  // The cracks, and the plaster off its brick.
  float x0 = (0.5 - pane.x) * bay;
  bool few = state < ${f(WORN_SPOTS.whole)};
  float edge = ${f((W.brick.edge[0] + W.brick.edge[1]) / 2)};
  float ragged = ${f(W.kept.ragged[0])} * s2.r + ${f(W.kept.ragged[1])} * s2.g + ${f(W.kept.ragged[2])} * ${tex("q / 0.9 + house")}.g;
  float inside = few && windows ? wearSpots(q, ragged, state, bays, bay, ground, storey, floors, ends, seed0, x0, pane.y * storey, pane.z * storey) : -9.0;
  // It ends off a field and off a frame with the same broken edge, not in a haze.
#ifdef ${WORN_LITE}
  if (few) inside = min(inside, min(off2 - ${f(W.kept.off)}, open - ${f(W.stucco.keep)}));
#else
  if (few) inside = min(inside, min(off2 - ${f(W.kept.off)}, open - 0.04));
#endif
  if (few) loss = edge + ${f(W.kept.rise)} * inside;
  float bare = (1.0 - blocks) * free * smoothstep(0.1, 0.16, off2) * (tracks ? 0.0 : 1.0);
  float whole = few ? (1.0 - blocks) * (tracks ? 0.0 : 1.0) : bare;
  float crack = ${tex(`q / ${f(W.crack.size)} + house`)}.b;
  float s = clamp(0.7 * fwidth(crack), 0.02, 0.45);
  if (few) {
    // A crack or two runs to the place, a clean line.
    // The plaster's broken edge round it is pale.
    float rim = max(${f(W.kept.rim)}, 0.9 * max(px.x, px.y));
    k *= mix(1.0, ${f(W.kept.bright)}, whole * smoothstep(-1.4 * rim, -rim, inside));
    k *= 1.0 - ${f(W.kept.ink)} * smoothstep(${f(W.kept.line)} - s, ${f(W.kept.line)} + s, crack) * bare * smoothstep(${two(W.kept.crack)}, inside);
  } else {
    k *= 1.0 - ${f(W.crack.dark)} * crack * bare * smoothstep(${two(W.crack.from)}, loss);
    k *= 1.0 - ${f(W.brick.dark)} * bare * smoothstep(${f(W.brick.from)}, ${f(W.brick.edge[0])}, loss);
  }
  // By the pixel, not by the loss: that leaps where the places begin, and drew a red line there.
  float soft = few ? max(${f(0.6 * W.kept.rise)} * max(px.x, px.y), 0.001) : max(0.5 * fwidth(loss), ${f((W.brick.edge[1] - W.brick.edge[0]) / 2)});
  float off = whole * smoothstep(edge - soft, edge + soft, loss);
  float plaster = dot(albedo, ${EYE});
  vec3 worn = albedo * wearLight(k, power, night);
  if (off <= 0.0) return worn;
  vec3 brick = wearBricks(q, px) * pow((1.0 - damp) * (0.75 + 0.5 * s2.r), ${GAMMA});
#ifndef ${WORN_LITE}
  // The upper edge of the plaster throws its shade on the brick.
  vec2 lip = q + lamp * ${f(W.lip.high)};
  vec2 torn = ${tex(`lip / ${f(W.brick.size[1])} + house`)}.rg;
  float ragged2 = ${f(W.kept.ragged[0])} * torn.r + ${f(W.kept.ragged[1])} * torn.g + ${f(W.kept.ragged[2])} * ${tex("lip / 0.9 + house")}.g;
  brick *= 1.0 - ${f(W.lip.dark)} * (1.0 - smoothstep(edge - soft, edge + soft, few ? edge + ${f(W.kept.rise)} * wearSpots(lip, ragged2, state, bays, bay, ground, storey, floors, ends, seed0, x0, pane.y * storey, pane.z * storey) : wearLoss(lip, house, red)));
#endif
  brick *= mix(vec3(1.0), vec3(${two(W.brick.warm)}), wearWarm * night) * mix(vec3(${two(W.brick.noon)}), vec3(1.0), night);
  wearBare = off;
  wearClay = off;
  wearWall *= 1.0 - off;
  wearBrick = brick;
  wearKiln = mix(mix(1.0, ${f(W.warm.brick)}, wearWarm), ${f(W.calm.brick)}, calm);
  wearTone = mix(wearTone, vec3(1.0 + wearSeam * mix(${two(W.brick.seam)}, wearWarm)), off);
  // In the shade by day the brick is little darker than its plaster, or it was a smear of dirt; on a warm house, near it in hue, more so.
  wearDay = mix(wearDay, vec2(mix(max(1.0, mix(${f(W.day.shade.brick)}, ${f(W.day.shade.warm)}, wearWarm) * plaster / ${f(BRICK_LIGHT)}), 1.0, night), mix(${f(W.day.brick ** (1 / FILM.gamma))}, 1.0, night)), off);
  dim = mix(dim, 1.0, off);
  return mix(worn, brick, off);
}
#endif
`;

/** After the dusk's paint of a wall and before the brush's coat. */
export const WALL_WORN_GLSL = /* glsl */ `#ifdef ${WORN}
#ifdef NEON
  albedo = ${TOWN_WALL} ? townWear(albedo, vUV, vUV2, vColor.a, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, dist, neonDim) : wallWear(albedo, vUV, vUV2, vColor.a, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, neonDim);
#else
  float wornDim = 1.0;
  albedo = ${TOWN_WALL} ? townWear(albedo, vUV, vUV2, vColor.a, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), albedo, dist, wornDim) : wallWear(albedo, vUV, vUV2, vColor.a, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), albedo, wornDim);
#endif
#endif
`;

/** Before the shop fronts' light on the walls, which goes by the height over the street: the belt has metres of its own. */
export const WALL_WORN_LOW_GLSL = /* glsl */ `#if defined(${WORN}) && defined(FACADE)
  lightAt.y -= wearLift;
#endif
`;

/** Once the sun on a wall is known, before the light: its tones by day. */
export const WALL_WORN_DAY_GLSL = /* glsl */ `#if defined(${WORN}) && defined(FACADE)
  albedo *= mix(wearDay.x, wearDay.y, clamp(moon, 0.0, 1.0));
  float noon = wearWall * (1.0 - clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
  albedo = mix(albedo, wearRich(wearTinted(albedo, vec3(${two(W.silver.noon)}), wearSilver), ${f(W.hue.day)}), noon);
#endif
`;

/** After the mist: the brick's own hue through it, and by day out of the light of the house's shade. */
export const WALL_WORN_AIR_GLSL = /* glsl */ `#if defined(${WORN}) && defined(FACADE) && defined(NEON)
  color = mix(color, wearHue() * dot(color, ${EYE}), ${f(W.brick.air)} * wearBare * neonNight * (1.0 - glass.a) * (1.0 - smoothstep(${two(W.brick.airFar)}, dist)));
#endif
#if defined(${WORN}) && defined(FACADE)
  color = mix(color, wearHue() * dot(color, ${EYE}), ${f(W.brick.noonHue)} * wearClay * (1.0 - clamp(selfLit * 2.0 - 1.0, 0.0, 1.0)) * (1.0 - glass.a) * (1.0 - smoothstep(${two(W.brick.airFar)}, dist)));
  color = mix(color, wearGlow.rgb, wearGlow.a);
#endif
`;
