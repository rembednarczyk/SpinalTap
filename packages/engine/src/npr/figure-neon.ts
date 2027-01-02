import type { Effect } from "../babylon";
import { DUSK_LOOK } from "./dusk-look";
import { FILM, SEEN } from "./film-curve";
import type { NeonField } from "./neon-field";
import { otherLightAt } from "./neon-other";

/**
 * The light of the neons on the people (ADR-0143 P1d-2, `?look=neony,postacie`; off without it, and no part of `full`): read off the light in
 * the air (`neon-field.ts`) once a frame for each figure, on the processor, as one way it comes from, one colour and one strength; the
 * characters' program only takes those. A figure keeps its own paint: the light is a rim on the edges turned to the sign and a faint tint
 * of the dark cloth facing it, none on the planes of skin and of light hair. The crowd is one mesh, so its program gets the nearest
 * residents' lights with their places and a vertex takes the one it stands in.
 */

/** The defines of the characters' programs: a figure's own, and the crowd's shared mesh over it. */
export const FIGURE_NEON = "FIGURE_NEON";
export const FIGURE_NEON_CROWD = "FIGURE_NEON_CROWD";
export const FIGURE_NEON_UNIFORMS = ["figureNeonFrom", "figureNeonHue", "figureNeonAt", "crowdNeonAt", "crowdNeonHue"] as const;
/** The second light, of another hue (the sheet shading, ADR-0142): which side of the figure it is on as the eye has it (-1..1, 0 going over) and its colour times its strength. */
export const FIGURE_NEON_SIDE_UNIFORMS = ["figureNeonSide", "figureNeonTurn", "crowdNeonSide"] as const;

export const FIGURE_NEON_LOOK = {
  /** How high over the feet the light is read, how far round there and up from there (m). */
  read: { up: 1.4, round: 1.5, over: 1.6 },
  /** The light in the air from which on a figure has any of it, and all of it: whole three metres off a wall with a sign. */
  strength: [0.1, 0.36],
  /** The signs hang high: so much of the way up counts, or the light would lie on the head and the shoulders alone. */
  tall: 0.5,
  /** The weakest channel of the light's colour, over its brightest: the clearer, the less. */
  weakest: 0.36,
  /** A sign is seen burnt out, its middle channel brighter by this than its paint: the turquoise of a green one. */
  burn: 1.1,
  /** A yellow one lights as amber: its middle channel by this under its paint. */
  amber: 0.94,
  /** The colour is asked of the sources again after so many metres or seconds: it costs ten times the rest. */
  again: { way: 0.25, time: 0.5 },
  /** Seconds in which the light follows the figure past the signs; a step longer than `jump` (m) is a teleport: at once. */
  settle: 0.35,
  jump: 4,
  /**
   * The rim takes the place of the dusk's (`DUSK_LOOK.rim`) on the same edge, so a figure has one, of one colour all round: `light` its brightest channel on the side turned from the light and on the
   * side to it, between which turns (`toward`) the one goes over into the other. It begins and is whole at a turn from the eye: `near`, and from `over` (m: from, to) on `far`, or a head's falls apart
   * into dots there; from there on it is softer, too, by so much of a pixel (`soft`).
   * A chest or a back seen from aside is a plane, all of it turned so far: it has a turn of its own (`broad`), and close by only its far end is the edge, from so far `behind` the middle of the figure (m).
   * `bend` tells what is broad from what is round as a head or a leg: how far its normal turns in a metre (from, to). The crowd, of boxes, has no edge, only sides: so much on them (`side`), and on its
   * faces. `gain`: how much brighter than the cloth, before what passes white is cut; its share, and that on skin and on a light cloth (`pale`).
   */
  /**
   * On the sheet shading (ADR-0142) skin and light cloth take the light as well, as a flat patch with a hard edge on the side to the sign: from which turn on,
   * how much of the paint goes to the light's colour, and how bright that is against the paint; the rim is on them too, so strong (`rim`).
   */
  sheet: {
    from: [0.3, 0.34], share: 0.3, bright: 1.15, rim: 0.85,
    /** On skin it is a breath of it on the planes, which stay skin, and whole in a patch down its own side: from which turn to that side on, and how much. */
    skin: { share: 0.12, from: 0.66, side: 0.7 },
    /** What dark skin and dark cloth get of it whatever their paint is, and the share of the patch on cloth. */
    least: 0.14, cloth: 0.7,
    /**
     * The second light lies on the other side of the figure: from which turn to that side on (cloth, skin) and how much of the paint goes to it. The side is the eye's, and it is
     * kept until the eye has gone round so far past the middle (`keep`): then the patch goes out at the one edge and comes in from the other, `pace` of the way a second; at once when it is another camera's eye (the cosine of its turn in a frame under `cut`). So far round
     * (`still`, rad) the eye goes and the patches keep their place on the figure, or they would crawl over a face with every turn of the camera.
     */
    side: { from: [0.56, 0.42], share: 0.62, cloth: 0.55, hair: 0.25, keep: 0.35, pace: 1.6, cut: 0.85, still: 0.17 },
    /**
     * On a face the other light is a narrow patch whose edge follows the cheekbone: from which turn on there, how much later over it at the eye and under it at the jaw (`bend`), how high the bone is
     * (the normal's y, and how far up and down from it the edge goes back), and how much of the first light's hue the face has on that side: none from the turn `clear` (from, to).
     */
    face: { from: 0.58, bend: 0.2, bone: -0.35, up: 0.4, down: 0.45, clear: [0.1, 0.3] },
    /** Hair, of cards, has its rim from a greater turn on, and whole: the cards' own turning broke it into crumbs. */
    hair: 0.14,
    /** The crowd's rim, whose boxes are rounded there. */
    crowd: 0.6,
  },
  rim: { light: [0.94, 1], toward: [-0.8, -0.1], near: [0.52, 0.56], far: [0.36, 0.42], over: [2.5, 4], broad: { near: [0.63, 0.66], far: [0.6, 0.66] }, soft: 0.3, behind: [-0.058, -0.046], bend: [7, 11], side: 0.25, gain: 1.12, share: 0.95, pale: 0.3 },
  /** What is painted this clear (its chroma, its brightness: from, to) keeps its own colour but for `share`: a bow, not cloth. */
  clear: { chroma: [0.5, 0.7], bright: [0.3, 0.42], share: 0 },
  /** The planes facing the light: from which turn to it on, how strong, and between which brightnesses of the paint it goes out (skin, light hair). */
  plane: { from: [0.3, 0.42], gain: 0.15, paint: [0.22, 0.5] },
  /** Residents whose light the crowd's program takes, the nearest to the eye. */
  crowd: 16,
  /** How far from a resident's middle its vertices reach (m, over the ground). */
  body: 1,
} as const;

