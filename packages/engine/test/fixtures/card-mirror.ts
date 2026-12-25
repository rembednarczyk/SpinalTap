import type { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Mesh } from "../../src/babylon";

type Buffer = Parameters<NullEngine["updateDynamicVertexBuffer"]>[0];

/**
 * What the card holds of the meshes written every frame: a `NullEngine` keeps no buffers, so a test of what is sent to
 * the card keeps them here. `floats` counts what went up since it was last set to 0 (numbers, not bytes), `calls` how
 * many times.
 */
export const mirrorCard = (engine: NullEngine) => {
  const buffers = new Map<unknown, Float32Array>();
  const create = engine.createDynamicVertexBuffer.bind(engine);
  const mirror = {
    floats: 0,
    calls: 0,
    /** The card's copy of a mesh's buffer. */
    of: (mesh: Mesh, kind: string): Float32Array => buffers.get(mesh.getVertexBuffer(kind)!.getBuffer())!,
  };
  engine.createDynamicVertexBuffer = (data) => {
    const buffer = create(data);
    buffers.set(buffer, Float32Array.from(data as Float32Array));
    return buffer;
  };
  engine.updateDynamicVertexBuffer = (buffer: Buffer, data, byteOffset = 0) => {
    buffers.get(buffer)!.set(data, byteOffset / 4);
    mirror.floats += data.length;
    mirror.calls++;
  };
  return mirror;
};
