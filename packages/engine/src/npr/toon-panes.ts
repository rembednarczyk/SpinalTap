import { ROOM_LOOK } from "./toon-rooms";

/**
 * The panes of the superstructures of 2077 (ADR-0143 P3b-2, `?look=elewacje`), compiled in with the PANES define: a flat
 * polygon on a wall is a hole in it, with its reveal, its frame and the room behind it. The rays, the homes, the shops,
 * the lamps and the sky are the facades' own (`toon-rooms.ts`); new here are the panes' shapes and their numbers.
 *
 * A function of its own in the facades' material, not a branch in `facadeRoom`: that one works out its pane from the
 * wall's grid of windows, these are told theirs in their corners, and a facade's pixel pays for one comparison.
 */

export const PANES = "PANES";

/** The outlines: upright sides under a level top, under half a circle, an ellipse, and a tooth of a saw roof (its slope from the lower left up). */
export const PANE_SHAPE = { rect: 0, arch: 1, round: 2, tooth: 3 } as const;
/** What is behind: a home, a sleeping capsule, a greenhouse, four of the shops' rooms, a shaft nobody lights. */
export const PANE_ROOM = { home: 0, capsule: 1, green: 2, bar: 3, works: 4, office: 5, goods: 6, shaft: 7 } as const;
/** The upright bars: none, one, two; on a round pane three is a rose, spokes and a ring over stained glass. */
export type PaneBars = 0 | 1 | 2 | 3;

export interface PaneCode {
  /** Half its width and its height along its own plane (m). */
  readonly half: number;
  readonly high: number;
  readonly shape: keyof typeof PANE_SHAPE;
  readonly room: keyof typeof PANE_ROOM;
  readonly lit: boolean;
  /** Which room: panes of one room share it, 0..31. */
  readonly seed: number;
  readonly bars?: PaneBars;
  readonly transom?: boolean;
  /** An iron balustrade before it: at a wall's opening in the hole itself, before a greenhouse on the edge of its deck. */
  readonly rail?: boolean;
  /** How far the room goes to the left and to the right of the pane's middle, and its floor under the pane's foot (m). */
  readonly left: number;
  readonly right: number;
  readonly under: number;
  /** How far the pane's foot stands behind the foot of its room's front (m): a greenhouse's vault leans in. */
  readonly behind?: number;
}

/** Metres to a step of each number. */
export const PANE_STEP = { size: 0.02, side: 0.2, under: 0.32 } as const;
/** A greenhouse's: its panes stand edge to edge and lean in one over the other, so its left end, its floor and its front are told finer, and its width in the seed's place, one for all of them. */
export const GREEN_STEP = { wide: 0.4, side: 0.1, under: 0.02, behind: 0.05 } as const;
/** The lowest second coordinate of a pane: over everything `wallMeta` and `trimMeta` write. */
export const PANE_MARK = 32768 * 64;

const step = (x: number, unit: number, most: number): number => Math.max(0, Math.min(most, Math.round(x / unit)));

/** A pane's numbers as its corners carry them: uv2, and the colour's alpha (under a quarter, as all that is self-lit). Each keeps to 17 bits: the card's interpolation loses the last ones. */
export const paneMeta = (p: PaneCode): { readonly meta: readonly [number, number]; readonly alpha: number } => {
  const green = p.room === "green";
  // A greenhouse's pane is under 5.1 m high: the height's top bit is the odd one of its left end's finer steps.
  const fine = step(p.left, GREEN_STEP.side, 127);
  const size = step(p.half, PANE_STEP.size, 255) * 512 + (green ? step(p.high, PANE_STEP.size, 255) + (fine & 1) * 256 : step(p.high, PANE_STEP.size, 511));
  const deep = step(p.under, GREEN_STEP.under, 255);
  const more = green ? (deep >> 4) + (p.rail ? 16 : 0) : (p.bars ?? 0) + (p.transom ? 4 : 0) + (p.rail ? 8 : 0);
  const code = (green ? step(p.left + p.right, GREEN_STEP.wide, 31) : p.seed & 31) + (p.lit ? 32 : 0) + PANE_ROOM[p.room] * 64 + PANE_SHAPE[p.shape] * 512 + more * 2048;
  const left = green ? fine >> 1 : step(p.left, PANE_STEP.side, 63);
  // All panes of a hall tell one width of it, or its lamps would hang at another step behind each: the right end is what the left one leaves of it. The hair's breadth less keeps a width on a half step to one side.
  const right = step(step(p.left + p.right - 1e-6, PANE_STEP.side, 126) - left, 1, 63);
  const room = left * 1024 + (green ? step(p.behind ?? 0, GREEN_STEP.behind, 63) : right) * 16 + (green ? deep & 15 : step(p.under, PANE_STEP.under, 15));
  return { meta: [size, PANE_MARK + code * 64], alpha: room / 262144 };
};

