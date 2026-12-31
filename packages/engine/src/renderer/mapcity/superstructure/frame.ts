import { SUPER_SKIN, plateMark } from "../../../npr/super-skin";
import { SUPER_MARK } from "../../../npr/toon-panes";
import { DRESS_FLAG, type MeshSink, type Rgba, type Vec } from "../../mesh-sink";
import { type FacadeFrame, type Wall, plainMeta, trimMeta, wallMeta } from "../facade-frame";
import { WINDOW_STYLE } from "../facade-style";
import { isFront } from "../facade2077/assigned";
import { LAMP_SEED, MAP_SIGN_KIND } from "../sign-plan";
import { type Uv, face, vertex } from "../sink-ops";
import type { Ledger, Pt } from "./load";

export type { Pt };

/**
 * The frame a superstructure of 2077 is drawn in (ADR-0143, P3b): u along the street front from its left end, v up from
 * the roof, w out to the street (0 on the wall's face, the house behind it below 0). Faces go straight into the cell's
 * meshes: the house into the near or the far one, the glow of its light into the sign mesh. No draw call of its own.
 */

export type Rgb = readonly [number, number, number];

/** How much is drawn: all of it near on a computer, the masses with the heart's few panes on a phone, the outline from afar. */
export type Level = "full" | "medium" | "far";

/** Where a superstructure stands: the front's start, along it and out of it (unit, x and z), the roof's height and how far that is over the ground floor. */
export interface Site {
  readonly x: number;
  readonly z: number;
  readonly along: { readonly x: number; readonly z: number };
  readonly out: { readonly x: number; readonly z: number };
  readonly roof: number;
  readonly over: number;
  readonly length: number;
  readonly seed: number;
}

/** What it is drawn into: null where this pass leaves it out. */
export interface Sinks {
  readonly solid: MeshSink | null;
  readonly signs: MeshSink | null;
}

/** A colour, or one for each corner. */
export type Paint = Rgb | ((p: Pt) => Rgb);

export interface FaceOptions {
  /** Self-lit: how strongly, or how strongly at each corner. */
  readonly glow?: number;
  /** The facade shader's paint and its metres along and up; the plain surface without one. */
  readonly meta?: Uv;
  readonly uv?: readonly Uv[];
  /** The colour's alpha in place of the flag of a painted or a self-lit face (`paneMeta`). */
  readonly alpha?: number;
  /** A plated face: the row over its top one (none: it goes on), and whether cabinets hang on it. */
  readonly top?: number;
  readonly gear?: boolean;
  /** The normal at each corner, of a round body; without them the face's own. */
  readonly round?: readonly Pt[];
}

/** uv2 of a superstructure's wall: no storey, so no windows, and a mark in place of a bay, which the shader reads as plates (`superSkin`). */
const platedMeta = (seed: number, top?: number, gear?: boolean): Uv => [plateMark(top, gear), plainMeta(seed)[1]];

/** The parts made of plates. */
const PLATED: ReadonlySet<string> = new Set(["wall", "great tank", "pier", "arch", "side arch", "blind arch", "saw roof", "flank", "shaft"]);
/** The other bodies, in the walls' own skin: walls to the painted look as well, where the frames, the steel and the bands are trims. */
const BODIES: ReadonlySet<string> = new Set(["roof", "capsule", "council lantern", "tank", "water main"]);

/** The least height of a face laid in plates of its own, and how wide it must be (m): a rail or a slab has none. */
const PLATED_FROM = 0.9;
const [PLATE_WIDE, PLATE_HIGH] = SUPER_SKIN.plate;
/** How many plates a face so long takes: whole ones, so both its ends are seams. */
const platesOf = (length: number, plate: number): number => Math.max(1, Math.round(length / plate));

/**
 * The plates of an upright face from its lower left corner round, on a roof `over` the street: whole ones along it and up it,
 * so a corner of the body is a seam on both its sides, their rows meet there, and its top is one too. Each side has plates of its own.
 */
const platesFrom = (over: number, side: number, length: number, v0: number, v1: number): Required<Pick<FaceOptions, "uv" | "top">> => {
  const [n, high] = [platesOf(length, PLATE_WIDE), platesOf(v1 - v0, PLATE_HIGH)];
  const [x, y] = [side * 40 * PLATE_WIDE, Math.round((over + v0) / PLATE_HIGH)];
  return { uv: [[x, y * PLATE_HIGH], [x + n * PLATE_WIDE, y * PLATE_HIGH], [x + n * PLATE_WIDE, (y + high) * PLATE_HIGH], [x, (y + high) * PLATE_HIGH]], top: y + high };
};

