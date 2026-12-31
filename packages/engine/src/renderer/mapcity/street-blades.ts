import { type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import type { FacadeFrame, Wall } from "./facade-frame";
import { isFront, lookOfId } from "./facade2077/assigned";
import { MAP_SIGN_KIND, type SignGround, flatOnWall } from "./sign-plan";
import { hushedOnWall } from "./remembrance-clear";
import { type Uv, quadUv } from "./sink-ops";

/**
 * The upright signs of the model street (ADR-0143 F3), by turns on the two sides of Krakowskie on either hand of the clinic:
 * a dark case on two arms, a neon frame round its face and letters of the ads' atlas (`AD_BANNERS`) down it, read from both
 * ends of the street. Their light is in the cell's sign mesh, so it is among the neons' sources (`signSources`), and the case
 * in the buildings' own mesh: no draw call of their own. A table made by hand, like the fronts' (`assigned.ts`): each hangs
 * where no balcony, bay, window with somebody in it, cable or sign of the game is, and none between the clinic's mural and
 * portal and Neon Koi's sign. Towards the ends of the street they hang closer, as the sketch has them.
 */
export const STREET_BLADE = {
  /** The case (m): out from the wall, up, along the wall. */
  wide: 0.7,
  high: 2.4,
  deep: 0.2,
  /** From the wall to the case. */
  off: 0.34,
  /** The faces stand proud of the case. */
  proud: 0.04,
  /** The neon frame: how thick, and its middle's distance from the face's edge. */
  rim: 0.08,
  inset: 0.055,
  /** A letter's height, and how much larger the Latin ones are drawn: a capital fills two thirds of what a kanji does. */
  letter: 0.48,
  latin: 1.3,
  /** How much further out a letter's stroke is drawn than the atlas has it (its pixels): half as thick again; the dense kanji's less, or from afar they are one white patch. */
  bold: 2.4,
  kanji: 1.8,
  /** How white a stroke's middle is, and the kanji's. */
  white: 0.5,
  calm: 0.425,
  /** The tube down the case's front edge, all that is seen of a sign from right before its house (m), and how far before the case it stands. */
  tube: 0.036,
  front: 0.06,
  /** From letter to letter at the most, and the room the letters have down the face. */
  pitch: 0.78,
  room: 2.1,
} as const;
const B = STREET_BLADE;

/**
 * The pool of its colour a light throws on the wall behind it, a soft sheet just over the plaster in the kind of the beams,
 * so it lights nothing by itself: how far past the light it reaches (m), a sign's and Neon Koi's, how far off the wall it lies,
 * how light it makes a dark wall right by a sign, of whatever colour, and how strong Neon Koi's is.
 */
export const WALL_POOL = { seed: 200, blade: 1.5, koi: 0.85, out: 0.16, light: 0.15, pink: 0.47 } as const;
/** The seed of the tube down a case's front edge, among the beams too: its light is the faces', it lends the walls none of its own. */
export const BLADE_EDGE_SEED = 202;

/** What the seed of a blade's face starts from among the ads: then ten times its letters and its cell among the banners. */
export const STREET_BLADE_SEED = 100;

export interface StreetBlade {
  /** The house, and where along the street its sign hangs (world x). */
  readonly id: string;
  readonly x: number;
  /** Its middle over the street (m). */
  readonly y: number;
  /** Its cell among `AD_BANNERS`, and how many letters that has. */
  readonly cell: number;
  readonly letters: number;
  readonly color: string;
  /** How many times the size of the common one it is. */
  readonly size?: number;
  /** From the wall to its case where that is more than `STREET_BLADE.off` (m): before a balcony. */
  readonly off?: number;
}

/** From the west, the north side and then the south: in the sketch they hang close together towards the ends of the street, now lower and now higher. */
export const STREET_BLADES: readonly StreetBlade[] = [
  { id: "w67499280", x: 282, y: 5.4, cell: 7, letters: 3, color: "#00e5ff" },
  { id: "w67499280", x: 288.4, y: 7.2, cell: 6, letters: 4, color: "#b46cff" },
  { id: "w67499283", x: 293, y: 6.5, cell: 4, letters: 4, color: "#ffb000" },
  { id: "w67499283", x: 300.2, y: 7, cell: 1, letters: 3, color: "#ff2e88" },
  { id: "w67499274", x: 305.4, y: 6.6, cell: 2, letters: 2, color: "#2bff8a" },
  { id: "w67499276", x: 313.2, y: 6.8, cell: 0, letters: 4, color: "#ffb000", size: 1.25 },
  { id: "w67499278", x: 335.05, y: 6.4, cell: 7, letters: 3, color: "#00e5ff" },
  { id: "w67498732", x: 357.8, y: 6.4, cell: 4, letters: 4, color: "#ffb000", size: 0.85 },
  { id: "w67498732", x: 361.1, y: 5.2, cell: 2, letters: 2, color: "#2bff8a", off: 0.9 },
  { id: "w66330642", x: 300.8, y: 6.3, cell: 2, letters: 2, color: "#2bff8a" },
  { id: "w66330638", x: 328.6, y: 6.6, cell: 1, letters: 3, color: "#ff2e88", size: 1.25 },
  { id: "w67498760", x: 348.7, y: 6.2, cell: 3, letters: 3, color: "#b46cff" },
  { id: "w67498760", x: 357.35, y: 6.8, cell: 7, letters: 3, color: "#00e5ff", size: 1.25 },
  { id: "w67498760", x: 359.9, y: 7.6, cell: 0, letters: 4, color: "#ffb000", size: 1.25 },
  { id: "r1156579", x: 370.4, y: 6.3, cell: 2, letters: 2, color: "#2bff8a", size: 1.25 },
  { id: "r1156579", x: 374.4, y: 7.4, cell: 5, letters: 3, color: "#ff2e88", size: 1.25 },
  { id: "r1156579", x: 378.4, y: 6, cell: 6, letters: 4, color: "#00e5ff" },
  { id: "w67498759", x: 383, y: 7, cell: 4, letters: 4, color: "#ffb000", size: 1.25 },
  { id: "w67498759", x: 387.6, y: 5.2, cell: 1, letters: 3, color: "#ff2e88", size: 1.25 },
];

/** The houses with an upright sign: the old holograms on their walls, drawn by chance, are not hung beside them. */
const LOOKS: ReadonlySet<number> = new Set(STREET_BLADES.map((b) => lookOfId(b.id)));
export const hasStreetBlade = (f: FacadeFrame): boolean => LOOKS.has(f.b.look >>> 0);

/** How far out from its wall a blade begins and ends (m). */
export const bladeReach = (b: StreetBlade): readonly [number, number] => {
  const off = b.off ?? B.off;
  return [off, off + B.wide * (b.size ?? 1)];
};

/** A blade on its wall: metres along it, and its middle's height in the world. */
export interface HungBlade {
  readonly blade: StreetBlade;
  readonly wall: Wall;
  readonly u: number;
  readonly y: number;
}

/** The blades of a building; none by a place of remembrance (G-943). */
export const streetBlades = (f: FacadeFrame, ground: SignGround): readonly HungBlade[] => {
  if (!hasStreetBlade(f)) return [];
  return STREET_BLADES.filter((b) => lookOfId(b.id) === f.b.look >>> 0).flatMap((blade): HungBlade[] => {
    for (const wall of f.walls) {
      const u = ((blade.x - wall.a.x) * wall.length) / (wall.b.x - wall.a.x);
      if (!(u > 0 && u < wall.length) || !isFront(f, wall) || hushedOnWall(f.b.remembrance, wall, u, u, 0, bladeReach(blade)[1])) continue;
      const z = wall.a.z + ((wall.b.z - wall.a.z) * u) / wall.length;
      return [{ blade, wall, u, y: (ground(blade.x + wall.nx, z + wall.nz) ?? f.b.foot) + blade.y }];
    }
    return [];
  });
};

/** A point of a blade: out from the wall, up from its middle, along the wall from its middle. */
const at = ({ wall: w, u, y }: HungBlade, out: number, up: number, along: number): Vec => {
  const [dx, dz] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length];
  return { x: w.a.x + dx * (u + along) + w.nx * out, y: y + up, z: w.a.z + dz * (u + along) + w.nz * out };
};