const L = FIGURE_NEON_LOOK;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const pair = (p: readonly number[]): string => p.map(f).join(", ");

export const FIGURE_NEON_VERTEX = {
  declare: /* glsl */ `#ifdef FIGURE_NEON_CROWD
/** A resident's place (x, z) and the way to its light (x, z); the light's colour times its strength, and the way up to it. */
uniform vec4 crowdNeonAt[${L.crowd}];
uniform vec4 crowdNeonHue[${L.crowd}];
varying vec4 vNeonFrom;
varying vec3 vNeonHue;
#ifdef SHEET
uniform vec4 crowdNeonSide[${L.crowd}];
varying vec4 vNeonSide;
#endif
#endif
`,
  main: /* glsl */ `#ifdef FIGURE_NEON_CROWD
  vNeonFrom = vec4(0.0, 1.0, 0.0, 0.0);
  vNeonHue = vec3(0.0);
  float neonNear = ${f(L.body)};
#ifdef SHEET
  vNeonSide = vec4(0.0);
#endif
  for (int i = 0; i < ${L.crowd}; i++) {
    float d = length(crowdNeonAt[i].xy - wp.xz);
    if (d < neonNear) {
      neonNear = d;
      float s = max(max(crowdNeonHue[i].r, crowdNeonHue[i].g), crowdNeonHue[i].b);
      vNeonFrom = vec4(crowdNeonAt[i].z, crowdNeonHue[i].w, crowdNeonAt[i].w, s);
      vNeonHue = crowdNeonHue[i].rgb / max(s, 0.0001);
#ifdef SHEET
      vNeonSide = crowdNeonSide[i];
#endif
    }
  }
#endif
`,
} as const;

