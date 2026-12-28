import { DRESS_FLAG, type MeshSink, hexColor } from "../mesh-sink";
import { type FacadeFrame, hiddenWall, trimMeta } from "./facade-frame";
import { doorwaysOn } from "./facade-plan";
import { DOOR_METAL, DOOR_SILL, DOOR_STONE } from "./prop-door";

/**
 * The surround of the game's doorways (G-270): the clinic's, Neon Koi's (ADR-0038) and the capsule
 * room's (ADR-0063), cut into the facade as openings (ADR-0045). Jambs and a lintel on the wall's
 * face round the opening, never in it (the opening is the solids' and the bodies walk through
 * it), out from the wall so the ink outlines them, and a sill in front of it; the colours of the
 * facades' doors (`prop-door.ts`): aluminium on a shop front, stone on the others. In the
 * building's own mesh: no draw calls. A passage's mouths (ADR-0048) are lined by the passage.
 */

/** The jambs' and lintel's width, how far they stand out from the wall's face, the sill's (m). */
export const DOORWAY_FRAME = { side: 0.14, out: 0.1, sill: { out: 0.16, height: 0.03, below: 0.2 } } as const;

/** A box of a doorway's surround as `MeshSink.box` takes it: centre, width along the wall, height, depth out of it, turn. */
export interface FrameBox {
  readonly part: "jamb" | "lintel" | "sill";
  readonly c: { readonly x: number; readonly y: number; readonly z: number };
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly rotY: number;
}

/** The boxes of the surrounds `doorwayFrames` draws round a frame's doorways, in the order it draws them (the glitch scan's `prop-in-door-frame`). */
export const doorwayFrameBoxes = (f: FacadeFrame): FrameBox[] => {
  const doorways = f.b.doorways ?? [];
  if (doorways.length === 0 || (f.b.passages?.length ?? 0) > 0) return [];
  const { side, out } = DOORWAY_FRAME;
  const boxes: FrameBox[] = [];
  for (const w of f.walls) {
    if (hiddenWall(f, w)) continue;
    const dx = (w.b.x - w.a.x) / w.length;
    const dz = (w.b.z - w.a.z) / w.length;
    const rotY = Math.atan2(-dz, dx);
    // A box `wide` along the wall from `u` and `deep` out from its face, between world y0 and y1.
    const box = (part: FrameBox["part"], u0: number, u1: number, y0: number, y1: number, deep: number) =>
      boxes.push({ part, c: { x: w.a.x + dx * ((u0 + u1) / 2) + (w.nx * deep) / 2, y: (y0 + y1) / 2, z: w.a.z + dz * ((u0 + u1) / 2) + (w.nz * deep) / 2 }, w: u1 - u0, h: y1 - y0, d: deep, rotY });
    for (const o of doorwaysOn(w, doorways)) {
      const lintel = o.top + side;
      box("jamb", o.u0 - side, o.u0, o.bottom, lintel, out);
      box("jamb", o.u1, o.u1 + side, o.bottom, lintel, out);
      box("lintel", o.u0, o.u1, o.top, lintel, out);
      // Down into the paving, so a step to a floor over the street shows no gap.
      box("sill", o.u0 - side, o.u1 + side, o.bottom - DOORWAY_FRAME.sill.below, o.bottom + DOORWAY_FRAME.sill.height, DOORWAY_FRAME.sill.out);
    }
  }
  return boxes;
};

export const doorwayFrames = (sink: MeshSink, f: FacadeFrame): void => {
  const boxes = doorwayFrameBoxes(f);
  if (boxes.length === 0) return;
  const color = hexColor(f.style.shopfront ? DOOR_METAL : DOOR_STONE, DRESS_FLAG.solid);
  const sill = hexColor(DOOR_SILL, DRESS_FLAG.solid);
  const meta = trimMeta(f.style.seed);
  for (const b of boxes) sink.box(b.c, b.w, b.h, b.d, b.part === "sill" ? sill : color, { rotY: b.rotY, uv2: meta, bottom: false });
};