/** The pool of a light `wide` by `high` on the wall at (`u`, `y`). */
const wallPool = (sink: MeshSink, w: Wall, u: number, y: number, wide: number, high: number, past: number, color: Rgba, strength: number): void => {
  const [a, b] = [wide + 2 * past, high + 2 * past];
  flatOnWall(sink, w, u, y, WALL_POOL.out, a, b, [color[0], color[1], color[2], strength], [WALL_POOL.seed, MAP_SIGN_KIND.beam]);
};

const KOI_LOOK = lookOfId("w66330644");
/** The pink that hangs on the wall behind Neon Koi's letters, over the plate the game's data hang there. */
export const planKoiPool = (sink: MeshSink, frames: readonly FacadeFrame[]): void => {
  for (const f of frames) for (const p of f.b.look >>> 0 === KOI_LOOK ? (f.b.plates ?? []) : []) {
    const long = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z);
    const w = f.walls.find((q) => isFront(f, q));
    // Not the neon of the bar behind the door, which is a plate of the house too.
    if (long < 6 || p.bottom < f.b.base + 3 || !w) continue;
    const [x, z] = [(p.a.x + p.b.x) / 2, (p.a.z + p.b.z) / 2];
    const u = ((x - w.a.x) * (w.b.x - w.a.x) + (z - w.a.z) * (w.b.z - w.a.z)) / w.length;
    wallPool(sink, w, u, (p.top + p.bottom) / 2 + 0.1, long - 0.6, 0.5, WALL_POOL.koi, hexColor("#ff2e9a"), WALL_POOL.pink);
  }
};