export const FIGURE_NEON_GLSL = /* glsl */ `
#ifdef FIGURE_NEON
#ifdef FIGURE_NEON_CROWD
varying vec4 vNeonFrom;
varying vec3 vNeonHue;
#define figureNeonFrom vNeonFrom
#define figureNeonHue vNeonHue
#ifdef SHEET
varying vec4 vNeonSide;
#define figureNeonSide vNeonSide
#define figureNeonTurn 0.0
#endif
#else
#ifdef SHEET
uniform vec4 figureNeonSide;
uniform float figureNeonTurn;
#endif
/** The way to the neons' light round this figure, and how strong it is (0..1); its colour as the screen has it, the brightest channel 1. */
uniform vec4 figureNeonFrom;
uniform vec3 figureNeonHue;
/** Where the figure stands (x, z). */
uniform vec2 figureNeonAt;
#endif
#ifdef SHEET
/** What a light of this hue makes of a colour: nearly as bright as it is, and never black. */
vec3 figureNeonLit(vec3 color, vec3 hue) {
  const vec3 eye = vec3(${pair(SEEN)});
  return hue * min((dot(color, eye) * ${f(L.sheet.bright)} + ${f(L.sheet.least)}) / max(dot(hue, eye), 0.35), 1.0);
}
/** How far round to one side of the figure, as the eye has it, a surface is turned. */
float figureNeonTurned(vec3 n, float side) {
  vec3 way = normalize(vec3(cameraPosition.x - vWorldPos.x, 0.0, cameraPosition.z - vWorldPos.z) + 1e-4);
  float c = cos(figureNeonTurn), s = sin(figureNeonTurn);
  way = vec3(way.x * c - way.z * s, 0.0, way.x * s + way.z * c);
  return dot(n, vec3(way.z, 0.0, -way.x)) * (side < 0.0 ? -1.0 : 1.0);
}
/** A flat patch down one side of the figure as the eye has it, from = the turn it begins at; going over to the other side it narrows to the edge. */
float figureNeonPatch(vec3 n, float side, float from) {
  float turn = figureNeonTurned(n, side);
  float soft = max(0.012, fwidth(turn) * 0.7);
  float at = mix(1.03, from, min(abs(side), 1.0));
  return smoothstep(at - soft, at + soft, turn);
}
#endif
/** A character's colour with the neons' light on it; cloth = without its rim, paint = its own, toEye = dot(normal, to the eye). */
vec3 figureNeon(vec3 color, vec3 cloth, vec3 paint, vec3 n, float toEye, float dist) {
  // No early return before them: they need every pixel of the quad.
  float px = fwidth(toEye);
  vec3 nx = dFdx(n), ny = dFdy(n), wx = dFdx(vWorldPos), wy = dFdy(vWorldPos);
  float bend = sqrt((dot(nx, nx) + dot(ny, ny)) / max(dot(wx, wx) + dot(wy, wy), 1e-9));
  float s = figureNeonFrom.w;
  if (s <= 0.0) return color;
#if defined(SHEET) && defined(FIGURE_NEON_CROWD)
  // On a box's flat wall the light ends upright, not aslant.
  float toward = dot(normalize(n.xz + 1e-4), normalize(figureNeonFrom.xz + 1e-4));
#else
  float toward = dot(n, figureNeonFrom.xyz);
#endif
  const vec3 eye = vec3(${pair(SEEN)});
  float most = max(max(paint.r, paint.g), paint.b);
  float chroma = (most - min(min(paint.r, paint.g), paint.b)) / max(most, 0.001);
  float held = 1.0 - ${f(1 - L.clear.share)} * smoothstep(${pair(L.clear.chroma)}, chroma) * smoothstep(${pair(L.clear.bright)}, most);
  float pale = smoothstep(${pair(L.plane.paint)}, dot(paint, eye));
  vec3 lit = mix(cloth, color, pale) + (paint + 0.06) * figureNeonHue * smoothstep(${pair(L.plane.from)}, toward) * (1.0 - pale) * ${f(L.plane.gain)};
#ifdef SHEET
  pale = max(pale, sheetSkin);
  float most2 = max(figureNeonSide.y, max(figureNeonSide.z, figureNeonSide.w));
  // A face has one hue on each side: none of the first light's where the other one is.
  float face = step(sheetKind.y, -0.5), own = 1.0 - face * min(most2 * 2.0, 1.0) * smoothstep(${pair(L.sheet.face.clear)}, figureNeonTurned(n, figureNeonSide.x));
  float bone = n.y - ${f(L.sheet.face.bone)}, later = ${f(L.sheet.face.bend)} * smoothstep(0.0, 1.0, bone > 0.0 ? bone / ${f(L.sheet.face.up)} : -bone / ${f(L.sheet.face.down)});
  lit = mix(lit, figureNeonLit(lit, figureNeonHue), own * smoothstep(${pair(L.sheet.from)}, toward) * mix(mix(${f(L.sheet.cloth)}, 1.0, pale) * ${f(L.sheet.share)}, ${f(L.sheet.skin.share)}, sheetSkin) * held);
  lit = mix(lit, figureNeonLit(lit, figureNeonHue), figureNeonPatch(n, -figureNeonSide.x, mix(${f(L.sheet.skin.from)}, ${f(L.sheet.face.from)} + later, face)) * sheetSkin * ${f(L.sheet.skin.side)});
  // An eye is no edge: the white stays white.
  if (sheetKind.x < -0.5) return mix(color, lit, s);
  float hair = sheetHair;
  float from = mix(mix(${pair(L.sheet.side.from)}, sheetSkin), ${f(L.sheet.face.from)} + later, face);
  lit = mix(lit, figureNeonLit(lit, figureNeonSide.yzw / max(most2, 0.001)), figureNeonPatch(n, figureNeonSide.x, from) * most2 * held * ${f(L.sheet.side.share)} * mix(mix(${f(L.sheet.side.cloth)}, ${f(L.sheet.side.hair)}, hair), 1.0, sheetSkin));
#endif
  float away = smoothstep(${pair(L.rim.over)}, dist);
  vec2 edge = mix(vec2(${pair(L.rim.near)}), vec2(${pair(L.rim.far)}), away);
#ifdef SHEET
  float whole = mix(1.0, ${f(L.sheet.rim)}, pale);
#else
  float whole = mix(1.0, ${f(L.rim.pale)}, pale);
#endif
#ifdef FIGURE_NEON_CROWD
#ifdef SHEET
  whole *= ${f(L.sheet.crowd)};
#else
  whole *= ${f(L.rim.side)};
#endif
#else
  float behind = dot(figureNeonAt - vWorldPos.xz, normalize(cameraPosition.xz - vWorldPos.xz));
  edge = mix(mix(vec2(1.0), mix(vec2(${pair(L.rim.broad.near)}), vec2(${pair(L.rim.broad.far)}), away), max(away, smoothstep(${pair(L.rim.behind)}, behind))), edge, smoothstep(${pair(L.rim.bend)}, bend));
#ifdef SHEET
  // Cloth folds into hollows; skin and light hair keep the sign's light on every edge.
  edge += ${f(L.sheet.hair)} * hair;
  vec3 v = normalize(cameraPosition - vWorldPos);
  whole *= mix(outerEdge(n, v, away), 1.0, pale * (1.0 - hair)) * own * mix(1.0, hairEdgeAt(n, v), hair);
#endif
#endif
  // A pixel soft from afar, or a rim a pixel wide would flicker with the hair.
  float rim = smoothstep(edge.x - ${f(L.rim.soft)} * px * away, edge.y + ${f(L.rim.soft)} * px * away + 0.001, 1.0 - toEye) * step(${f(DUSK_LOOK.rim.back)}, toEye) * whole;
  // Made up to the brightness of a light cloth and over it, before what passes white is cut: a strong pink or red may still end a tenth darker than the cloth.
  vec3 light = figureNeonHue * max(mix(${pair(L.rim.light)}, smoothstep(${pair(L.rim.toward)}, toward)), dot(cloth, eye) * ${f(L.rim.gain)} / max(dot(figureNeonHue, eye), 0.35));
#ifdef SHEET
  light = mix(light, hairGlow(lit), hair);
#endif
  return mix(color, mix(lit, min(light, vec3(1.0)), rim * held * ${f(L.rim.share)}), s);
}
#endif
`;