/** The colour's alpha on every painted face of a superstructure: over the dressing's glass, under a plain surface (`DRESS_FLAG`), so nothing else reads it. */
export const SUPER_MARK = 0.83;

/** The panes' own look (m). */
export const PANE_LOOK = {
  /** How deep the glass sits in the wall, the frame's width, a bar's and how thick the bars are. */
  reveal: 0.16,
  frame: 0.05,
  /** The lead round a greenhouse's panes: its ribs are the gaps between them (`types/conservatory.ts`). */
  lead: 0.008,
  bar: 0.045,
  thick: 0.06,
  /** The balustrade's height and its pickets' step; a greenhouse's: its height, how far before the glass it stands (`conservatory.ts`). */
  rail: [0.95, 0.24],
  fence: [0.9, 0.56],
  /** The surround of an opening: how wide it is at most, its share of a small pane's half, its light and its sill's over the steel's: about twice the wall's light. */
  band: [0.1, 0.16, 1.8, 2.45],
  /** The cold lilac of a surround and of the bars before a dark room, over the steel's own colour; how light those bars are, and before a lit room. */
  lilac: [1.12, 0.96, 1.22],
  bars: [1.5, 0.55],
  /** By day, when the sun lights them as well: how much of that light and of that lilac is left. */
  noon: [0.75, 0.5],
  /** The least light of a reveal's faces, and how much of its lamps a lit room throws on them. */
  jamb: [0.32, 0.7],
  /** Somebody by the glass of a hall: how far in, and how high up the pane the head comes, seen from the street. */
  close: [0.9, 0.6],
  /** The sky's slanting glint: how strong next to a tenement's, and one pane in how many has it. */
  glint: [0.5, 3],
  /** How many of the places in each of a greenhouse's three rows have a plant: a quarter of its panes show one. */
  plants: 0.1,
  /** A greenhouse's round lamps: about how far apart in a row, how big, how high they hang, how far behind the glass: so near that each is whole in its pane from the street, from the roofs' height, from across and from the roof past the gable. Its trough along the back: from and to, and how high the leaves over it reach (m). */
  globes: [2.3, 0.19, 2.3, 0.2],
  trough: [1.55, 1.85, 0.5],
  /** Its rows of beds: how far in the first is, how far apart they are (m). */
  rows: [0.55, 1.45],
  /** Its two people: where along the house, how far in (m). */
  gardeners: [0.24, 1.25, 0.7, 2.7],
  /** About how far apart a hall's lamps hang (m): in whole steps, half of one from its end walls. So the gallery of the evening light has one behind the middle of each of its arches. */
  hung: 1.65,
  /** How deep the capsules and the greenhouse are, and the greenhouse's height. */
  depth: { capsule: 1.7, green: 5.3 },
  roof: 4.7,
  /** The frame's steel. */
  steel: [0.33, 0.36, 0.43],
  /** How much of its own paint a superstructure shows at night with no light on it, and of that its sides, its tops and its undersides. */
  own: 0.36,
  turned: [0.74, 0.85, 0.4],
  /** How far that light pulls a paint from its grey: the night's own blue-grey over it eats a third of its colour. */
  rich: 1.7,
  /** How much of a room's lamps is left by day. */
  day: 0.3,
  /** The plates of the walls: how wide and high, half their seam. */
  plate: [1.15, 1.7, 0.014],
  /** A step between two people of a hall, and how many of the places are taken. */
  crowd: [1.5, 0.4],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const L = PANE_LOOK;
const R = ROOM_LOOK;

export const PANES_GLSL = /* glsl */ `
#ifdef PANES
bool isPane(vec2 meta) {
  return meta.y > ${f(PANE_MARK - 32)};
}

/** The plates of a superstructure's wall: seams dark over a lit edge, no two plates in quite the same tone. */
float plated(vec2 q, float dist) {
  float px = max(dist * 0.0016, 0.0015);
  float row = floor(q.y / ${f(L.plate[1])});
  vec2 at = vec2(q.x / ${f(L.plate[0])} + 0.5 * mod(row, 2.0), q.y / ${f(L.plate[1])});
  vec2 cell = floor(at);
  vec2 in2 = fract(at) * vec2(${f(L.plate[0])}, ${f(L.plate[1])});
  vec2 off = min(in2, vec2(${f(L.plate[0])}, ${f(L.plate[1])}) - in2);
  float seam = calm(cut(-${f(L.plate[2])}, -min(off.x, off.y), px), 0.03, 0.03 / px);
  float lit = calm(span(in2.y, ${f(L.plate[2])}, ${f(3 * L.plate[2])}, px), 0.02, 0.03 / px);
  float tone = 0.9 + 0.2 * hash(cell + 3.0);
  // Rivets down both sides of an upright seam.
  float stud = cut(-0.017, -length(vec2(off.x - 0.075, (fract(in2.y / 0.283) - 0.5) * 0.283)), px) * clear(0.034 / px);
  return mix(1.0, tone, clear(0.4 / px)) * (1.0 - 0.6 * seam + 0.35 * lit + 0.4 * stud);
}

/** The step of lamps in a row over a width: whole steps of about \`about\`. A hall's hang in the middle of theirs, a greenhouse's a quarter in, behind the middle of a pane. */
float lampStep(float wide, float about) {
  return wide / max(floor(wide / about + 0.5), 1.0);
}

/** The light of its own a superstructure keeps at night, laid under the street's (\`max\`), so its walls stand out of the sky and its edges read: its sides darker than its front, its undersides darkest. */
vec3 superNight(vec3 paint, vec3 n) {
  float turned = mix(1.0, ${f(L.turned[0])}, smoothstep(0.3, 0.9, abs(n.x)));
  turned = n.y > 0.5 ? ${f(L.turned[1])} : n.y < -0.5 ? ${f(L.turned[2])} : turned;
  float grey = dot(paint, vec3(0.3, 0.59, 0.11));
  return mix(vec3(grey), paint, ${f(L.rich)}) * ${f(L.own)} * turned;
}

/** How far inside a pane's outline a point is (m), below 0 outside; q from the middle of its foot, half2 and high its sizes. */
float paneInside(vec2 q, float half2, float high, float shape) {
  float side = half2 - abs(q.x);
  float level = min(q.y, high - q.y);
  if (shape < 0.5) return min(side, level);
  if (shape < 1.5) {
    float spring = max(high - half2, 0.0);
    return q.y < spring ? min(side, q.y) : min(q.y, half2 - length(vec2(q.x, q.y - spring)));
  }
  vec2 r = vec2(half2, high * 0.5);
  if (shape < 2.5) return (1.0 - length((q - vec2(0.0, r.y)) / r)) * min(r.x, r.y);
  return min(min(q.y, half2 - q.x), ((q.x + half2) * high - q.y * 2.0 * half2) / length(vec2(high, 2.0 * half2)));
}

/** The frame's bars at q, 1 on them: uprights, a transom, a rose's spokes and ring. */
float paneBars(vec2 q, float half2, float high, float shape, float bars, float transom, float px) {
  float w = ${f(L.bar / 2)};
  if (shape > 1.5 && shape < 2.5 && bars > 2.5) {
    vec2 c = q - vec2(0.0, high * 0.5);
    float turn = abs(fract(atan(c.y, c.x) / 0.7853982) - 0.5) * 0.7853982;
    float spoke = cut(-w * 1.3, -length(c) * (0.3926991 - turn), px) * step(0.44 * half2, length(c));
    return max(spoke, span(length(c), 0.44 * half2 - w * 1.4, 0.44 * half2 + w * 1.4, px));
  }
  if (shape > 0.5 && shape < 1.5 && bars > 2.5) {
    // A gable's fan: spokes from the middle of its foot, two arcs across them.
    vec2 c = vec2(q.x, q.y - max(high - half2, 0.0));
    float turn = abs(fract(atan(c.y, c.x) / 0.5235988 + 0.5) - 0.5) * 0.5235988;
    float spoke = cut(-w, -length(c) * turn, px) * step(0.3 * half2, length(c));
    return max(spoke, max(span(length(c), 0.3 * half2 - w, 0.3 * half2 + w, px), span(length(c), 0.66 * half2 - w, 0.66 * half2 + w, px)));
  }
  float upright = bars < 0.5 ? 0.0 : bars < 1.5 ? cut(-w, -abs(q.x), px) : cut(-w, -abs(abs(q.x) - half2 / 3.0), px);
  float at = shape > 0.5 && shape < 1.5 ? high - half2 : high * 0.7;
  return max(upright, transom * cut(-w, -abs(q.y - at), px));
}

/** People over a room's width at z metres in: x how much of the pixel is theirs, y how much of that is hair. */
vec2 paneCrowd(vec2 from, vec2 s, float z, float id, float px) {
  float x = from.x + s.x * z;
  float n = floor(x / ${f(L.crowd[0])});
  float h = hash(vec2(n, id + z));
  if (h > ${f(L.crowd[1])}) return vec2(0.0);
  float turn = h * 40.0 - floor(h * 40.0) > 0.5 ? 1.0 : -1.0;
  return shopper(vec2((x - (n + 0.35 + 0.3 * h) * ${f(L.crowd[0])}) * turn, from.y + s.y * z), floor(h / ${f(L.crowd[1])} * 2.99), px);
}

/** A sleeping capsule: a warm shell with one band of light along its ceiling, a mattress and its pillow, somebody sitting up or a bag. */
vec3 capsuleRoom(vec2 from, vec2 s, vec2 size, vec3 light, float id, float px, float dist) {
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), ${f(L.depth.capsule)});
  vec2 at = from + s * hit.x;
  float fine = px * (1.0 + hit.x / dist);
  vec3 pale = mix(light, vec3(1.0), 0.5) * 1.08;
  vec3 col = hit.y > 2.5 ? dusk(light, 0.6) : hit.y > 1.5 ? light * 1.02 : hit.y > 0.5 ? dusk(light, 0.88) : light;
  if (hit.y < 0.5) {
    // The back: a screen, a shelf over it with somebody's things.
    float left = hash(vec2(id, 4.0)) > 0.5 ? 0.3 : 0.68;
    vec2 p = at - vec2(size.x * left, size.y * 0.62);
    col = mix(col, dusk(light, 0.4) * vec3(0.7, 0.9, 1.2), cut(-0.3, -abs(p.x), fine) * cut(-0.18, -abs(p.y), fine));
    col = mix(col, dusk(light, 0.42), span(p.y, 0.3, 0.34, fine));
    float h = hash(vec2(floor(at.x / 0.16), id));
    col = mix(col, dusk(light, 0.55), span(fract(at.x / 0.16), 0.15, 0.85, fine / 0.16) * span(p.y, 0.34, 0.38 + 0.16 * h, fine) * step(0.4, h));
  } else if (hit.y < 1.5) col = mix(col, pale, span(at.y, size.y * 0.72, size.y * 0.78, fine));
  else if (hit.y < 2.5) {
    // The ceiling from the street: plain, one broad band of light along it.
    float lean = fine / max(abs(s.y), 0.12);
    col = mix(dusk(light, 0.78), pale, cut(-0.17, -abs(at.x - size.x * 0.5), fine) * span(hit.x, 0.12, 1.55, lean));
  }
  // The mattress along the capsule, its edge lit, a pillow and a turned-back cover.
  float mz = 0.45;
  if (mz < hit.x) {
    vec2 m = from + s * mz;
    float mp = px * (1.0 + mz / dist);
    float bed = cut(-0.52, -m.y, mp);
    vec3 cloth = m.x < size.x * (0.35 + 0.3 * hash(vec2(id, 9.0))) ? dusk(light, 0.62) * vec3(1.0, 0.72, 0.78) : dusk(light, 0.8);
    float who = step(0.45, hash(vec2(id, 13.0)));
    vec2 body = shopper(m - vec2(size.x * mix(0.36, 0.62, hash(vec2(id, 15.0))), 0.1), 2.0, mp);
    col = mix(col, mix(dusk(light, 0.34) * vec3(1.0, 0.72, 0.78), dusk(light, 0.14), body.y), body.x * who);
    col = mix(col, mix(cloth, pale, span(m.y, 0.47, 0.52, mp)), bed);
  }
  return col;
}

/** Leaves on stems, 1 on a plant: p from the middle of a pot's foot, high metres of it. */
float leafy(vec2 p, float high, float h, float px) {
  float pot = cut(-0.16 - 0.1 * p.y, -abs(p.x), px) * span(p.y, 0.0, 0.3, px);
  float bent = p.x - 0.07 * sin(p.y * 3.0 + h * 9.0);
  float x = abs(bent);
  // The leaves grow by turns, now to the left and now to the right, each of its own length and droop.
  float at = p.y / 0.3 + (bent > 0.0 ? 0.5 : 0.0);
  float n = floor(at);
  float roll = hash(vec2(n, h * 91.0 + (bent > 0.0 ? 7.0 : 0.0)));
  // Never nought: over the plant's top the leaves are masked, but a division by nought there would be no colour at all.
  float reach = (0.2 + 0.34 * roll) * (1.0 - 0.5 * min(p.y / high, 1.0));
  float far = x / reach;
  float leaf = cut(0.0, 0.34 * reach * far * (1.0 - far) * 1.6 - abs(fract(at) * 0.3 - 0.1 - 0.5 * x * (1.0 - (0.6 + 0.5 * roll) * far)), px);
  return max(pot, max(leaf, cut(-0.018, -x, px)) * span(p.y, 0.25, high, px));
}

/** One of the two who tend a greenhouse: k 0 by its near bed, 1 further in and turned the other way. No wall is ever before them: they stand inside the room. */
vec2 gardener(vec2 from, vec2 s, float wide, float k, float px, float dist) {
  float in3 = k > 0.5 ? ${f(L.gardeners[3])} : ${f(L.gardeners[1])};
  vec2 m = from + s * in3;
  return shopper(vec2((m.x - wide * (k > 0.5 ? ${f(L.gardeners[2])} : ${f(L.gardeners[0])})) * (k > 0.5 ? -1.0 : 1.0), m.y - 0.2), k, px * (1.0 + in3 / dist));
}

/** A greenhouse, one hall behind all of its panes: ribs and a trough of green along its back at one height, a plant here and there on its low beds, two people, big lamps that burn as much as \`burn\`, clear glass high up. */
vec3 greenRoom(vec2 from, vec2 s, vec2 size, vec3 light, float id, float z0, float px, float dist, float burn) {
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), ${f(L.depth.green)});
  vec2 at = from + s * hit.x;
  float fine = px * (1.0 + hit.x / dist);
  // The light lies on the beds and dies up the vault.
  float up = clamp(at.y / size.y, 0.0, 1.0);
  vec3 col = hit.y > 2.5 ? dusk(light, 0.72) : mix(light * 1.04, dusk(light, 0.82), up);
  // One rib along the back and one along the vault, faint: its glass stays clear. None on an end wall, where it ran aslant through the panes.
  col *= 1.0 - 0.08 * cut(-0.03, -abs((hit.y > 1.5 ? hit.x : at.y) - 2.1), fine) * (hit.y > 0.5 && hit.y < 1.5 ? 0.0 : step(hit.y, 2.5));
  // Two panes to a lamp: the lamps hang in the middle of a pane, the back's ribs stand behind the glass's.
  float pitch = lampStep(size.x, ${f(L.globes[0])});
  if (hit.y < 1.5) {
    float along = hit.y < 0.5 ? at.x : hit.x;
    float low = 1.0 - smoothstep(2.4, 3.0, at.y);
    float rib = cut(-0.035, -abs(fract(along / pitch * 2.0 + 0.5) - 0.5) * pitch * 0.5, fine);
    col = mix(col, dusk(light, 0.5), rib * low);
  }
  if (hit.y < 0.5) {
    // The trough of green along the back alone, its lip in the light, its leaves of many heights: on an end wall it ran down through the panes as a fallen beam.
    float n = floor(at.x / 0.21);
    float leaves = ${f(L.trough[1])} + ${f(L.trough[2])} * hash(vec2(n, id)) * (1.0 - abs(fract(at.x / 0.21) - 0.5) * 1.6);
    col = mix(col, mix(vec3(0.1, 0.19, 0.12), light * vec3(0.34, 0.52, 0.22), 0.55 + 0.3 * hash(vec2(n, id + 1.0))), span(at.y, ${f(L.trough[1])}, leaves, fine));
    col = mix(col, dusk(light, mix(0.26, 0.6, cut(${f(L.trough[1] - 0.05)}, at.y, fine))), span(at.y, ${f(L.trough[0])}, ${f(L.trough[1])}, fine));
  }
  vec2 near2 = z0 > ${f(L.rows[0])} ? vec2(0.0) : gardener(from, s, size.x, 0.0, px, dist);
  vec2 deep2 = gardener(from, s, size.x, 1.0, px, dist);
  for (int k = 2; k >= 0; k--) {
    float z = ${f(L.rows[0])} + ${f(L.rows[1])} * float(k);
    if (z > hit.x || z < z0) continue;
    vec2 g = from + s * z;
    float gp = px * (1.0 + z / dist);
    float n = floor(g.x / 0.95);
    float h = hash(vec2(n + 7.0 * float(k), id));
    float grown = max(h - ${f(1 - L.plants)}, 0.0) / ${f(L.plants)};
    float high = 0.7 + 0.9 * grown;
    float leaf = leafy(vec2(g.x - (n + 0.35 + 0.3 * grown) * 0.95, g.y - 0.32), high, h, gp) * step(${f(1 - L.plants)}, h);
    vec3 tone = mix(vec3(0.1, 0.19, 0.12), light * vec3(0.34, 0.52, 0.22), 0.35 + 0.32 * float(k)) * (grown > 0.5 ? 1.15 : 0.85);
    if (k < 2) {
      // Behind this bed one of the two.
      vec2 who = k > 0 ? deep2 : near2;
      col = mix(col, mix(light * vec3(0.24, 0.15, 0.2), light * 0.1, who.y), who.x);
    }
    // No leaf goes over anybody: from wherever one looks they stand before the plants, behind the beds.
    col = mix(col, tone, leaf * (1.0 - max(near2.x, deep2.x)));
    // The bed the pots stand on.
    float bed = cut(-0.36, -g.y, gp);
    col = mix(col, dusk(light, mix(0.2, 0.5, cut(0.31, g.y, gp))), bed * step(0.3, h + float(k)));
  }
  // Round lamps in one row close behind the glass, so none slips behind a rib as the eye walks along the house or looks up from the street, their flexes no more than a shade on the glass; by day balls of white glass.
  float lz = ${f(L.globes[3])};
  if (lz < hit.x && lz >= z0) {
    vec2 g = from + s * lz;
    float gp = px * (1.0 + lz / dist);
    vec2 l = vec2((abs(fract(g.x / pitch + 0.25) - 0.5)) * pitch, g.y - ${f(L.globes[2])});
    col *= 1.0 - 0.07 * cut(-0.012, -l.x, gp) * cut(0.17, l.y, gp);
    col = mix(col, mix(dusk(light, 0.9), vec3(1.0, 0.95, 0.82) * 1.05, burn), cut(-${f(L.globes[1])}, -length(l), gp));
  }
  return col;
}

/** The room behind a pane: from = the ray's point in the plane of the room's front, z0 = how far in the pane itself is, burn = how much its lamps glare. */
vec3 paneRoom(vec2 from, vec2 s, vec2 size, vec4 pane, vec3 light, float kind, float id, float z0, float px, float dist, float burn) {
  if (kind < 0.5) return homeRoom(from, s, size, pane, light, id, px, dist);
  if (kind < 1.5) return capsuleRoom(from, s, size, light, id, px, dist);
  if (kind < 2.5) return greenRoom(from, s, size, light, id, z0, px, dist, burn);
  if (kind > 6.5) {
    // A shaft: black, or a lamp's column in a lantern.
    vec2 m = from + s * 0.35;
    return light * (0.5 + 0.7 * cut(-0.1, -abs(m.x - size.x * 0.5), px));
  }
  vec3 col = shopRoom(from, s, size, pane, light, id, kind < 3.5 ? 1.0 : kind - 1.0, px, dist);
  // A hall is wider than a shop: a row of lamps and people all along it.
  float lp = px * (1.0 + 1.9 / dist);
  vec2 l = from + s * 1.9;
  float each = lampStep(size.x, ${f(L.hung)});
  bool open = l.x > 0.0 && l.x < size.x && l.y > 0.0;
  if (open) {
    col = hungLamp(col, vec2((fract(l.x / each) - 0.5) * each, l.y - min(size.y - 0.55, 3.0)), light, lp);
    vec2 who = paneCrowd(from, s, 1.7, id, lp);
    col = mix(col, mix(light * vec3(0.3, 0.17, 0.2), light * 0.11, who.y), who.x);
  }
  // One of them may stand close behind the glass, the head at a little over half the pane from the street.
  if (hash(vec2(id, 53.0)) < 0.25) return col;
  vec2 w = from + s * ${f(L.close[0])};
  float lift = clamp(pane.y + ${f(L.close[1])} * (pane.w - pane.y) - 1.25, -0.4, 0.7);
  float turn = hash(vec2(id, 51.0)) > 0.5 ? 1.0 : -1.0;
  vec2 one = shopper(vec2((w.x - size.x * (0.2 + 0.6 * hash(vec2(id, 55.0)))) * turn, w.y - lift), floor(hash(vec2(id, 71.0)) * 2.99), px * (1.0 + ${f(L.close[0])} / dist));
  return mix(col, mix(light * vec3(0.2, 0.12, 0.15), light * 0.07, one.y), one.x);
}

/** A pane with its reveal, frame and room. q = its own metres, code and tint = \`paneMeta\` and the lamp's colour, wall = the steel round it in this place's light. */
vec3 superPane(vec2 q, vec2 meta, vec4 tint, vec3 wall, vec3 n, vec3 v, vec3 along, float dist, float night) {
  float size2 = floor(meta.x + 0.5);
  float half2 = floor(size2 / 512.0) * ${f(PANE_STEP.size)};
  float tall = mod(size2, 512.0);
  float code = floor(meta.y / 64.0 + 0.5) - 32768.0;
  float seed = mod(code, 32.0);
  float lit = mod(floor(code / 32.0), 2.0);
  float kind = mod(floor(code / 64.0), 8.0);
  float shape = mod(floor(code / 512.0), 4.0);
  float more = floor(code / 2048.0);
  bool green = kind > 1.5 && kind < 2.5;
  float odd = green ? floor(tall / 256.0) : 0.0;
  float high = (tall - odd * 256.0) * ${f(PANE_STEP.size)};
  float bars = green ? (shape > 0.5 ? 3.0 : 0.0) : mod(more, 4.0);
  float transom = green ? 0.0 : mod(floor(more / 4.0), 2.0);
  float rail = green ? floor(more / 16.0) : floor(more / 8.0);
  if (green) more -= 16.0 * rail;
  float far = floor(tint.a * 262144.0 + 0.5);
  float left = floor(far / 1024.0) * ${f(PANE_STEP.side)} + odd * ${f(GREEN_STEP.side)};
  float ends = mod(floor(far / 16.0), 64.0);
  float wide2 = green ? seed * ${f(GREEN_STEP.wide)} : left + ends * ${f(PANE_STEP.side)};
  float under = green ? (more * 16.0 + mod(far, 16.0)) * ${f(GREEN_STEP.under)} : mod(far, 16.0) * ${f(PANE_STEP.under)};
  if (green) seed = 5.0;

  float day = 1.0 - night;
  float facing = max(dot(v, n), 0.05);
  vec3 up = normalize(vec3(0.0, 1.0, 0.0) - n * n.y);
  vec2 s = vec2(-dot(v, along), -dot(v, up)) / facing;
  float px = max(dist * 0.0014 / mix(1.0, facing, ${f(R.slant)}), 0.0015);
  float show = 1.0 - smoothstep(${f(R.near)}, ${f(R.far)}, dist);
  // A greenhouse's glass lies on its ribs, not in a wall.
  float deep = (green ? 0.03 : ${f(L.reveal)}) * show;
  vec2 in2 = q + s * deep;
  bool rose = shape > 1.5 && shape < 2.5 && bars > 2.5;
  // The surround is the outline's own rim: the hole is that much smaller than the polygon.
  float band = green || rose ? 0.0 : min(${f(L.band[0])}, ${f(L.band[1])} * min(half2, 0.5 * high));
  float open = paneInside(in2, half2, high, shape) - band;
  float edge2 = paneInside(q, half2, high, shape);
  float brink = edge2 - band;
  // The lilac steel of the surround and of a dark room's bars, over the wall's.
  vec3 lilac = mix(vec3(1.0), vec3(${L.lilac.map(f).join(", ")}), mix(${f(L.noon[1])}, 1.0, night)) * mix(${f(L.noon[0])}, 1.0, night);
  float lamp = lit * mix(${f(L.day)}, 1.0, night);
  vec3 light = tint.rgb;

  // The reveal, by which way its face looks: the lintel in shadow, the sill in the light, one jamb darker than the other.
  vec2 e = vec2(0.01, 0.0);
  vec2 face = vec2(paneInside(in2 + e.xy, half2, high, shape) - paneInside(in2 - e.xy, half2, high, shape), paneInside(in2 + e.yx, half2, high, shape) - paneInside(in2 - e.yx, half2, high, shape)) * 50.0;
  float tone = max(0.36 - 0.1 * face.x + (face.y > 0.0 ? 0.5 : 0.16) * face.y, ${f(L.jamb[0])});
  float into = clamp(brink / max(brink - open, 1e-4), 0.0, 1.0);
  vec3 col = wall * tone + light * lamp * ${f(L.jamb[1])} * smoothstep(0.0, 1.0, into);

  // Where the pane is in its room: over the floor, and in from the foot of the front.
  vec3 outward = normalize(vec3(n.x, 0.0, n.z) + along * 1e-5);
  vec2 s2 = vec2(-dot(v, along), -v.y) / max(dot(v, outward), 0.07);
  float z0 = (green ? ends * ${f(GREEN_STEP.behind)} : 0.0) - in2.y * dot(up, outward);
  vec2 from = vec2(in2.x + left, under + in2.y * up.y) - s2 * z0;

  if (open > -px) {
    float id = seed * 7.0 + 3.0;
    // From afar a flat light, a little less of it by the floor, or the sky in a dark pane.
    float rise = clamp(in2.y / max(high, 0.1), 0.0, 1.0);
    vec3 flat2 = mix(mix(vec3(0.03, 0.034, 0.055), vec3(0.17, 0.19, 0.28), rise * rise) * mix(1.0, 1.8, day), light * mix(0.62, 0.95, rise), lamp);
    vec3 seen = flat2;
    vec3 stain = vec3(1.0);
    if (rose) {
      vec2 c = in2 - vec2(0.0, high * 0.5);
      float wedge = floor(atan(c.y, c.x) / 0.3926991 + 0.5);
      bool heart = length(c) < 0.44 * half2;
      if (heart) light = vec3(1.0, 0.6, 0.25);
      else stain = mix(vec3(0.6, 0.35, 0.5), vec3(1.25, 1.1, 1.15), hash(vec2(mod(wedge, 16.0), seed)));
      flat2 = light * stain * 0.75 * lamp;
      seen = flat2;
    }
    if (show > 0.0) {
      float ceil2 = green ? ${f(L.roof)} : max(under + high * up.y + 0.32, kind > 0.5 && kind < 1.5 ? 0.0 : 2.5);
      vec2 size = vec2(max(wide2, 2.0 * half2), ceil2);
      vec4 pane = vec4(left - half2, under, left + half2, under + high);
      vec3 room = paneRoom(from, s2, size, pane, light, kind, id, z0, px, dist, night) * stain;
      float glint = ${f(L.glint[0])} * step(mod(seed + floor(half2 * 50.0), ${f(L.glint[1])}), 0.5);
      vec3 mirror = paneSky(in2, reflect(-v, n), seed, px, day, glint);
      // By day a greenhouse is its sky.
      if (green) mirror *= mix(vec3(1.0), vec3(1.25, 1.45, 1.6), day);
      seen = mix(seen, glazed(room, mirror, pow(1.0 - facing, 3.0), cut(-0.18, -open, px) * step(face.y, -0.5), lamp, day) + vec3(0.085, 0.095, 0.14) * rise * rise * (1.0 - lamp), show);
    }
    // The bars stand out of the glass: their front, and behind it their dark side.
    float rim = green ? ${f(L.lead)} : ${f(L.frame)};
    float edge = cut(-rim, -open, px);
    float front = max(edge, paneBars(in2, half2, high, shape, bars, transom, px));
    vec2 in3 = in2 + s * ${f(L.thick)} * show;
    float back = max(cut(-rim, -paneInside(in3, half2, high, shape), px), paneBars(in3, half2, high, shape, bars, transom, px));
    vec3 iron = green ? wall * 0.7 : mix(wall * lilac * ${f(L.bars[0])}, wall * ${f(L.bars[1])}, lit);
    seen = mix(seen, wall * 0.12 + light * lamp * 0.1, back);
    seen = mix(seen, iron, front);
    col = mix(col, seen, cut(0.0, open, px));
  }
  // The surround, lighter than the wall, its sill the lightest; a line round the hole and one round the surround, as the ink draws a corner.
  vec3 line = wall * 0.1 + vec3(0.008, 0.008, 0.014);
  float wide = max(${f(R.edge[0])}, ${f(R.edge[1])} * px);
  if (band > 0.0) {
    vec3 round2 = wall * lilac * (q.y < band && shape < 1.5 ? ${f(L.band[3])} : ${f(L.band[2])});
    round2 = mix(round2, line, 0.85 * cut(-0.5 * wide, -edge2, px) * show);
    col = mix(col, round2, cut(0.0, -brink, px));
  }
  float ink = band > 0.0 ? span(brink, -0.25 * wide, 0.75 * wide, px) : cut(-wide, -brink, px);
  col = mix(col, line, 0.85 * ink * show);
  // A black balustrade before the hole: a foot rail, pickets and a handrail with the sky on its top.
  if (rail > 0.5 && green) {
    // Its posts and its handrail are the deck's own (\`railing\`): the pickets between them stand in their plane, before the glass.
    vec2 r = from - s2 * ${f(L.fence[1])};
    float picket = calm(cut(-0.016, -abs(fract(r.x / ${f(L.rail[1])}) - 0.5) * ${f(L.rail[1])}, px), 0.133, 0.14 / px);
    col = mix(col, vec3(0.012, 0.012, 0.018), picket * span(r.y, 0.0, ${f(L.fence[0])}, px));
  } else if (rail > 0.5) {
    float picket = calm(cut(-0.02, -abs(fract(q.x / ${f(L.rail[1])}) - 0.5) * ${f(L.rail[1])}, px), 0.167, 0.14 / px) * cut(-${f(L.rail[0])}, -q.y, px);
    float bar = max(span(q.y, 0.1, 0.14, px), span(q.y, ${f(L.rail[0] - 0.05)}, ${f(L.rail[0])}, px));
    col = mix(col, vec3(0.012, 0.012, 0.018), max(picket, bar));
    col = mix(col, wall * 1.5, span(q.y, ${f(L.rail[0])}, ${f(L.rail[0] + 0.022)}, px));
  }
  return col;
}
#endif
`;

/** After `kept`: a pane's code is over the landmarks' mark, and a pane is no landmark. */
export const PANES_KEPT_GLSL = /* glsl */ `#if defined(PANES) && defined(DUSK)
  if (isPane(vUV2)) kept = 0.0;
#endif
`;

/** After the dusk's own measure of how high over the street a point is: a pane's coordinates start at its own foot, not at the street. */
export const PANES_UP_GLSL = /* glsl */ `#ifdef PANES
    if (isPane(vUV2)) up = 1.0;
#endif
`;

/** Before the lights: what is round a pane is its frame's steel, its corners' colour is the lamp behind it; a wall is plated. */
export const PANES_PAINT_GLSL = /* glsl */ `#ifdef PANES
  vec3 own2077 = vec3(0.0);
  if (isPane(vUV2)) {
    albedo = vec3(${L.steel.map(f).join(", ")});
    own2077 = superNight(albedo, n);
  } else if (vColor.a > ${f(SUPER_MARK - 0.05)} && vColor.a < ${f(SUPER_MARK + 0.05)}) {
    float plates = vUV2.x > 0.25 && vUV2.x < 0.75 && abs(n.y) < 0.5 ? plated(vUV, dist) : 1.0;
    albedo *= plates;
    own2077 = superNight(vColor.rgb * plates, n);
  }
#endif
`;

/** After the facades' own glass, while \`color\` is still the wall's: nothing of that glass is on a pane. */
export const PANES_MAIN_GLSL = /* glsl */ `#ifdef PANES
  color = max(color, own2077 * night);
  bool pane2077 = isPane(vUV2);
  vec3 paneSeen = pane2077 ? superPane(vUV, vUV2, vColor, color, n, v, wallward, dist, night) : vec3(0.0);
#endif
`;