/** Their faces into the cell's sign mesh. */
export const planStreetBladeLights = (sink: MeshSink, frames: readonly FacadeFrame[], ground: SignGround): void => {
  for (const f of frames) for (const h of streetBlades(f, ground)) {
    const w = h.wall;
    const [dx, dz] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length];
    const size = h.blade.size ?? 1;
    const color: Rgba = [...hexColor(h.blade.color).slice(0, 3), 1] as unknown as Rgba;
    wallPool(sink, w, h.u, h.y, B.deep, B.high * size, WALL_POOL.blade, color, WALL_POOL.light / (0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]));
    const uv2: Uv = [STREET_BLADE_SEED + 10 * h.blade.letters + h.blade.cell, MAP_SIGN_KIND.ad];
    const [near, far] = bladeReach(h.blade);
    const half = (B.high * size) / 2;
    const e = (up: number, along: number): Vec => at(h, far + B.front, up, (along * B.deep) / 2);
    quadUv(sink, [e(-half, -1), e(-half, 1), e(half, 1), e(half, -1)], { x: w.nx, y: 0, z: w.nz }, color, [[0, 0], [1, 0], [1, 1], [0, 1]], [BLADE_EDGE_SEED, MAP_SIGN_KIND.beam]);
    for (const side of [1, -1] as const) {
      const c = (out: number, up: number): Vec => at(h, out, up, side * (B.deep / 2 + B.proud));
      // As the shops' blades have it (`blade`): the face that looks along the wall reads its outer edge on its left.
      const uv: readonly [Uv, Uv, Uv, Uv] = side > 0 ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
      quadUv(sink, [c(near, -half), c(far, -half), c(far, half), c(near, half)], { x: dx * side, y: 0, z: dz * side }, color, uv, uv2);
    }
  }
};

const CASE = hexColor("#14121c");
const IRON = hexColor("#232230");
/** Their cases and arms into the buildings' mesh, near and far alike. */
export const planStreetBladeCases = (sink: MeshSink, frames: readonly FacadeFrame[], ground: SignGround): void => {
  for (const f of frames) for (const h of streetBlades(f, ground)) {
    // A box's own z along the wall, so its x runs out of it.
    const rotY = Math.atan2(h.wall.b.x - h.wall.a.x, h.wall.b.z - h.wall.a.z);
    const size = h.blade.size ?? 1;
    const [near, far] = bladeReach(h.blade);
    sink.box(at(h, (near + far) / 2, 0, 0), B.wide * size + 0.06, B.high * size + 0.06, B.deep, CASE, { rotY });
    for (const up of [-0.36, 0.36]) sink.box(at(h, near / 2, up * B.high * size, 0), near, 0.05, 0.05, IRON, { rotY });
  }
};

const n1 = (v: number): string => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** The atlas's banner cell: 128 x 512 px, its letters `step` apart from the middle out and 84 px high (`drawAdAtlas`). */
const PX = 84 / B.letter;
/**
 * A blade's face in the signs' shader, its own light even and clean where a hologram's is not: `q` in metres from its upper
 * left corner. The frame is a tube, never under two pixels wide; each letter is taken out of its banner by itself, so they
 * keep their shape on a face of other sides than the banner's.
 */