/** The longest front of a building on Krakowskie, or null. */
export const superFront = (f: FacadeFrame): Wall | null => f.walls.filter((w) => isFront(f, w)).reduce<Wall | null>((best, w) => (best && best.length >= w.length ? best : w), null);

/** Where the superstructure of a building stands, or null: it has no front. */
export const superSite = (f: FacadeFrame): Site | null => {
  const w = superFront(f);
  if (!w) return null;
  return {
    x: w.a.x, z: w.a.z, along: { x: (w.b.x - w.a.x) / w.length, z: (w.b.z - w.a.z) / w.length }, out: { x: w.nx, z: w.nz },
    roof: f.top, over: f.top - f.b.base, length: w.length, seed: f.style.seed,
  };
};

export class SuperFrame {
  /** The part being drawn, and whether it may stand over the rise. */
  private piece = "";
  private over = false;
  private bearing: { readonly kind: string; readonly triangles: [Pt, Pt, Pt][] } | null = null;
  /** How high the dark slope laid under the superstructure stands over the roof: the light on the roof lies on it. */
  bed = 0;

  constructor(
    private readonly sinks: Sinks,
    readonly site: Site,
    readonly level: Level,
    readonly ledger: Ledger | null = null,
  ) {}

  get full(): boolean {
    return this.level === "full";
  }

  get far(): boolean {
    return this.level === "far";
  }

  /** The front's length (m). */
  get length(): number {
    return this.site.length;
  }

  /** What is drawn from here on; `over`: it may stand over the rise, as a mast. */
  part(name: string, over = false): this {
    this.piece = name;
    this.over = over;
    return this;
  }

  /** uv2 of an ornament on a body, whatever the part it is drawn in. */
  get trim(): Uv {
    return trimMeta(this.site.seed);
  }

  /** A piece that carries: what `draw` draws is its own group in the ledger. */
  bears(kind: string, draw: () => void): void {
    this.part(kind);
    if (this.ledger) this.ledger.bearings.push((this.bearing = { kind, triangles: [] }));
    draw();
    this.bearing = null;
  }

  /** A storey or a deck stands here: for the checks alone. */
  layer(u0: number, u1: number, w0: number, w1: number, v0: number, v1: number): void {
    this.ledger?.layers.push({ u0, u1, w0, w1, v0, v1 });
  }

  world([u, v, w]: Pt): Vec {
    const { x, z, along, out, roof } = this.site;
    return { x: x + along.x * u + out.x * w, y: roof + v, z: z + along.z * u + out.z * w };
  }

  /** A flat polygon, its corners counter-clockwise as seen from its front: a fan from the first. */
  fan(pts: readonly Pt[], paint: Paint, { glow, meta, uv, alpha, top, gear, round }: FaceOptions = {}): void {
    const n = normalOf(pts);
    if (!n) return;
    const colors = pts.map((p) => (typeof paint === "function" ? paint(p) : paint));
    if (this.ledger) this.note(pts, colors, glow);
    const sink = this.sinks.solid;
    if (!sink) return;
    const { along, out, over, seed } = this.site;
    const normal = { x: along.x * n[0] + out.x * n[2], y: n[1], z: along.z * n[0] + out.z * n[2] };
    const turned = (m: Pt): Vec => ({ x: along.x * m[0] + out.x * m[2], y: m[1], z: along.z * m[0] + out.z * m[2] });
    const flag = alpha ?? (glow === undefined ? SUPER_MARK : DRESS_FLAG.lit);
    const plain = PLATED.has(this.piece) ? platedMeta(seed, top, gear) : BODIES.has(this.piece) ? plainMeta(seed) : trimMeta(seed);
    const k = glow ?? 1;
    const side = Math.abs(n[0]) > 0.7 ? 2 : 0;
    const [first] = pts.map((p, i) => vertex(sink, this.world(p), round ? turned(round[i]!) : normal, [...scale(colors[i]!, k), flag] as Rgba, uv?.[i] ?? [p[side], over + p[1]], meta ?? plain));
    for (let i = 1; i + 1 < pts.length; i++) face(sink, first!, first! + i, first! + i + 1, normal);
  }

  quad(a: Pt, b: Pt, c: Pt, d: Pt, paint: Paint, options?: FaceOptions): void {
    this.fan([a, b, c, d], paint, options);
  }

