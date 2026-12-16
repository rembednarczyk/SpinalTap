import type { WeaponLook } from "@seki/core";
import { type AbstractMesh, MeshBuilder, type Scene, type TransformNode } from "../babylon";
import { applyOutline } from "../npr/outline";
import type { ToonMaterials } from "../npr/toon-material";
import { WEAPON_MODEL, type WeaponMounts } from "./weapon-mount";

/** What dressing a weapon holder takes: the scene, the toon materials, the weapon models and where new meshes go (shadow casters). */
export interface WeaponDressDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly mounts: WeaponMounts;
  readonly onMeshes: (meshes: AbstractMesh[]) => void;
}

/**
 * Puts the model of `look` under `holder` in the hand frame (the barrel along -Y): the weapon's
 * file once loaded, a plain shape for melee weapons and missing models. A holder in a hand
 * (`Loadouts`) and one lying on the ground (`FallenWeapons`, ADR-0119 E3) alike.
 */
export const dressWeapon = (holder: TransformNode, look: WeaponLook, d: WeaponDressDeps): void => {
  // Bare fists (ADR-0125) hold nothing.
  if (look === "fists") return;
  const model = WEAPON_MODEL[look];
  if (!model.kind || !d.mounts.has(model.kind)) {
    // Melee weapons and missing models: a plain shape along the forearm axis.
    const box = MeshBuilder.CreateBox(`${holder.name}-box`, { width: 0.03, height: look === "blade" ? 0.62 : look === "baton" ? 0.5 : 0.2, depth: 0.04 }, d.scene);
    box.material = d.materials.get("gun");
    box.parent = holder;
    box.position.y = look === "blade" || look === "baton" ? -0.25 : -0.1;
    box.isPickable = false;
    applyOutline(box);
    d.onMeshes([box]);
    return;
  }
  void d.mounts.mount(holder, model.kind, holder.name, "hand").then((pivot) => {
    // Replaced or gone, its holder was disposed; let go (`letGo`), it still takes its model.
    if (!pivot || holder.isDisposed()) return pivot?.dispose();
    pivot.scaling.scaleInPlace(model.scale);
    d.onMeshes(pivot.getChildMeshes(false).filter((m) => m.getTotalVertices() > 0));
  });
};
