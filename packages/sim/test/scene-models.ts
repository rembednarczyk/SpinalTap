import { readFileSync, readdirSync } from "node:fs";
import { ROOM_DETAIL_SHAPES, type StreetPropItem } from "@seki/core";
import type { StaticProp } from "../src/content/builders";
import { onDrawnPaving } from "../src/content/laid-detail";
import { turnLocal } from "../src/content/lublin/furniture";
import { laidPlane, surfaceY } from "../src/content/lublin/terrain";
import { WORLD_CHUNKS, distanceToRect } from "../src/content/world-map";
import { type Prism, makePrism, prismsAt } from "../src/world/prism";

/** The scenes' room-detail models read off the files the renderer draws (`scene-models-paving`, `scene-models-parts`). */

export const keyOf = (i: StreetPropItem): string => ROOM_DETAIL_SHAPES[i.variant]!.key;

interface Glb {
  readonly nodes: readonly { readonly name: string; readonly mesh?: number }[];
  readonly meshes: readonly { readonly primitives: readonly { readonly attributes: { readonly POSITION: number }; readonly indices: number }[] }[];
  readonly accessors: readonly { readonly bufferView: number; readonly byteOffset?: number; readonly count: number; readonly componentType: number }[];
  readonly bufferViews: readonly { readonly byteOffset?: number; readonly byteStride?: number }[];
}

export interface ModelMesh {
  /** x, y, z per vertex in a scene's frame. */
  readonly positions: Float32Array;
  /** Three vertices per triangle. */
  readonly indices: Uint32Array;
}

/**
 * The meshes of the room-detail files' models of `keys` in a scene's frame (x across, y up, z out of the front, as
 * `tools/blender/shapes.py` builds them: its glTF's x mirrored). Every model is one primitive of one mesh.
 */
export const modelMeshes = (keys: ReadonlySet<string>): Map<string, ModelMesh> => {
  const city = new URL("../../app/public/city/", import.meta.url);
  const out = new Map<string, ModelMesh>();
  for (const file of readdirSync(city).filter((f) => /^room-detail-.*\.glb$/.test(f))) {
    const bytes = readFileSync(new URL(file, city));
    const length = bytes.readUInt32LE(12);
    const glb = JSON.parse(bytes.toString("utf8", 20, 20 + length)) as Glb;
    const start = (a: Glb["accessors"][number]) => 28 + length + (glb.bufferViews[a.bufferView]!.byteOffset ?? 0) + (a.byteOffset ?? 0);
    for (const node of glb.nodes) {
      if (node.mesh === undefined || !keys.has(node.name)) continue;
      const primitive = glb.meshes[node.mesh]!.primitives[0]!;
      const a = glb.accessors[primitive.attributes.POSITION]!;
      const [at, stride] = [start(a), glb.bufferViews[a.bufferView]!.byteStride ?? 12];
      const positions = new Float32Array(a.count * 3);
      for (let k = 0; k < a.count; k++) {
        positions[3 * k] = -bytes.readFloatLE(at + k * stride);
        positions[3 * k + 1] = bytes.readFloatLE(at + k * stride + 4);
        positions[3 * k + 2] = bytes.readFloatLE(at + k * stride + 8);
      }
      const ia = glb.accessors[primitive.indices]!;
      const [from, wide] = [start(ia), ia.componentType === 5125];
      const indices = new Uint32Array(ia.count);
      for (let k = 0; k < ia.count; k++) indices[k] = wide ? bytes.readUInt32LE(from + 4 * k) : bytes.readUInt16LE(from + 2 * k);
      out.set(node.name, { positions, indices });
    }
  }
  return out;
};

/** A solid's prisms: its own, a building's outline, or a block's box. */
export const prismsOf = (p: StaticProp) => {
  const defs = p.prisms ?? (p.view.kind === "building" ? [{ points: p.view.outline, bottom: 0, top: p.view.height }] : null);
  if (defs) return prismsAt(defs, p.center);
  if (p.view.kind !== "block") return [];
  const [hx, hy, hz] = [p.view.size.x / 2, p.view.size.y / 2, p.view.size.z / 2];
  const { x, y, z } = p.center;
  return [makePrism([{ x: x - hx, z: z - hz }, { x: x + hx, z: z - hz }, { x: x + hx, z: z + hz }, { x: x - hx, z: z + hz }], y - hy, y + hy)];
};

/** The solids of the chunks within 32 m of (x, z): the props', the street's, the rooms'. */
export const solidsNear = (x: number, z: number): StaticProp[] =>
  WORLD_CHUNKS.filter((c) => distanceToRect(x, z, c.bounds) <= 32)
    .flatMap((c) => [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])])
    .filter((p) => p.solid);

/** Each chunk's solids' prisms, made once for the tests that read them round every model (`solidPrismsNear`). */
const CHUNK_PRISMS = new Map<(typeof WORLD_CHUNKS)[number], Prism[]>();

/** The prisms of the solids near (x, z): `solidsNear`'s, in its order, each chunk's made once and kept. */
export const solidPrismsNear = (x: number, z: number): Prism[] =>
  WORLD_CHUNKS.filter((c) => distanceToRect(x, z, c.bounds) <= 32).flatMap((c) => {
    let prisms = CHUNK_PRISMS.get(c);
    if (!prisms) CHUNK_PRISMS.set(c, (prisms = [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].filter((p) => p.solid).flatMap(prismsOf)));
    return prisms;
  });

/**
 * A model's vertex where the renderer places it (`roomDetailXform`, `bakeRoomDetail`): turned by its yaw, sheared along
 * `laidPlane` where its shape is `laid` and it rests on that plane, or each over the paving drawn under it by its height
 * in the file where its shape is `draped` and it stands on that paving.
 */
export const placer = (i: StreetPropItem) => {
  const { laid, draped } = ROOM_DETAIL_SHAPES[i.variant]!;
  const { gx, gz } = (laid && laidPlane(i.x, i.y, i.z, i.yaw, laid)) || { gx: 0, gz: 0 };
  const drape = draped === true && onDrawnPaving(i.x, i.y, i.z);
  return (vx: number, vy: number, vz: number): { x: number; y: number; z: number } => {
    const d = turnLocal(i.yaw, vx, vz);
    const [x, z] = [i.x + d.x, i.z + d.z];
    return { x, y: drape ? surfaceY(x, z) + vy : i.y + vy + gx * d.x + gz * d.z, z };
  };
};
