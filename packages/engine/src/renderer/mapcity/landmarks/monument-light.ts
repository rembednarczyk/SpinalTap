import type { MeshSink } from "../../mesh-sink";
import { MONUMENT_MARK } from "../../../npr/dusk-look";
import type { LandmarkFrame } from "./landmark-frame";

/**
 * Draws a landmark's part and, in the dusk look (ADR-0143 P1b), marks its vertices for the shader: the city lights its
 * monuments at night, so their stone keeps the light the rest of the city loses. The mark is `MONUMENT_MARK` over the
 * style in uv2.y, which `facadeDecode` takes off again; without the look nothing is marked.
 */
export const monumentLit = (sink: MeshSink, f: Pick<LandmarkFrame, "lit">, draw: () => void): void => {
  const from = sink.vertexCount;
  draw();
  if (!f.lit) return;
  for (let i = 2 * from + 1; i < 2 * sink.vertexCount; i += 2) sink.uvs2[i]! += MONUMENT_MARK;
};
