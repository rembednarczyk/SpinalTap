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
  const lists = new Map<unknown, Uint32Array>();
  const createIndex = engine.createIndexBuffer.bind(engine);
  const mirror = {
    floats: 0,
    calls: 0,
    /** Index buffers made, and indices sent into one already there. */
    lists: 0,
    indices: 0,
    /** The card's copy of the triangles a mesh draws. */
    trianglesOf: (mesh: Mesh): Uint32Array => {
      const { indexStart, indexCount } = mesh.subMeshes[0]!;
      const held = lists.get(mesh.geometry!.getIndexBuffer())!;
      if (indexStart + indexCount > held.length) throw new Error(`${mesh.name} draws past its index buffer`);
      return held.slice(indexStart, indexStart + indexCount);
    },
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
  engine.createIndexBuffer = (data) => {
    const buffer = createIndex(data);
    lists.set(buffer, Uint32Array.from(data));
    mirror.lists++;
    return buffer;
  };
  // As WebGL's `bufferData`: the buffer is as long as what came, and an offset does nothing.
  engine.updateDynamicIndexBuffer = (buffer: unknown, data) => {
    lists.set(buffer, Uint32Array.from(data));
    mirror.indices += data.length;
  };
  return mirror;
};
