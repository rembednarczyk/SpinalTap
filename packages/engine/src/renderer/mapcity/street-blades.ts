import { type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import type { FacadeFrame, Wall } from "./facade-frame";
import { designOf, isFront } from "./facade2077/assigned";
import { MAP_SIGN_KIND, type SignGround } from "./sign-plan";
import { hushedOnWall } from "./remembrance-clear";
import { type Uv, quadUv } from "./sink-ops";

/**
 * The upright signs of the model street (ADR-0143 F3), by turns on the two sides of Krakowskie on either hand of the clinic:
 * a dark case on two arms, a neon frame round its face and letters of the ads' atlas (`AD_BANNERS`) down it, read from both
 * ends of the street. Their light is in the cell's sign mesh, so it is among the neons' sources (`signSources`), and the case
 * in the buildings' own mesh: no draw call of their own. A table made by hand, like the fronts' (`assigned.ts`): each hangs
 * where no balcony, bay, window with somebody in it, cable or sign of the game is, and none between the clinic's mural and
 * portal and Neon Koi's sign.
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
  rim: 0.06,
  inset: 0.065,
  /** A letter's height, and how much larger the Latin ones are drawn: a capital fills two thirds of what a kanji does. */
  letter: 0.45,
  latin: 1.3,
  /** From letter to letter at the most, and the room the letters have down the face. */
  pitch: 0.78,
  room: 2.1,
} as const;
const B = STREET_BLADE;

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
}

/** From the west: north side, south side and so on. */
export const STREET_BLADES: readonly StreetBlade[] = [
  { id: "w67499280", x: 288.4, y: 6.6, cell: 6, letters: 4, color: "#b46cff" },
  { id: "w66330642", x: 300.8, y: 6.3, cell: 2, letters: 2, color: "#39ff8a" },
  { id: "w67499276", x: 313.2, y: 6.6, cell: 0, letters: 4, color: "#ffb000" },
  { id: "w66330638", x: 328.6, y: 6.6, cell: 1, letters: 3, color: "#ff2e88" },
  { id: "w67499278", x: 336.7, y: 6.2, cell: 7, letters: 3, color: "#00e5ff" },
  { id: "w67498760", x: 348.7, y: 6.2, cell: 3, letters: 3, color: "#b46cff" },
  { id: "w67498732", x: 360.2, y: 6.1, cell: 4, letters: 4, color: "#ffb000" },
  { id: "r1156579", x: 371.5, y: 6.6, cell: 5, letters: 3, color: "#ff2e88" },
];

/** A blade on its wall: metres along it, and its middle's height in the world. */
export interface HungBlade {
  readonly blade: StreetBlade;
  readonly wall: Wall;
  readonly u: number;
  readonly y: number;
}

/** The blades of a building; none by a place of remembrance (G-943). */
export const streetBlades = (f: FacadeFrame, ground: SignGround): readonly HungBlade[] => {
  const id = designOf(f)?.id;
  return STREET_BLADES.filter((b) => b.id === id).flatMap((blade): HungBlade[] => {
    for (const wall of f.walls) {
      const u = ((blade.x - wall.a.x) * wall.length) / (wall.b.x - wall.a.x);
      if (!(u > 0 && u < wall.length) || !isFront(f, wall) || hushedOnWall(f.b.remembrance, wall, u, u, 0, B.off + B.wide)) continue;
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

/** Their faces into the cell's sign mesh. */
export const planStreetBladeLights = (sink: MeshSink, frames: readonly FacadeFrame[], ground: SignGround): void => {
  for (const f of frames) for (const h of streetBlades(f, ground)) {
    const w = h.wall;
    const [dx, dz] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length];
    const color: Rgba = [...hexColor(h.blade.color).slice(0, 3), 1] as unknown as Rgba;
    const uv2: Uv = [STREET_BLADE_SEED + 10 * h.blade.letters + h.blade.cell, MAP_SIGN_KIND.ad];
    for (const side of [1, -1] as const) {
      const c = (out: number, up: number): Vec => at(h, out, up, side * (B.deep / 2 + B.proud));
      const [near, far, half] = [B.off, B.off + B.wide, B.high / 2];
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
    sink.box(at(h, B.off + B.wide / 2, 0, 0), B.wide + 0.06, B.high + 0.06, B.deep, CASE, { rotY });
    for (const up of [-0.36, 0.36]) sink.box(at(h, B.off / 2, up * B.high, 0), B.off, 0.05, 0.05, IRON, { rotY });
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
      float m = texture2D(ads, auv).r * in1;
      float soft = texture2D(ads, auv, 3.0).r * in1;
      a = (rim * 1.3 + m * 1.5 + soft * 0.45 + 0.3 * exp(-off * 14.0) + 0.05) * hum;
      col = mix(col, vec3(1.0), 0.3 * max(m, rim * (1.0 - smoothstep(0.0, 0.5, off / thick))));
    } else `;