/** Before the character's own rim: the cloth without it. */
export const FIGURE_NEON_CLOTH_GLSL = `#ifdef FIGURE_NEON
  vec3 cloth = color;
#endif
`;

/** After the character's own rim. */
export const FIGURE_NEON_MAIN_GLSL = `#ifdef FIGURE_NEON
  color = figureNeon(color, cloth, albedo, n, dot(n, v), dist);
#endif
`;

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The light on one figure: the way to it, its strength 0..1 and its colour (the screen's, the brightest channel 1). */
export interface FigureLight {
  x: number;
  y: number;
  z: number;
  s: number;
  r: number;
  g: number;
  b: number;
}

type Read = readonly [number, number, number, number];
const DARK: Read = [0, 0, 0, 0];

type Hue = readonly [number, number, number];

/** The colour of the light on a figure standing at `at`, off the sources: the screen's, the brightest channel 1. */
export const figureHueAt = (field: Pick<NeonField, "signAt">, at: Place): Hue => {
  // The strongest sign gives the colour, all of its hue: the grid's mix of two signs and a lamp is a grey.
  const c = field.signAt(at.x, at.y + L.read.up, at.z).map((v) => v ** (1 / FILM.gamma));
  const [low, top] = [Math.min(...c), Math.max(...c)];
  return c.map((v, i) => (top > low ? L.weakest + (1 - L.weakest) * Math.min(1, ((i === 1 && c[0] === top ? L.amber : L.burn) * (v - low)) / (top - low)) : 1)) as [number, number, number];
};

/** The light in the air round a figure standing at `at`, off the grid: seven readings of it; `hue` = its colour. */
export const figureLightAt = (field: Pick<NeonField, "lightAt">, at: Place, hue: Hue): FigureLight => {
  const { up, round, over } = L.read;
  const y = at.y + up;
  const read = (dx: number, dy: number, dz: number): Read => field.lightAt(at.x + dx, y + dy, at.z + dz) ?? DARK;
  const mid = read(0, 0, 0);
  const ways = [[read(round, 0, 0), read(-round, 0, 0)], [read(0, over, 0), read(0, -over / 2, 0)], [read(0, 0, round), read(0, 0, -round)]] as const;
  // In a wall there is no light, which says nothing of where it comes from: the other side against the middle then.
  const slope = ([a, b]: readonly [Read, Read]): number => (a[3] > 0 && b[3] > 0 ? a[3] - b[3] : a[3] > 0 ? 2 * (a[3] - mid[3]) : 2 * (mid[3] - b[3]));
  const [x, h, z] = [slope(ways[0]), L.tall * (Math.max(0, slope(ways[1])) + 0.2 * mid[3]), slope(ways[2])];
  const len = Math.hypot(x, h, z) || 1;
  const [r, g, b] = hue;
  const t = Math.min(1, Math.max(0, (mid[3] - L.strength[0]) / (L.strength[1] - L.strength[0])));
  return { x: x / len, y: h / len, z: z / len, s: t * t * (3 - 2 * t), r, g, b };
};

/** The second light on a figure: the way to it (x, z), which side of it that is as the eye has it (-1..1), its colour times its strength; eased as the first is. */
export interface SideLight {
  x: number;
  z: number;
  lean: number;
  r: number;
  g: number;
  b: number;
}

/** The second light on a figure standing at `at`, of another hue than the first. */
export const sideLightAt = (field: Pick<NeonField, "signAt" | "around">, at: Place): SideLight => {
  const y = at.y + L.read.up;
  const o = otherLightAt(field, at.x, y, at.z, field.signAt(at.x, y, at.z));
  const [r, g, b] = figureHueAt({ signAt: () => [...o.color] }, at);
  const t = Math.min(1, Math.max(0, (o.s - L.strength[0]) / (L.strength[1] - L.strength[0])));
  const s = t * t * (3 - 2 * t);
  return { x: o.x, z: o.z, lean: 0, r: r * s, g: g * s, b: b * s };
};

interface Followed {
  readonly now: FigureLight;
  /** The second light, and where it goes (the sheet shading alone). */
  side?: SideLight;
  aside?: SideLight;
  /** The side it has been on last. */
  onSide?: number;
  /** Where the eye was round it (rad). */
  round?: number;
  /** From where the patches take their sides: the eye's way, which it lags behind a little (rad). */
  held?: number;
  at: { x: number; z: number };
  /** Its colour, where it was asked for and how long ago (s). */
  hue: Hue;
  asked: { x: number; z: number; ago: number };
}

interface Node {
  readonly parent: unknown;
}

const NONE: FigureLight = { x: 0, y: 1, z: 0, s: 0, r: 0, g: 0, b: 0 };

/** The light on every figure, eased in time; a figure is told by its root, a resident of the crowd by itself. */
export class FigureNeon {
  /** The residents', for the crowd's one mesh. */
  readonly crowd = new CrowdNeon();
  private readonly lit = new WeakMap<object, Followed>();

  constructor(
    private readonly field: NeonField,
    /** Day 0 .. night 1. */
    private readonly night: () => number,
    /** Whether a place is under a building's roof: no light of the street in a room. */
    private readonly indoors: (at: Place) => boolean,
    /** The second light is read as well (the sheet shading). */
    private readonly sides = false,
    /** Where the eye is. */
    private readonly eye: () => { readonly x: number; readonly z: number } | null = () => null,
  ) {}

  /** The second light on `who`, after `follow`; none without the sheet shading. */
  sideOf(who: object): SideLight | null {
    return this.lit.get(who)?.side ?? null;
  }

  /** Which side of the first light the second one is on, as the eye has it; `was`: the side it has been on, kept a good way past the middle. */
  private sideOfEye(at: Place, first: FigureLight, to: SideLight, was: number): number {
    const e = this.eye();
    const [dx, dz] = [to.x - first.x, to.z - first.z];
    const [wx, wz] = e ? [e.x - at.x, e.z - at.z] : [0, 1];
    const s = (dx * wz - dz * wx) / (Math.hypot(dx, dz) * Math.hypot(wx, wz) || 1);
    return was * s < -L.sheet.side.keep || was === 0 ? Math.sign(s) || 1 : Math.sign(was);
  }

  private followSide(who: object, at: Place, night: number, asked: boolean, k: number, dt = 0): void {
    const it = this.lit.get(who)!;
    if (asked) it.aside = sideLightAt(this.field, at);
    const to = it.aside ?? { x: 0, z: 1, lean: 0, r: 0, g: 0, b: 0 };
    const now = (it.side ??= { ...to, r: 0, g: 0, b: 0 });
    for (const c of ["x", "z"] as const) now[c] += (to[c] - now[c]) * k;
    for (const c of ["r", "g", "b"] as const) now[c] += (to[c] * night - now[c]) * k;
    const e = this.eye();
    const round = e ? Math.atan2(e.z - at.z, e.x - at.x) : 0;
    // A cut to another camera is no turn of this one.
    const cut = it.onSide === undefined || Math.cos(round - it.round!) < L.sheet.side.cut;
    it.round = round;
    const off = Math.atan2(Math.sin((it.held ?? round) - round), Math.cos((it.held ?? round) - round)), { still } = L.sheet.side;
    it.held = round + (cut ? 0 : Math.max(-still, Math.min(still, off)));
    it.onSide = this.sideOfEye(at, it.now, now, cut ? 0 : it.onSide!);
    const way = it.onSide - now.lean, step = k >= 1 || cut ? 2 : dt * L.sheet.side.pace;
    now.lean += Math.sign(way) * Math.min(Math.abs(way), step);
  }

  /** The light on `who`, standing at `at`, `dt` seconds after the last frame; at once in a still (0), at the first sight and after a jump. */
  follow(who: object, at: Place, dt: number): FigureLight {
    const was = this.lit.get(who);
    const night = this.night();
    const out = night > 0 && !this.indoors(at);
    const asked = was ? was.asked : { x: at.x, z: at.z, ago: 0 };
    asked.ago += dt;
    const stale = !was || dt <= 0 || asked.ago > L.again.time || Math.hypot(at.x - asked.x, at.z - asked.z) > L.again.way;
    const hue = out && stale ? figureHueAt(this.field, at) : (was?.hue ?? [0, 0, 0]);
    if (out && stale) Object.assign(asked, { x: at.x, z: at.z, ago: 0 });
    if (was) was.hue = hue;
    const to = out ? figureLightAt(this.field, at, hue) : { ...(was?.now ?? NONE), s: 0 };
    to.s *= night;
    if (!was) {
      this.lit.set(who, { now: to, at: { x: at.x, z: at.z }, hue, asked: { ...asked, ago: out ? 0 : Infinity } });
      if (this.sides) this.followSide(who, at, out ? night : 0, out, 1);
      return to;
    }
    const { now } = was;
    const k = dt <= 0 || Math.hypot(at.x - was.at.x, at.z - was.at.z) > L.jump ? 1 : 1 - Math.exp(-dt / L.settle);
    was.at.x = at.x;
    was.at.z = at.z;
    // Out of the dark the light comes in its own colour and from its own side, not out of the last one's.
    const turn = now.s <= 0 ? 1 : k;
    for (const c of ["x", "y", "z", "r", "g", "b"] as const) now[c] += (to[c] - now[c]) * turn;
    now.s += (to.s - now.s) * k;
    if (now.s < 0.002 && to.s <= 0) now.s = 0;
    if (this.sides) this.followSide(who, at, out ? night : 0, out && stale, k, dt);
    return now;
  }

  /** The light on the figure a mesh belongs to, given to its program; none on a mesh of nobody's. */
  bind(effect: Pick<Effect, "setFloat" | "setFloat2" | "setFloat3" | "setFloat4">, mesh: Node): void {
    let [light, at, side, turn]: [FigureLight, { x: number; z: number }, SideLight | undefined, number] = [NONE, { x: 0, z: 0 }, undefined, 0];
    for (let n: Node | null = mesh; n; n = n.parent as Node | null) {
      const found = this.lit.get(n);
      if (!found) continue;
      ({ now: light, at, side } = found);
      turn = (found.held ?? 0) - (found.round ?? 0);
      break;
    }
    const len = Math.hypot(light.x, light.y, light.z) || 1;
    effect.setFloat4("figureNeonFrom", light.x / len, light.y / len, light.z / len, light.s);
    effect.setFloat3("figureNeonHue", light.r, light.g, light.b);
    effect.setFloat2("figureNeonAt", at.x, at.z);
    if (this.sides) effect.setFloat("figureNeonTurn", turn);
    if (this.sides) effect.setFloat4("figureNeonSide", side?.lean ?? 0, side?.r ?? 0, side?.g ?? 0, side?.b ?? 0);
  }
}

/** The lights of the residents nearest to the eye as the crowd's program takes them, in arrays kept from frame to frame. */
export class CrowdNeon {
  readonly at = new Array<number>(4 * L.crowd).fill(0);
  readonly hue = new Array<number>(4 * L.crowd).fill(0);
  /** The second lights (the sheet shading). */
  readonly side = new Array<number>(4 * L.crowd).fill(0);
  private readonly near: { d: number; x: number; z: number; light: FigureLight; side: SideLight | null }[] = [];

  begin(): void {
    this.near.length = 0;
  }

  /** A resident drawn this frame, `d` from the eye (squared). */
  add(d: number, at: Place, light: FigureLight, side: SideLight | null = null): void {
    if (light.s > 0) this.near.push({ d, x: at.x, z: at.z, light, side });
  }

  bind(effect: Pick<Effect, "setArray4">): void {
    effect.setArray4("crowdNeonAt", this.at);
    effect.setArray4("crowdNeonHue", this.hue);
    if (this.near.some((n) => n.side)) effect.setArray4("crowdNeonSide", this.side);
  }

  end(): void {
    this.near.sort((a, b) => a.d - b.d);
    for (let i = 0; i < L.crowd; i++) {
      const it = this.near[i];
      const o = 4 * i;
      const l = it?.light ?? NONE;
      const len = Math.hypot(l.x, l.y, l.z) || 1;
      // An empty place lies nowhere near.
      this.at.splice(o, 4, it?.x ?? 1e6, it?.z ?? 1e6, l.x / len, l.z / len);
      this.hue.splice(o, 4, l.r * l.s, l.g * l.s, l.b * l.s, l.y / len);
      const a = it?.side;
      this.side.splice(o, 4, a?.lean ?? 0, a?.r ?? 0, a?.g ?? 0, a?.b ?? 0);
    }
  }
}
