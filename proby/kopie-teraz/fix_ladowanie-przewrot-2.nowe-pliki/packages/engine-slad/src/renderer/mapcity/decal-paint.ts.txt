import { GRAFFITI_DESIGNS, GRAFFITI_TABLE, type GraffitiLayout, graffitiHeight, graffitiLean } from "@seki/core";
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
/** And what is painted over other paint, off that (m). */
export const COAT = 0.006;

/** In the colour's blue: painted on the plinth band. */
const BAND_MARK = 0.125;

const OUT: Vec = { x: 0, y: 0, z: 1 };

/**
 * A piece in its own frame. Its uv is where in the atlas it is, in whole texels, for the block keeps whole numbers in half the
 * room (G-2249); what else is in the block has at most 1 (`MeshSink.quad`), and the atlas' first texel of paint is 8. Its colour tells its paint: red how old (0 to 1), green its hue's turn
 * or, from a half up, the can a tag is sprayed from, both in sixteenths, blue its light: 1 the shining paint, a half a mural's floodlight, an eighth the plinth band's dark stone under it.
 */
export const graffitiModel = (g: GraffitiLayout): MeshSink => {
  const sink = new MeshSink();
  const design = g.design % GRAFFITI_DESIGNS;
  const { kind } = GRAFFITI_TABLE[design]!;
  const [left, top, w, h] = GRAFFITI_RECTS[design]!;
  const z = PAINT_OUT + COAT * (g.layer ?? 0) + (g.band ? PLINTH_BAND.out : 0);
  const [a, b] = [g.width / 2, graffitiHeight(g.design, g.width) / 2];
  const [lean, mid] = [graffitiLean(g), g.lift + b];
  const at = (x: number, y: number): Vec => ({ x: x * Math.cos(lean) + y * Math.sin(lean), y: mid + y * Math.cos(lean) - x * Math.sin(lean), z });
  sink.quad([at(-a, -b), at(a, -b), at(a, b), at(-a, b)], OUT, [Math.min(2, g.age ?? 0) / 2, ((g.hue ?? 0) + (kind === "tag" ? 8 : 0)) / 16, g.glow ? 1 : kind === "mural" ? 0.5 : g.band ? BAND_MARK : 0, 1]);
  const uv = [left + w, top + h, left, top + h, left, top, left + w, top];
  sink.uvs.length = 0;
  sink.uvs.push(...uv);
  return sink;
};