  /** A thin plate seen from both sides. */
  plate(pts: readonly Pt[], paint: Paint, options?: FaceOptions): void {
    this.fan(pts, paint, options);
    this.fan([...pts].reverse(), paint, options);
  }

  /** A box; `faces`: f its front, b its back, l and r its ends, t and d its top and its underside. Faces nobody sees are left out by the caller. */
  box(u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, paint: Paint, faces = "fblrt", options?: FaceOptions): void {
    const plates = !options?.meta && PLATED.has(this.piece) && v1 - v0 >= PLATED_FROM;
    const laid = (side: number, length: number): FaceOptions | undefined => (plates ? { ...options, ...platesFrom(this.site.over, side, length, v0, v1), gear: options?.gear ?? side > 0 } : options);
    if (faces.includes("f")) this.quad([u0, v0, w1], [u1, v0, w1], [u1, v1, w1], [u0, v1, w1], paint, laid(0, u1 - u0));
    if (faces.includes("b")) this.quad([u1, v0, w0], [u0, v0, w0], [u0, v1, w0], [u1, v1, w0], paint, laid(1, u1 - u0));
    if (faces.includes("l")) this.quad([u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0], paint, laid(2, w1 - w0));
    if (faces.includes("r")) this.quad([u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1], paint, laid(3, w1 - w0));
    if (faces.includes("t")) this.quad([u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0], paint, options);
    if (faces.includes("d")) this.quad([u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1], paint, options);
  }

