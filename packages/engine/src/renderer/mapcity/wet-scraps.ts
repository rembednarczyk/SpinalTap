import type { MeshSink } from "../mesh-sink";
import { SURFACE_CODE, SURFACE_COLOR } from "./ground-plan";
import type { GroundEntry } from "./map-entries";
import { signedArea } from "./polygon";

/** A lawn smaller than this (m2) is a scrap of green in the paving, by a wall or a tree. */
const SCRAP = 40;

/**
 * A scrap of lawn on the wet street (ADR-0143 P1c): at night it has the paving's own violet and mirrors nothing, so it lay by the
 * jeweller's like a mat with a ragged edge and cut its panes' reflection off. There the vertices `ground` has from `from` on
 * become the square's; the larger lawns stay as they are.
 */
export const paveScrap = (ground: MeshSink, from: number, g: GroundEntry | undefined): void => {
  if (g?.surface !== "grass" || Math.abs(signedArea(g.ring)) >= SCRAP) return;
  for (let v = from; v < ground.vertexCount; v++) {
    if (Math.round(ground.uvs2[2 * v] ?? 0) !== SURFACE_CODE.grass) continue;
    ground.uvs2[2 * v] = SURFACE_CODE.square;
    SURFACE_COLOR.square.forEach((c, i) => (ground.colors[4 * v + i] = c));
  }
};
