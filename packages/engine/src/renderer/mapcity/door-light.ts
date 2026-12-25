import type { MeshSink } from "../mesh-sink";
import { DOOR_MARK } from "../../npr/dusk-look";

/**
 * Draws a door and, in the dusk look (ADR-0143 P1b), marks its paint for the shader, which leaves it the light the wall
 * round it loses: the ways in stay as plain to see as today. Its glass and its lit fanlight have alphas of their own and
 * stay as they are; without the look nothing is marked.
 */
export const doorLit = (sink: MeshSink, lit: boolean, draw: () => void): void => {
  const from = sink.vertexCount;
  draw();
  if (!lit) return;
  for (let i = 4 * from + 3; i < 4 * sink.vertexCount; i += 4) if (sink.colors[i] === 1) sink.colors[i] = DOOR_MARK;
};
