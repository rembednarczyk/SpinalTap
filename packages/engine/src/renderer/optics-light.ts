import { type Mesh, MeshBuilder, type Scene, TransformNode } from "../babylon";

/** Empty nodes under the head bone of a model that has a place of its own for the optics' light (Seki's: on the plate of her cheek). */
const PLACE = /optics_[lr]$/i;
/** The light at such a place: a dash along the node's own up (metres). */
const DASH = { width: 0.0024, height: 0.0085, depth: 0.0024 };

/**
 * The light of the implanted optics, one on each side. On a model that says where, a dash there; on another model and on the
 * procedural rig a glowing strip at the outer corner of each eye. `head`: the anchor on the model's head bone (`onModel`) or
 * the rig's head; `fit`: the model's size against the rig's.
 */
export const opticsLight = (scene: Scene, name: string, head: TransformNode, onModel: boolean, fit: number): Mesh[] => {
  const places = onModel ? (head.parent?.getChildren((n): n is TransformNode => n instanceof TransformNode && PLACE.test(n.name), true) ?? []) : [];
  if (places.length > 0)
    return places.map((place) => {
      const dash = MeshBuilder.CreateBox(`${name}-optics${/r$/i.test(place.name) ? 1 : -1}`, DASH, scene);
      dash.parent = place;
      return dash;
    });
  const [x, y, z] = onModel ? [0.064, 0.072, 0.078] : [0.062, 0.015, 0.045];
  return [-1, 1].map((side) => {
    const lens = MeshBuilder.CreateBox(`${name}-optics${side}`, { width: 0.014, height: 0.03, depth: 0.012 }, scene);
    lens.parent = head;
    lens.position.set(side * x * fit, y * fit, z * fit);
    lens.rotation.y = side * 0.5;
    lens.scaling.setAll(fit);
    return lens;
  });
};
