import type { ShaderMaterial } from "../babylon";

/**
 * The aquarium in Neon Koi's shop windows (ADR-0143 P4), a part of the rooms behind the panes (`toon-rooms.ts`): water in
 * front of the bar, seven carp at their own depths, weed on the gravel and strings of bubbles. The fish and the water are the
 * vision's (window type 6), the carp's ink, spots and eye the sketch's; `renderer/mapcity/koi-wall.ts` says which wall has it.
 */
export const POND = {
  /** Where in the seed's bin the wall's `uv2.y` has it (0.5 on every other wall with windows): the same seed to all but the pond. */
  spot: 0.25,
  /** How many of the wall's shop fronts from its start are the aquarium's; the ones after them are other people's. */
  panes: 3,
  /** Metres from the eye it fades over into flat water: farther than the rooms, for the fish are what tells it from a lit shop. */
  near: 70,
  far: 120,
  /** How bright it is by day over the night's, as in the sketch: at full light it outshone the street. */
  day: 0.65,
  /** A carp's size, its outline's units in metres: the least, and up to how much more. */
  carp: [1.65, 0.9],
  /** How far past the pane's edge a carp's middle goes before it comes in at the other one (m): out of sight, tail and all. */
  past: 0.8,
  /** The bar's door between its windows, in the wall's own metres: its middle along it, its frame's half width and its frame's top. The frame has no underside, so the wall in it shows as a slit over the door: dark, not water. */
  door: { u: 10.8, half: 1.24, top: 1.76 },
  /** Its place over the street (world m) for the wet street that mirrors it, along the wall, the wall's face, its foot and top; where along it its panes are, with no pier, door or lamp in them: what lies in their face is the aquarium's whatever its colour, the carp too; how many times its light it gives there, on mere wet stone and in what stands on it (one strength for both left it bright in the puddles and out between them), how much of its colour its water loses and the tint of the carp on the stone, which blurs their red away, and in the puddles, where the pale of them were grey (as bright with it as without), the brush's bands on it, fainter than elsewhere (`WET_MIRROR_LOOK.bands`), for its panes are to be read in the stone, and what a phone's street has of it: how many times its light, how much of its panes' width (at full they ran into one), and how many times that light again on mere wet stone seen from above, which gave so much less of it than the thin water on it that the water lay there in pale blots. */
  street: { x: [309.9, 325.7], z: -94, y: [1, 4.1], panes: [[310.1, 313.65], [316.4, 320.2], [320.8, 325.5]], gives: { stone: 3.5, water: 0.82 }, pale: 0.1, carp: { stone: [2.15, 0.95, 0.75], water: [1.65, 0.86, 0.65] }, bands: { dark: 0.85, more: 0.15 }, phone: { light: 1.45, wide: 0.88, stone: 2 } },
} as const;

