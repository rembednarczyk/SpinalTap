/**
 * The coat of the walls with a front of 2077 (ADR-0143 P3a-3): an even plaster with single strokes of a brush on it, two thirds of
 * them upright and the others across, in flat tones, some of them thin: the wall shows through. Many of them hang under the cornice, under the sills, by the frames and by the corners, few on the
 * open wall. The pattern keeps how far inside a stroke a point is and that stroke's turn, so one read says where the strokes are
 * for any share of them, with an edge that is sharp at arm's length too.
 */
export const WALL_COAT = {
  /** Metres of a tile of the strokes, and how much bigger the light ones are than the dark. */
  size: 3.1,
  pale: 1.19,
  /** The light of the tones in linear light: the darkest, the dark, the wall's own, the pale one; how much of its tone a thin stroke has, and which share of the strokes is laid thick. */
  tone: [0.84, 1.12, 1.55, 2.12],
  thin: 0.45,
  thick: 0.5,
  /** The share of the strokes that are there: on the open wall, how much more at the places they hang by, how much the coarse noise gathers them; and at which places the darkest are. */
  dark: [0.16, 0.38, 0.65],
  deep: 0.34,
  light: [0.26, 0.3, 0.3],
  /** How far the places reach (m): down from the cornice, down from a sill, off a frame, off a corner; and how much each counts. */
  reach: [1.5, 0.75, 0.42, 0.5],
  weight: [1, 0.85, 0.5, 0.55],
  /** The strokes: how many to a tile, how long and wide (m), how far an upright one leans; the share laid across, at which angles (radians) and how many of them the other way, for one hand leans one way; and how deep the tongues of a foot are (m). */
  stroke: { cols: 13, rows: 5, long: [0.3, 0.9], wide: [0.09, 0.35], lean: 0.16, across: 0.3, slant: [0.36, 1.04], other: 0.2, tongue: [0.015, 0.045] },
  /** How soft an edge is in pixels, and at how many metres to a pixel the strokes begin to go into their mean and are gone. */
  edge: 0.75,
  far: [0.03, 0.075],
  /** By day so much of it, and how light all of it is then. */
  day: 1.12,
  noon: 0.62,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const C = WALL_COAT;
/** The pattern's bytes: from and how far. */
const RANGE = { from: -1.1, to: 0.3 } as const;

/** `sampler`: the paint's texture, the strokes in its alpha. */
export const wallCoatGlsl = (sampler: string): string => /* glsl */ `
/** How far inside the strokes q is, less their turn; and how soft their edges are from here. */
vec2 coatRead(vec2 q) {
  float v = texture2D(${sampler}, q).a * ${f(RANGE.to - RANGE.from)} + ${f(RANGE.from)};
  return vec2(v, clamp(${f(C.edge)} * fwidth(v), 0.002, 0.4));
}

/** How much of a stroke there is when \`share\` of them are. */
float coatStroke(vec2 read, float share) {
  return smoothstep(-read.y, read.y, read.x + share) * step(0.001, share);
}

/** The same with the later ones of them thin. */
float coatLaid(vec2 read, float share) {
  return mix(${f(C.thin)}, 1.0, coatStroke(read, share * ${f(C.thick)})) * coatStroke(read, share);
}

/** The places the strokes hang by, 0..1: x the dark ones', y the pale ones'. top = metres down from the cornice, under = down from a sill (over 9 where none is), open = off the glass, corner = off the wall's end. */
vec2 coatPlaces(float top, float under, float open, float corner) {
  float eaves = 1.0 - smoothstep(0.1, ${f(C.reach[0])}, top);
  float sill = 1.0 - smoothstep(0.05, ${f(C.reach[1])}, under);
  float jamb = 1.0 - smoothstep(0.12, ${f(C.reach[2])}, open);
  float end = 1.0 - smoothstep(0.1, ${f(C.reach[3])}, corner);
  return vec2(max(max(${f(C.weight[0])} * eaves, ${f(C.weight[1])} * sill), max(${f(C.weight[2])} * jamb, ${f(C.weight[3])} * end)), max(jamb, end));
}

/** The coat at q (m): x its light, y how deep in the wall's own colour it is (0 pale .. 1 dark). */
vec2 wallCoat(vec2 q, vec2 places, float house, float gather, float px, float night) {
  float seen = 1.0 - smoothstep(${two(C.far)}, px);
  float more = gather - 0.5;
  vec2 at = q / ${f(C.size)} + house;
  float share = clamp(${f(C.dark[0])} + ${f(C.dark[1])} * places.x + ${f(C.dark[2])} * more, 0.0, 0.95);
  vec2 read = coatRead(at);
  float dark = coatLaid(read, share);
  float deep = coatStroke(read, ${f(C.deep)} * smoothstep(0.35, 1.0, places.x));
  float pale = coatLaid(coatRead(q / ${f(C.size * C.pale)} + 1.7 * house + 0.37), clamp(${f(C.light[0])} + ${f(C.light[1])} * places.y - ${f(C.light[2])} * more, 0.0, 0.95)) * (1.0 - dark);
  float k = mix(mix(mix(${f(C.tone[2])}, ${f(C.tone[3])}, pale), ${f(C.tone[1])}, dark), ${f(C.tone[0])}, deep);
  k = mix(${f(C.tone[2])}, k, seen);
  return vec2(k, seen * (0.45 - 0.45 * pale + 0.35 * dark + 0.2 * deep) + 0.45 * (1.0 - seen));
}
`;

/** How far inside the strokes each point is, 0..1, `size` texels to a side of a tile of \`WALL_COAT.size\` metres. */
export const coatPattern = (size: number, hash: (x: number, y: number) => number): Float32Array => {
  const F = WALL_COAT.stroke;
  const out = new Float32Array(size * size).fill(RANGE.from);
  const texel = WALL_COAT.size / size;
  for (let row = 0; row < F.rows; row++) for (let col = 0; col < F.cols; col++) {
    const h = (k: number): number => hash(col * 3 + k, row * 5 + 2 * k);
    const broad = h(11.9);
    const [long, wide] = [F.long[0] + (F.long[1] - F.long[0]) * h(7.3), F.wide[0] + (F.wide[1] - F.wide[0]) * broad ** 0.7];
    // The broad ones first, so the thick paint is broad and what is narrow is mostly thin; as many of each turn as before.
    const mean = (h(3.1) + 1 - broad) / 2;
    const turn = mean < 0.5 ? 2 * mean * mean : 1 - 2 * (1 - mean) ** 2;
    const slant = h(17.7) < F.across;
    const lean = slant ? (h(19.1) > F.other ? 1 : -1) * (F.slant[0] + (F.slant[1] - F.slant[0]) * h(23.3)) : (h(19.1) - 0.5) * 2 * F.lean;
    const half = [wide / 2, long / 2] as const;
    const [mx, my] = [((col + 0.5 + (h(29.9) - 0.5) * 1.3) / F.cols) * WALL_COAT.size, ((row + 0.5 * (col % 2) + 0.5 + (h(31.7) - 0.5) * 1.5) / F.rows) * WALL_COAT.size];
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const reach = Math.ceil((half[1] + 0.12) / texel);
    const [x0, y0] = [Math.round(mx / texel), Math.round(my / texel)];
    for (let y = y0 - reach; y <= y0 + reach; y++) for (let x = x0 - reach; x <= x0 + reach; x++) {
      const [dx, dy] = [(x + 0.5) * texel - mx, (y + 0.5) * texel - my];
      const [across, up] = [cos * dx + sin * dy, -sin * dx + cos * dy];
      // The brush lifted: its foot is in short tongues, its head nearly straight, its sides waver a little.
      const tongue = 0.5 + 0.5 * Math.sin(across * (46 + 40 * h(37.1)) + 9 * h(41.3));
      const foot = -half[1] + (F.tongue[0] + F.tongue[1] * h(43.7) ** 2) * tongue;
      const side = half[0] * (1 - 0.12 * Math.sin(up * 9 + 8 * h(47.9))) * Math.min(1, 0.86 + (up - foot) * 1.5);
      const inside = Math.min(side - Math.abs(across), up - foot, half[1] - up + 0.014 * Math.sin(across * 55 + 9 * h(53.1)));
      const v = (inside > 0 ? 0.25 * Math.min(1, inside / 0.05) : 14 * inside) - turn;
      const at = (((y % size) + size) % size) * size + (((x % size) + size) % size);
      if (v > out[at]!) out[at] = v;
    }
  }
  return out.map((v) => (Math.max(RANGE.from, Math.min(RANGE.to, v)) - RANGE.from) / (RANGE.to - RANGE.from));
};