  /** A bar from p to q, `a` wide and `b` high across, its ends open: eight triangles. */
  beam(p: Pt, q: Pt, a: number, b: number, paint: Paint, options?: FaceOptions): void {
    const e = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const s: Pt = Math.abs(e[1]) > 0.98 ? [1, 0, 0] : unit([e[2], 0, -e[0]]);
    const t: Pt = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]];
    const at = (o: Pt, [i, j]: readonly [number, number]): Pt => [o[0] + (s[0] * i * a + t[0] * j * b) / 2, o[1] + (s[1] * i * a + t[1] * j * b) / 2, o[2] + (s[2] * i * a + t[2] * j * b) / 2];
    ROUND.forEach((c, i) => {
      const d = ROUND[(i + 1) % 4]!;
      this.quad(at(p, c), at(p, d), at(q, d), at(q, c), paint, options);
    });
  }

  /** An upright tube of `n` sides round (u, w), a cone where a radius is 0. `cap`: closed on top. */
  tube(u: number, w: number, v0: number, v1: number, r0: number, r1: number, n: number, paint: Paint, { cap = false, turn = 0 } = {}): void {
    const at = (r: number, v: number, i: number): Pt => {
      const a = turn + (i / n) * Math.PI * 2;
      return [u + Math.cos(a) * r, v, w - Math.sin(a) * r];
    };
    // A plated tube is round: its corners' normals are the cylinder's, its plates go round it whole, from its back.
    const plated = PLATED.has(this.piece);
    const across = (i: number): Pt => {
      const a = turn + (i / n) * Math.PI * 2;
      const [run, high] = [r0 - r1, v1 - v0];
      const l = Math.hypot(run, high);
      return [(Math.cos(a) * high) / l, run / l, (-Math.sin(a) * high) / l];
    };
    const laid = plated ? platesFrom(this.site.over, 0, 2 * Math.PI * r0, v0, v1) : null;
    const back = Math.round((0.25 - turn / (2 * Math.PI)) * n);
    const round = (i: number): readonly Pt[] => (r1 < 0.01 ? [across(i), across(i + 1), across(i + 0.5)] : [across(i), across(i + 1), across(i + 1), across(i)]);
    const options = (i: number): FaceOptions | undefined => {
      // A tank's hoop is as round as the tank, or it was a nut on it.
      if (!laid) return this.piece === "hoop" ? { round: round(i) } : undefined;
      const [wide, low, high] = [laid.uv[1]![0], laid.uv[0]![1], laid.uv[2]![1]];
      const k = (((i - back) % n) + n) % n;
      const [x0, x1] = [(k / n) * wide, ((k + 1) / n) * wide];
      return { top: laid.top, uv: [[x0, low], [x1, low], [x1, high], [x0, high]], round: round(i) };
    };
    for (let i = 0; i < n; i++) {
      if (r1 < 0.01) this.fan([at(r0, v0, i), at(r0, v0, i + 1), [u, v1, w]], paint, options(i));
      else this.quad(at(r0, v0, i), at(r0, v0, i + 1), at(r1, v1, i + 1), at(r1, v1, i), paint, options(i));
    }
    if (cap) this.fan(Array.from({ length: n }, (_, i) => at(r1, v1, i)), paint);
  }

  /**
   * A wall from (u, w) `a` to `b` with rows of dark windows painted by the facade shader. Each row is a ground floor of
   * its own to it (a storey and a quarter, `facadeGlass`), the one floor it never lights: the light is the heart's alone.
   */
  wall(a: readonly [number, number], b: readonly [number, number], v0: number, v1: number, paint: Paint, bay: number, rows = 1): void {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const h = (v1 - v0) / rows;
    const meta = wallMeta(Math.ceil((h / 1.25) * 10) / 10, length / Math.max(1, Math.round(length / bay)), WINDOW_STYLE.block, this.site.seed);
    for (let i = 0; i < rows; i++) {
      const [y0, y1] = [v0 + h * i, v0 + h * (i + 1)];
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], paint, { meta, uv: [[0, 0], [length, 0], [length, h], [0, h]] });
    }
  }

  /** The light's bloom on what is by it: in the additive sign mesh, brightest at the corners of strength 1, out with the signs by day; a `lamp`'s stays warm in every district. Drawn near on a computer alone. */
  bloom(pts: readonly Pt[], color: Rgb, strengths: readonly number[], lamp = false): void {
    if (this.full) this.sign(pts, pts.map((_, i) => scale(color, strengths[i]!)), pts.map(() => [0.5, 0.5]), [lamp ? LAMP_SEED : 0, MAP_SIGN_KIND.tube]);
  }

  /** An ad's face from the ads atlas (`canyon-signs.ts`), its corners from the lower left round. */
  ad(pts: readonly [Pt, Pt, Pt, Pt], color: Rgb, cell: number): void {
    this.sign(pts, pts.map(() => color), [[0, 0], [1, 0], [1, 1], [0, 1]], [cell, MAP_SIGN_KIND.ad]);
  }

  private sign(pts: readonly Pt[], colors: readonly Rgb[], uv: readonly Uv[], uv2: Uv): void {
    const n = normalOf(pts);
    if (!n) return;
    if (this.ledger) this.tally(pts);
    const sink = this.sinks.signs;
    if (!sink) return;
    const { along, out } = this.site;
    const normal = { x: along.x * n[0] + out.x * n[2], y: n[1], z: along.z * n[0] + out.z * n[2] };
    const [first] = pts.map((p, i) => vertex(sink, this.world(p), normal, [...colors[i]!, 1] as Rgba, uv[i]!, uv2));
    for (let i = 1; i + 1 < pts.length; i++) face(sink, first!, first! + i, first! + i + 1, normal);
  }

  private tally(pts: readonly Pt[]): void {
    const l = this.ledger!;
    l.count.set(this.piece, (l.count.get(this.piece) ?? 0) + pts.length - 2);
    for (const p of pts) l.corners.push({ p, over: this.over, part: this.piece });
  }

  private note(pts: readonly Pt[], colors: readonly Rgb[], glow: number | undefined): void {
    this.tally(pts);
    for (let i = 1; i + 1 < pts.length; i++) {
      const tri = [pts[0]!, pts[i]!, pts[i + 1]!] as [Pt, Pt, Pt];
      this.ledger!.faces.push({ part: this.piece, tri });
      this.bearing?.triangles.push(tri);
      if (glow !== undefined) this.ledger!.lit.push({ part: this.piece, tri, colors: [colors[0]!, colors[i]!, colors[i + 1]!].map((c) => scale(c, glow)) });
    }
  }
}

const ROUND = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

const unit = (v: Pt): Pt => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** The normal of a polygon wound counter-clockwise (Newell's sum, so a corner told twice does no harm), or null: it has no area. */
export const normalOf = (pts: readonly Pt[]): Pt | null => {
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const [p, q] = [pts[i]!, pts[(i + 1) % pts.length]!];
    x += (p[1] - q[1]) * (p[2] + q[2]);
    y += (p[2] - q[2]) * (p[0] + q[0]);
    z += (p[0] - q[0]) * (p[1] + q[1]);
  }
  return Math.hypot(x, y, z) < 1e-7 ? null : unit([x, y, z]);
};

/** A colour at `k` of its light, white at most. */
export const scale = (c: Rgb, k: number): Rgb => [Math.min(c[0] * k, 1), Math.min(c[1] * k, 1), Math.min(c[2] * k, 1)];
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const WHITE: Rgb = [1, 1, 1];
/** `n` + 1 even steps from a to b. */
export const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