/** The seconds the fish swim by. */
export const POND_CLOCK = "pondClock";

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** Needs `cut`, `span`, `hash` and `vnoise`. */
export const POND_GLSL = /* glsl */ `
uniform float ${POND_CLOCK};
/** Is this shop front, the c-th of its wall, a window of the aquarium? */
bool pondPane(vec2 meta, float c) {
  return c < ${f(POND.panes - 0.5)} && fract(fract(meta.y) * 256.0) < ${f((POND.spot + 0.5) / 2)};
}

/** Is this place of the wall in the frame of the bar's door? */
bool pondDoor(vec2 q) { return abs(q.x - ${f(POND.door.u)}) < ${f(POND.door.half)} && q.y < ${f(POND.door.top)}; }

/** How far a point is out of a carp's outline, about; p from its middle, its nose at +x, beat = its tail's. */
float pondCarp(vec2 p, float beat) {
  p.y += sin(p.x * 7.0 - beat * 5.0) * 0.02;
  float body = length(p * vec2(1.0, 2.5)) - 0.17;
  vec2 q = p + vec2(0.23, 0.0);
  float tail = max(abs(q.y) * 1.2 - (0.10 - q.x * 0.9) * 0.5, abs(q.x) - 0.085);
  float fin = max(abs(p.x - 0.011 + p.y * 0.6) - (0.105 - p.y) * 1.1, 0.03 - p.y) * 0.6;
  return min(min(body, tail), fin);
}

/** The water behind a pane: q = metres from the pane's middle, s = metres across and up per metre in, size = the pane, id = its number, show = how much of it is more than flat water. */
vec3 pondWater(vec2 q, vec2 s, vec2 size, float id, float px, float dist, float show) {
  float t = ${POND_CLOCK};
  float up = q.y / size.y + 0.5;
  vec2 bed = q + s * 0.9;
  vec2 kp = vec2(bed.x * 0.45 + t * 0.03, bed.y * 0.18);
  float caustic = smoothstep(0.50, 0.54, 0.6 * vnoise(kp * 4.0) + 0.4 * vnoise(kp * 9.0));
  vec3 deep = vec3(0.03, 0.33, 0.52);
  vec3 light = vec3(0.2, 0.96, 1.02);
  vec3 flat2 = mix(deep, light, clamp(up * 0.75 + 0.36, 0.0, 1.0));
  if (show <= 0.0) return flat2;
  vec3 col = mix(deep, light, clamp(up * 0.75 + 0.26 * caustic + 0.27, 0.0, 1.0));
  // The gravel and the weed at the back.
  float bp = px * (1.0 + 1.5 / dist);
  vec2 b = q + s * 1.5;
  b.y += 0.5 * size.y;
  float weed = floor(b.x / 0.42);
  float blade = abs(fract(b.x / 0.42) - 0.5 + 0.12 * sin(b.y * 5.0 + t)) * 0.42;
  col = mix(col, vec3(0.02, 0.36, 0.48), cut(-0.045, -blade, bp) * cut(-0.35 - 0.75 * hash(vec2(weed, id)), -b.y, bp) * step(0.45, hash(vec2(weed, id + 7.0))));
  col = mix(col, vec3(0.03, 0.2, 0.36), cut(-0.16 - 0.05 * sin(b.x * 3.0), -b.y, bp));
  // The carp, the farthest first, each in its own depth: farther ones take the water's colour.
  for (int i = 6; i >= 0; i--) {
    float n = float(i);
    float roll = hash(vec2(n * 3.1 + 2.7, id));
    float z = 0.25 + n * 0.24;
    float way = hash(vec2(n * 5.7 + 0.3, id)) > 0.5 ? 1.0 : -1.0;
    float lap = size.x + ${f(2 * POND.past)};
    float x = mod(t * (0.18 + 0.2 * roll) * way + (n + 0.35 * roll) * lap / 7.0, lap) - 0.5 * lap;
    float y = (hash(vec2(n * 9.3 + 1.0, id)) * 1.7 - 0.8) * size.y * 0.3 + 0.06 * sin(t + n);
    float big = ${f(POND.carp[0])} + ${f(POND.carp[1])} * roll;
    vec2 p = (q + s * z - vec2(x, y)) * vec2(way, 1.0) / big;
    float fp = px * (1.0 + z / dist) / big;
    float d = pondCarp(p, t + n * 3.0);
    float spots = 0.6 * vnoise(p * 9.0 + roll * 9.0) + 0.4 * vnoise(p * 20.0 + roll * 5.0);
    vec3 skin = spots > 0.5 ? vec3(1.35, 0.18, 0.05) : vec3(1.45, 1.32, 1.2);
    skin *= p.y < -0.028 ? 0.55 : 1.0;
    skin = mix(skin, vec3(0.02), cut(-0.013, -length(p - vec2(0.105, 0.018)), fp));
    float sunk = n * 0.09;
    col += vec3(1.0, 0.25, 0.08) * 0.3 * exp(-max(d, 0.0) * 16.0) * step(0.0, d) * (1.0 - n * 0.12);
    col = mix(col, mix(skin, col, sunk), cut(0.0, -d, fp));
    col = mix(col, mix(vec3(0.01, 0.012, 0.03), col, sunk), cut(-0.0085, -abs(d), fp));
  }
  // Strings of bubbles close behind the pane.
  vec2 r = vec2(q.x / 0.12, q.y / 0.22 - t * 1.4);
  float string2 = hash(vec2(floor(r.x), 5.0 + id));
  vec2 one = vec2(fract(r.x) - 0.5, fract(r.y + string2 * 7.0) - 0.5) * vec2(0.12, 0.22);
  col += step(0.86, string2) * cut(-0.006, -abs(length(one) - 0.029), px) * vec3(0.4, 0.9, 1.0);
  return mix(flat2, col, show);
}
`;

/** The clock of the aquarium: the seconds the game's figures lived through, so it stands where they stand. */
export class PondClock {
  private seconds = 7.3;

  constructor(private readonly facades: () => ShaderMaterial | null) {}

  apply(m: ShaderMaterial): void {
    m.setFloat(POND_CLOCK, this.seconds);
  }

  update(dt: number): void {
    const m = dt > 0 ? this.facades() : null;
    if (!m) return;
    this.seconds += dt;
    this.apply(m);
  }
}