export const STREET_BLADE_GLSL = /* glsl */ `if (seed > ${n1(STREET_BLADE_SEED - 0.5)}) {
      float n = floor((seed - ${n1(STREET_BLADE_SEED - 0.5)}) / 10.0);
      float cell = floor(seed + 0.5) - ${n1(STREET_BLADE_SEED)} - 10.0 * n;
      vec2 q = vec2(uv.x * ${n1(B.wide)}, (1.0 - uv.y) * ${n1(B.high)});
      vec2 e = min(q, vec2(${n1(B.wide)}, ${n1(B.high)}) - q);
      float off = abs(min(e.x, e.y) - ${n1(B.inset)});
      float thick = max(${n1(B.rim / 2)}, 0.0014 * length(cameraPosition - vWorld));
      float rim = 1.0 - smoothstep(0.6, 1.1, off / thick);
      float pitch = min(${n1(B.room)} / n, ${n1(B.pitch)});
      float row = (q.y - ${n1(B.high / 2)}) / pitch + 0.5 * n;
      float k = clamp(floor(row), 0.0, n - 1.0);
      float step1 = 472.0 / max(n, 3.0);
      float large = cell > 3.5 && cell < 5.5 || cell > 6.5 ? ${n1(B.latin)} : 1.0;
      vec2 px = vec2(q.x - ${n1(B.wide / 2)}, (row - k - 0.5) * pitch) * ${PX.toFixed(3)} / large;
      float in1 = step(abs(px.x), 50.0) * step(abs(px.y), 0.5 * min(step1, 96.0));
      vec2 auv = vec2((cell + 0.5 + px.x / 128.0) / 8.0, 0.5 * (1.0 - (256.0 + (k + 0.5 - 0.5 * n) * step1 + px.y) / 512.0));
      float core = texture2D(ads, auv).r;
      float dense = step(1.5, cell) * step(cell, 3.5);
      vec2 o = vec2(mix(${n1(B.bold)}, ${n1(B.kanji)}, dense) / 1024.0, 0.0);
      vec2 d = o.xx * 0.707;
      float m = max(core, max(max(texture2D(ads, auv + o).r, texture2D(ads, auv - o).r), max(texture2D(ads, auv + o.yx).r, texture2D(ads, auv - o.yx).r)));
      m = max(m, max(max(texture2D(ads, auv + d).r, texture2D(ads, auv - d).r), max(texture2D(ads, auv + vec2(d.x, -d.y)).r, texture2D(ads, auv + vec2(-d.x, d.y)).r))) * in1;
      float soft = (texture2D(ads, auv, 3.0).r + texture2D(ads, auv, 4.0).r) * in1;
      a = (rim * 1.4 + m * 1.5 + soft * 0.38 + 0.42 * exp(-off * 12.0) + 0.05) * hum;
      col = mix(col, vec3(1.0), max(mix(${n1(B.white)}, ${n1(B.calm)}, dense) * core * in1, ${n1(B.white)} * rim * (1.0 - smoothstep(0.1, 0.55, off / thick))));
    } else `;

/** The pool of a sign's colour on its wall, in the beams' branch: full right by the light, gone at the sheet's edge, and none by day; and the tube down a case's front, never under two pixels wide. */
export const WALL_POOL_GLSL = /* glsl */ `if (seed > ${n1(BLADE_EDGE_SEED - 0.5)}) {
      float off = abs(uv.x - 0.5) * ${n1(B.deep)} / max(${n1(B.tube / 2)}, 0.0014 * length(cameraPosition - vWorld));
      a = 1.4 * (1.0 - smoothstep(0.6, 1.1, off)) * hum;
      col = mix(col, vec3(1.0), ${n1(B.white)} * (1.0 - smoothstep(0.1, 0.55, off)));
    } else if (seed > ${n1(WALL_POOL.seed - 0.5)}) {
      vec2 p = abs(uv * 2.0 - 1.0);
      p = p * p * (3.0 - 2.0 * p);
      float k = (1.0 - p.x) * (1.0 - p.y);
      a = k * k * (3.0 - 2.0 * k) * clamp(intensity * 2.0 - 1.0, 0.0, 1.0);
    } else `;
