import { MeshSink } from "../../mesh-sink";
import type { FrameBox } from "../doorway-frame";
import type { FacadeFrame } from "../facade-frame";
import { planFacade2077 } from "./plan-near";
import type { Overhead } from "./taken";

/**
 * The pieces of a front of 2077 as solids in the world, as the glitch scan reads a facade's (`doorwayFrameBoxes`):
 * each piece's bounds, turned with its wall. None off the table.
 */
export const facade2077Boxes = (f: FacadeFrame, over: Overhead): (Omit<FrameBox, "part"> & { readonly part: string })[] => {
  const built = planFacade2077(new MeshSink(), f, false, over);
  return [...(built ?? [])].flatMap(([w, blocks]) => {
    const [dx, dz] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length];
    return blocks.map((b) => {
      const [u, out] = [(b.u0 + b.u1) / 2, (b.from + b.to) / 2];
      return { part: b.part, c: { x: w.a.x + dx * u + w.nx * out, y: f.b.base + (b.y0 + b.y1) / 2, z: w.a.z + dz * u + w.nz * out }, w: b.u1 - b.u0, h: b.y1 - b.y0, d: b.to - b.from, rotY: Math.atan2(-dz, dx) };
    });
  });
};
