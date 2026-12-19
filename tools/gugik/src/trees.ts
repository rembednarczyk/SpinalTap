/**
 * GUGiK's 3D trees (Drzewa3D LoD1 2023, powiat 0663, CC BY 4.0; decision of 18.12, backlog „Drzewa 3D
 * GUGiK”): the CityGML `SolitaryVegetationObject`s of a sheet read as text, nothing in them run. A
 * tree is two objects of ids `<id>` and `<id>-1`: its crown (a solid of 128 faces from about a third of
 * the height to the top) and its trunk (a prism of 12 from the ground), either way round (in sheet
 * M-34-34-A-c-2-1-1, 1468 trees one way, 1409 the other). Both carry the tree's height over the
 * ground (`veg:height`) and the NMT under it (`h_nmt`). The extract keeps per tree the trunk's place,
 * the height and the crown's reach from the trunk's axis, in world metres (`puwgToWorld`).
 *
 * The crowns of the set are a model of the height (their reach is 0.28 of it for every tree, the
 * measured point cloud gives the height and the place): `crown` is kept for the record, the import
 * reads the height (`tree-heights.ts`).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DISTRICTS } from "../../osm-import/src/config.ts";
import type { Pt } from "../../osm-import/src/geometry.ts";
import { DATA_DIR } from "./extracts.ts";
import { puwgToWorld } from "./frame.ts";

/** The district extracts: `data/gugik/drzewa/<district>.json`. */
export const TREES_DIR = join(DATA_DIR, "drzewa");

/** One object of the sheet: its id, the NMT under it, the height of its tree, its box in PUWG. */
export interface VegetationObject {
  readonly id: string;
  readonly ground: number;
  readonly height: number;
  /** The centre of the object's box, easting and northing. */
  readonly e: number;
  readonly n: number;
  /** The farthest vertex from that centre, across (m). */
  readonly reach: number;
}

/** A tree of the set in world metres: the trunk's place, the height over the ground and the crown's reach (m). */
export interface GugikTree {
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly crown: number;
}

/** The extract's row: x, z, height, crown reach, decimetres. */
export type TreeRow = [x: number, z: number, height: number, crown: number];

const OPEN = "<veg:SolitaryVegetationObject";
const CLOSE = "</veg:SolitaryVegetationObject>";

/** The objects of a stretch of a sheet's text and what is left of it (the start of an object still open, or of its tag). */
export const vegetationElements = (text: string): { elements: string[]; rest: string } => {
  const elements: string[] = [];
  let at = 0;
  for (;;) {
    const start = text.indexOf(OPEN, at);
    // An opening tag cut by the stretch's end comes whole with the next.
    if (start < 0) return { elements, rest: text.slice(Math.max(at, text.length - OPEN.length + 1)) };
    const end = text.indexOf(CLOSE, start);
    if (end < 0) return { elements, rest: text.slice(start) };
    elements.push(text.slice(start, end + CLOSE.length));
    at = end + CLOSE.length;
  }
};

const num = (re: RegExp, el: string): number => Number(re.exec(el)?.[1] ?? Number.NaN);

/** One object of the sheet, or undefined without its id, height, ground or geometry. */
export const parseVegetation = (el: string): VegetationObject | undefined => {
  const id = /gml:id="([^"]+)"/.exec(el)?.[1];
  const height = num(/<veg:height[^>]*>\s*([\d.]+)\s*</, el);
  const ground = num(/name="h_nmt">\s*<gen:value>\s*([\d.]+)\s*</, el);
  let [e0, e1, n0, n1] = [Infinity, -Infinity, Infinity, -Infinity];
  const pts: [number, number][] = [];
  for (const m of el.matchAll(/<gml:posList[^>]*>([^<]+)</g)) {
    const v = m[1]!.trim().split(/\s+/).map(Number);
    for (let i = 0; i + 2 < v.length; i += 3) {
      const [e, n] = [v[i]!, v[i + 1]!];
      pts.push([e, n]);
      [e0, e1, n0, n1] = [Math.min(e0, e), Math.max(e1, e), Math.min(n0, n), Math.max(n1, n)];
    }
  }
  if (!id || !(height > 0) || Number.isNaN(ground) || pts.length === 0) return undefined;
  const [e, n] = [(e0 + e1) / 2, (n0 + n1) / 2];
  return { id, ground, height, e, n, reach: Math.max(...pts.map(([pe, pn]) => Math.hypot(pe - e, pn - n))) };
};

/** The trunk's id of a crown's. */
const TRUNK = "-1";

/**
 * The trees of a sheet's objects: each pair of ids `<id>` and `<id>-1` one tree, the wider of the two
 * its crown and the other its trunk, at the trunk's place with the crown's height and reach. An
 * object of no pair is a tree of its own, at its place.
 */
export const pairTrees = (objects: readonly VegetationObject[]): GugikTree[] => {
  const byId = new Map(objects.map((o) => [o.id, o]));
  const out: GugikTree[] = [];
  for (const o of objects) {
    if (o.id.endsWith(TRUNK) && byId.has(o.id.slice(0, -TRUNK.length))) continue;
    const other = byId.get(o.id + TRUNK) ?? o;
    const [crown, trunk] = other.reach > o.reach ? [other, o] : [o, other];
    const p = puwgToWorld(trunk.e, trunk.n);
    out.push({ x: p.x, z: p.z, height: crown.height, crown: crown.reach });
  }
  return out;
};

const d1 = (v: number): number => Math.round(v * 10) / 10 + 0;

/** A tree as the extract's row, decimetres. */
export const treeRow = (t: GugikTree): TreeRow => [d1(t.x), d1(t.z), d1(t.height), d1(t.crown)];

/** The trees of the districts' extracts in `dir` (none without them). */
export const loadGugikTrees = (dir = TREES_DIR): GugikTree[] =>
  DISTRICTS.flatMap((d) => {
    const file = join(dir, `${d.slug}.json`);
    if (!existsSync(file)) return [];
    return (JSON.parse(readFileSync(file, "utf8")) as { trees: TreeRow[] }).trees.map(([x, z, height, crown]) => ({ x, z, height, crown }));
  });

/** How far from a tree of the game its GUGiK tree may stand (m): the decision of 18.12. */
export const MATCH_REACH = 3;

/** The trees of the set by a grid of `MATCH_REACH`, for the nearest within reach. */
export class GugikTrees {
  private readonly bins = new Map<string, GugikTree[]>();
  constructor(trees: readonly GugikTree[]) {
    for (const t of trees) {
      const k = `${Math.floor(t.x / MATCH_REACH)},${Math.floor(t.z / MATCH_REACH)}`;
      const list = this.bins.get(k);
      if (list) list.push(t);
      else this.bins.set(k, [t]);
    }
  }
  /** The tree of the set nearest p within `MATCH_REACH`; null without one. */
  nearest(p: Pt): GugikTree | null {
    const [gx, gz] = [Math.floor(p.x / MATCH_REACH), Math.floor(p.z / MATCH_REACH)];
    let best: GugikTree | null = null;
    let bd = Infinity;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const t of this.bins.get(`${gx + i},${gz + j}`) ?? []) {
          const d = Math.hypot(t.x - p.x, t.z - p.z);
          if (d <= MATCH_REACH && d < bd) [best, bd] = [t, d];
        }
    return best;
  }
}
