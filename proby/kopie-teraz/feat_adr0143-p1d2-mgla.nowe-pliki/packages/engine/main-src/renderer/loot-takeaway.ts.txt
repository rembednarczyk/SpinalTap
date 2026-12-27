import { type Mesh, MeshBuilder, type Scene } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import { type CityProps, addPropToSink, facing } from "./city-props";
import { sinkToMesh } from "./dressing";
import { MeshSink } from "./mesh-sink";

/** The takeaway bag's model in `loot-props.glb` (`tools/blender/props/loot.py`). */
export const TAKEAWAY_MODEL = "loot-takeaway";

/** Where the strip of the rarity's neon crosses the bag, over the stickers on its broad sides (metres, the bag's frame). */
export const TAKEAWAY_STRIP = { width: 0.15, height: 0.026, depth: 0.148, y: 0.145 } as const;

/**
 * The takeaway bag's body (ADR-0119 §5, E3 part 4) in its own frame, its foot at y = 0: Blender's model of the props
 * files on the street props' material once they have loaded, else a kraft-coloured box of its size (tests, the
 * city kit off, a bag dropped before the files came).
 */
export const takeawayBody = (scene: Scene, materials: ToonMaterials, name: string, props: CityProps | null): Mesh => {
  const model = props?.models.get(TAKEAWAY_MODEL);
  if (props && model) {
    const sink = new MeshSink();
    addPropToSink(sink, props, model, facing({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 1, z: 1 }));
    const mesh = sinkToMesh(scene, `${name}-mesh`, sink);
    mesh.material = materials.get("streetProp");
    return mesh;
  }
  const box = MeshBuilder.CreateBox(`${name}-mesh`, { width: 0.24, height: 0.26, depth: 0.14 }, scene);
  box.position.y = 0.13;
  box.material = materials.get("cyberCopper");
  return box;
};
