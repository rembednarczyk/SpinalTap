import { wallStateAt } from "@seki/sim/lublin";
import { type TownWall, townAlpha } from "../../npr/town-mark";
import { WORN_BAYS, WORN_MARK } from "../../npr/worn-mark";
import { type MeshSink, type Rgba, hexColor } from "../mesh-sink";
import { type FacadeFrame, PLINTH_BAND, type Wall } from "./facade-frame";
import { WINDOW_STYLE } from "./facade-style";
import { centroid } from "./polygon";

/**
 * The wear of the houses without a front of 2077 (ADR-0143 P3a-3): a state for each from its district and its `look`, marked on
 * the vertices of its walls for the shader (`npr/wall-town.ts`).
 */

/** How much a house is more or less worn than its district, at the most. */
const TURN = 0.25;
/** A house this near a place of remembrance is kept (m). */
const NEAR_REMEMBRANCE = 3;
/** The tallest plastered house that is an old one, with brick under it (storeys). */
const TENEMENT_LEVELS = 6;
/** From this state on the top of the plinth chips and is damp too. */
const WORN_PLINTH = 1;

/** What a house's walls are made of, or null where nothing wears: bare brick and stone, sheet metal, the glass and the new towers. */
const wallOf = (f: FacadeFrame): TownWall | null => {
  const s = f.style;
  if (s.wallDetail === "concrete") return s.window === WINDOW_STYLE.block || f.b.use === "garage" ? "concrete" : null;
  return s.wallDetail === "plaster" && f.b.levels <= TENEMENT_LEVELS ? "plaster" : null;
};

/** How worn a house is, 0 (kept) .. 2: its district's state at its middle (`wallStateAt`), a quarter more or less by its look. */
export const townState = (f: FacadeFrame): number => {
  const { b } = f;
  if (b.use === "church" || b.lifted || b.canopy || f.style.tower || f.style.freeTower || b.mapped?.kept) return 0;
  const reach = NEAR_REMEMBRANCE;
  if (b.remembrance?.some((r) => b.ring.some((p, i) => {
    const q = b.ring[(i + 1) % b.ring.length]!;
    return Math.max(p.x, q.x) > r.x0 - reach && Math.min(p.x, q.x) < r.x1 + reach && Math.max(p.z, q.z) > r.z0 - reach && Math.min(p.z, q.z) < r.z1 + reach;
  }))) return 0;
  const c = centroid(b.ring);
  const state = wallStateAt(c.x, c.z);
  return state > 0 ? Math.max(0, Math.min(2, state + TURN * (2 * (((b.look >>> 9) & 255) / 255) - 1))) : 0;
};

/** How near a wall's plane a face of its paint lies on it (m). */
const NEAR_PLANE = 0.03;

/** The faces of a sink between two vertices, each as its first vertex and the one past its last: a quad or a polygon has its vertices in a row, and its triangles share them. */
const facesOf = (sink: MeshSink, from: number, to: number): [number, number][] => {
  const faces: [number, number][] = [];
  const { indices } = sink;
  // From the end back, for a cell's sink has the houses before this one too.
  for (let t = indices.length - 3; t >= 0 && indices[t]! >= from; t -= 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const [first, past] = [Math.min(a, b, c), Math.max(a, b, c) + 1];
    if (past > to) continue;
    const last = faces[faces.length - 1];
    if (last && past > last[0]) last[0] = Math.min(last[0], first);
    else faces.push([first, past]);
  }
  return faces;
};

/**
 * Marks the walls of a house in the sink from the vertex `from` to `to`; `pipes` = its drainpipes, where they are drawn. A face has
 * one mark and one alpha on all its vertices: between two marks the shader would read every style there is across the wall.
 */
export const townWalls = (sink: MeshSink, from: number, to: number, f: FacadeFrame, pipes: readonly { readonly wall: Wall; readonly u: number }[] = []): void => {
  const wall = wallOf(f);
  if (!wall) return;
  const state = townState(f);
  if (state <= 0) return;
  const alpha = townAlpha(state, wall, Math.floor((f.eave - f.b.base - f.ground) / f.storey + 0.05));
  const [plaster, plinth] = [hexColor(f.style.plaster), hexColor(f.style.plinth)];
  const foot = f.b.base + PLINTH_BAND.above + 0.01;
  const painted = (i: number, c: Rgba): boolean => [0, 1, 2].every((k) => Math.abs(c[k as 0 | 1 | 2] - sink.colors[4 * i + k]!) <= 0.004);
  /** The mark of the wall a face lies on, told by the face's middle: a corner of it lies on the next wall as well, where the two are nearly in line. */
  const markOf = (first: number, past: number): number => {
    let [x, z] = [0, 0];
    for (let i = first; i < past; i++) {
      x += sink.positions[3 * i]! / (past - first);
      z += sink.positions[3 * i + 2]! / (past - first);
    }
    const w = f.walls.find((v) => {
      const u = ((x - v.a.x) * (v.b.x - v.a.x) + (z - v.a.z) * (v.b.z - v.a.z)) / v.length;
      return v.nx * sink.normals[3 * first]! + v.nz * sink.normals[3 * first + 2]! > 0.999 && Math.abs((x - v.a.x) * v.nx + (z - v.a.z) * v.nz) < NEAR_PLANE && u > 0 && u < v.length;
    });
    if (!w) return 0;
    const bays = w.bay > 0 ? Math.round(w.length / w.bay) : 0;
    if (bays > WORN_BAYS) return 1;
    const pipe = pipes.find((p) => p.wall === w);
    return 1 + 3 * bays + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
  };
  const under = (first: number, past: number, y: number): boolean => {
    for (let i = first; i < past; i++) if (sink.positions[3 * i + 1]! >= y) return false;
    return true;
  };
  for (const [first, past] of facesOf(sink, from, to)) {
    if (Math.abs(sink.normals[3 * first + 1]!) > 0.5) continue;
    const mark = painted(first, plaster) ? markOf(first, past) : state >= WORN_PLINTH && painted(first, plinth) && under(first, past, foot) ? 1 : 0;
    if (mark === 0) continue;
    for (let i = first; i < past; i++) {
      sink.uvs2[2 * i + 1]! += WORN_MARK * mark;
      sink.colors[4 * i + 3] = alpha;
    }
  }
};
