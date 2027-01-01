import { WORN_BAYS, WORN_MARK, wallAlpha } from "../../../npr/worn-mark";
import { type MeshSink, type Rgba, hexColor } from "../../mesh-sink";
import { type FacadeFrame, type Wall, metaStorey } from "../facade-frame";
import { drainpipes } from "../wall-clutter";
import { designOf } from "./assigned";
import { frontColors } from "./family";
import { fieldPlan } from "./fields";
import { shaded } from "./front";
import { TRACKS, WHOLE_TRACKS } from "./inserts";
import { wallState } from "./state";
import { wallGrid } from "./window-grid";

/** How near two paints are one, and how near a wall's plane a vertex of it lies (m). */
const NEAR = { paint: 0.004, plane: 0.03 } as const;
/** How high over the ground floor's line the metal under the shop windows ends at the most (m): of the rest of the metal nothing is damp. */
const RISER = 1.1;

/** Whether a point over a wall's line is between its ends. */
const within = (w: Wall, x: number, z: number): boolean => {
  const u = ((x - w.a.x) * (w.b.x - w.a.x) + (z - w.a.z) * (w.b.z - w.a.z)) / w.length;
  return u > -NEAR.plane && u < w.length + NEAR.plane;
};

/**
 * Marks the vertices from `from` on of a house with a front of 2077 for the shader's wear (`npr/wall-wear.ts`): its plaster and
 * its stucco, by their paint, for nothing else tells the stucco from the iron. On a wall the mark says how long it is and where its
 * drainpipe runs down, on a stucco darker than the plaster that it is so (`WORN_MARK`); its colour's alpha how worn it is and
 * where its fields of the net are (`wallAlpha`). What has a mark already, the electronics, keeps it. A house off the table is left alone.
 */
export const wornWalls = (sink: MeshSink, from: number, f: FacadeFrame): void => {
  const d = designOf(f);
  if (!d) return;
  const { stucco, stone, metal, light } = frontColors(f, d);
  const own: readonly Rgba[] = [stucco, stone, shaded(stucco), shaded(stone)];
  const plain: readonly Rgba[] = [hexColor(f.style.plaster), hexColor(f.style.trim)];
  const paint = (i: number, c: Rgba): boolean => c.every((x, k) => Math.abs(x - sink.colors[4 * i + k]!) < NEAR.paint);
  const code = { state: wallState(f), ...fieldPlan(d), floors: Math.max(0, ...f.walls.map((w) => wallGrid(f, w)?.rows ?? 0)) };
  const open = wallAlpha(code);
  const tracked = [[TRACKS, wallAlpha({ ...code, tracks: true })], [WHOLE_TRACKS, wallAlpha({ ...code, tracks: true, under: true })]] as const;
  const plinth = hexColor(f.style.plinth);
  const pipes = drainpipes(f);
  /** The mark of the wall a vertex lies on: its length and its pipe. */
  const wallMark = (i: number): number => {
    const [x, z] = [sink.positions[3 * i]!, sink.positions[3 * i + 2]!];
    const [nx, nz] = [sink.normals[3 * i]!, sink.normals[3 * i + 2]!];
    const lies = (w: Wall): boolean => w.nx * nx + w.nz * nz > 0.999 && Math.abs((x - w.a.x) * w.nx + (z - w.a.z) * w.nz) < NEAR.plane;
    const w = f.walls.find((v) => lies(v) && within(v, x, z));
    const bays = w && Number.isFinite(w.length / w.bay) ? Math.round(w.length / w.bay) : 0;
    if (!w || bays > WORN_BAYS) return 1;
    const pipe = pipes.find((p) => p.wall === w);
    return 1 + 3 * bays + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
  };
  for (let i = from; i < sink.vertexCount; i++) {
    if (sink.uvs2[2 * i + 1]! >= WORN_MARK) continue;
    const wall = metaStorey(sink.uvs2[2 * i]!) > 0;
    const track = wall ? tracked.find(([flag]) => plain.some((c) => paint(i, [c[0], c[1], c[2], flag]))) : undefined;
    if (track) {
      sink.uvs2[2 * i + 1]! += WORN_MARK * wallMark(i);
      sink.colors[4 * i + 3] = track[1];
    } else if (own.some((c) => paint(i, c))) sink.uvs2[2 * i + 1]! += WORN_MARK * (d.overlit ? 2 : 1);
    else if (plain.some((c) => paint(i, c))) {
      sink.uvs2[2 * i + 1]! += WORN_MARK * (wall ? wallMark(i) : 1);
      if (wall) sink.colors[4 * i + 3] = open;
    }
    else if (!wall && paint(i, plinth)) sink.uvs2[2 * i + 1]! += WORN_MARK * 3;
  }
  // By the triangle: a portal's metal reaches from the ground to over the door, and a mark goes over a whole face.
  const low = (i: number): boolean => sink.uvs[2 * i + 1]! < RISER && metaStorey(sink.uvs2[2 * i]!) === 0 && sink.uvs2[2 * i + 1]! < WORN_MARK && (paint(i, metal) || paint(i, light));
  const damp = new Set<number>();
  const { indices } = sink;
  for (let t = indices.length - 3; t >= 0 && indices[t]! >= from; t -= 3) {
    if (low(indices[t]!) && low(indices[t + 1]!) && low(indices[t + 2]!)) for (let k = 0; k < 3; k++) damp.add(indices[t + k]!);
  }
  for (const i of damp) sink.uvs2[2 * i + 1]! += WORN_MARK * 4;
};
