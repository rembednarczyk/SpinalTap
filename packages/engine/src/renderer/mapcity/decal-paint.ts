import { GRAFFITI_DESIGNS, type GraffitiLayout, graffitiHeight } from "@seki/core";
import { MeshSink, type Vec } from "../mesh-sink";
import { PLINTH_BAND } from "./facade-frame";
import { GRAFFITI_RECTS } from "./graffiti-atlas.generated";

/**
 * Graffiti of Lublin 2077 (ADR-0143 P3i): one quad a piece, painted from the atlas of `tools/graffiti` by the street
 * furniture's material (`npr/wall-graffiti.ts`), in the block's mesh with the rest: no draw call of its own. In a decal's own
 * frame: x along the wall (the piece's middle at 0, +x to the reader's left), y up from the piece's foot, z out of the wall.
 */

/** How far the paint lies off the wall's face (m). */
export const PAINT_OUT = 0.018;

const OUT: Vec = { x: 0, y: 0, z: 1 };

/**
 * A piece in its own frame. Its uv is where in the atlas it is, in whole texels, for the block keeps whole numbers in half the
 * room (G-2249) and every other piece of furniture has 0. Its colour tells its paint: red how old (0 to 1), green its hue's turn, blue its light.
 */
export const graffitiModel = (g: GraffitiLayout): MeshSink => {
  const sink = new MeshSink();
  const [left, top, w, h] = GRAFFITI_RECTS[g.design % GRAFFITI_DESIGNS]!;
  const z = PAINT_OUT + (g.band ? PLINTH_BAND.out : 0);
  const [half, y0, y1] = [g.width / 2, g.lift, g.lift + graffitiHeight(g.design, g.width)];
  const corners = [{ x: -half, y: y0, z }, { x: half, y: y0, z }, { x: half, y: y1, z }, { x: -half, y: y1, z }] as const;
  sink.quad(corners, OUT, [Math.min(2, g.age ?? 0) / 2, (g.hue ?? 0) / 8, g.glow ? 1 : 0, 1]);
  const uv = [left + w, top + h, left, top + h, left, top, left + w, top];
  sink.uvs.length = 0;
  sink.uvs.push(...uv);
  return sink;
};
