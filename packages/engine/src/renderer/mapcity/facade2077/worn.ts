import { WORN_MARK } from "../../../npr/worn-mark";
import { type MeshSink, type Rgba, hexColor } from "../../mesh-sink";
import { type FacadeFrame, metaStorey } from "../facade-frame";
import { drainpipes } from "../wall-clutter";
import { designOf } from "./assigned";
import { frontColors } from "./family";
import { shaded } from "./front";

/** How near two paints are one, and how near a wall's plane a vertex of it lies (m). */
const NEAR = { paint: 0.004, plane: 0.03 } as const;

/**
 * Marks the vertices from `from` on of a house with a front of 2077 for the shader's wear (`npr/wall-wear.ts`): its plaster and
 * its stucco, by their paint, for nothing else tells the stucco from the iron. On a wall the mark says where its drainpipe
 * runs down, on a stucco darker than the plaster that it is so (`WORN_MARK`). A house off the table is left alone.
 */
export const wornWalls = (sink: MeshSink, from: number, f: FacadeFrame): void => {
  const d = designOf(f);
  if (!d) return;
  const { stucco, stone } = frontColors(f, d);
  const own: readonly Rgba[] = [stucco, stone, shaded(stucco), shaded(stone)];
  const plain: readonly Rgba[] = [hexColor(f.style.plaster), hexColor(f.style.trim)];
  const paint = (i: number, c: Rgba): boolean => c.every((x, k) => Math.abs(x - sink.colors[4 * i + k]!) < NEAR.paint);
  const pipes = drainpipes(f);
  /** The part of the mark for the wall a vertex lies on: 1 without a pipe. */
  const pipeOn = (i: number): number => {
    const [x, z] = [sink.positions[3 * i]!, sink.positions[3 * i + 2]!];
    const [nx, nz] = [sink.normals[3 * i]!, sink.normals[3 * i + 2]!];
    const on = pipes.find(({ wall: w }) => w.nx * nx + w.nz * nz > 0.999 && Math.abs((x - w.a.x) * w.nx + (z - w.a.z) * w.nz) < NEAR.plane);
    if (!on) return 1;
    return on.u < on.wall.length / 2 ? 2 : 2 + Math.round(on.wall.length / on.wall.bay);
  };
  for (let i = from; i < sink.vertexCount; i++) {
    const wall = metaStorey(sink.uvs2[2 * i]!) > 0;
    if (own.some((c) => paint(i, c))) sink.uvs2[2 * i + 1]! += WORN_MARK * (d.overlit ? 2 : 1);
    else if (plain.some((c) => paint(i, c))) sink.uvs2[2 * i + 1]! += WORN_MARK * (wall ? pipeOn(i) : 1);
  }
};
