import type { AppearanceDescriptor, EntityId, WeaponLook } from "@seki/core";
import { WeaponHands } from "./weapon-hands";
import type { HumanoidRetarget } from "./model-rig";
import { type AbstractMesh, type Scene, TransformNode } from "../babylon";
import type { CameraRig } from "../camera/camera-rig";
import { fadeWithFigure } from "../npr/body-dither";
import type { MoonShadow } from "../npr/moon-shadow";
import type { ToonMaterials } from "../npr/toon-material";
import type { CharacterRig } from "./characters";
import { FppHands } from "./fpp-hands";
import { Loadouts } from "./loadout";
import type { CharacterModelSpec, ModelLibrary } from "./model-library";
import { ViewWeapon } from "./view-weapon";
import { type WeaponManifest, WeaponMounts } from "./weapon-mount";
import { dressWeapon } from "./weapon-dress";

export interface CharacterKitDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly camera: CameraRig;
  readonly cameraTarget: () => EntityId | null;
  readonly library: ModelLibrary;
  /** Plainer belts and holsters, for the low quality. */
  readonly lite?: boolean;
}

/**
 * What the characters wear and carry (ADR-0015), a part behind `CharacterViews`: weapon models
 * (also the FPP viewmodel's), the loadouts of weapons and garment add-ons per rig, and the
 * weapon in hand per character, so the viewmodel can follow whoever the camera takes.
 */
export class CharacterKit {
  private readonly weapons: WeaponMounts;
  /** Weapons and garment add-ons per character, from `setAppearance`. */
  readonly loadouts: Loadouts;
  readonly reaches: WeaponHands;
  private readonly held = new Map<EntityId, WeaponLook | null>();
  /** The rig armed per character, so the one the camera takes can be told its hand is empty. */
  private readonly rigs = new Map<EntityId, CharacterRig>();
  /** Whom the FPP view follows (`holdInView`). */
  private viewed: EntityId | null = null;
  private readonly view: ViewWeapon;
  /** Seki's own forearms and hands in the FPP view, from her model file. */
  readonly hands: FppHands;

  constructor(private readonly deps: CharacterKitDeps) {
    this.weapons = new WeaponMounts(deps.library);
    this.view = new ViewWeapon(this.weapons, deps.camera);
    this.hands = new FppHands(deps.scene, deps.library, deps.camera);
    this.loadouts = new Loadouts(deps.scene, deps.materials, this.weapons, (meshes) => {
      fadeWithFigure(meshes);
      for (const m of meshes) deps.shadow.addCaster(m);
    }, undefined, deps.lite);
    this.reaches = new WeaponHands(this.loadouts);
  }

  /** Weapons where they are this frame, and the hand on its way to one (ADR-0132 E14j); after the model followed the rig. */
  carry(rig: CharacterRig, model: HumanoidRetarget | undefined, dt: number): void {
    this.loadouts.update(rig);
    this.reaches.reach(rig, model, dt);
  }

  heldOf(id: EntityId): WeaponLook | null {
    return this.held.get(id) ?? null;
  }

  /** The character is gone: its weapon in hand is forgotten (its loadout goes with the rig). */
  forget(id: EntityId): void {
    this.held.delete(id);
    this.rigs.delete(id);
    if (this.viewed === id) this.viewed = null;
  }

  /** The FPP viewmodel takes the weapon in the hand of `id` (the character the camera follows). */
  holdInView(id: EntityId): void {
    const look = this.heldOf(id);
    // An armed character with nothing in the active slot holds nothing up in the view either,
    // and does not raise the arm in TPP: Seki's hand can be empty (the prologue: the first pistol
    // comes from Kaito, 5.12). Whoever the camera left keeps their pose as before.
    const empty = this.held.has(id) && look === null;
    if (this.viewed !== null && this.viewed !== id) {
      const left = this.rigs.get(this.viewed);
      if (left) left.emptyHand = false;
    }
    this.viewed = id;
    const rig = this.rigs.get(id);
    // Bare fists (ADR-0125) hold nothing either, but they rise in TPP (the fight clips weigh by
    // `drawn`) and in FPP both fists come up in the view (etap 3).
    const fists = rig?.fists === true && empty;
    if (rig) rig.emptyHand = empty && !fists;
    this.deps.camera.setHeldWeapon(fists ? "fists" : look, empty && !fists);
    this.view.show(look);
  }

  /** Weapon models instead of the placeholder box pistols; characters on screen are re-armed. */
  setWeaponModels(manifest: WeaponManifest): void {
    this.weapons.setManifest(manifest);
    this.loadouts.remountAll();
    this.view.reset();
  }

  /** Her model for the FPP arms (the manifest's heroine); none keeps the procedural forearm. */
  setViewArms(spec: CharacterModelSpec | undefined): void {
    this.hands.setModel(spec);
  }

  /** Starts loading every weapon file, one promise per file (ADR-0057). */
  preload(): Promise<unknown>[] {
    return this.weapons.preload();
  }

  /** A weapon of `look` on no one: one lying on the ground with no body drawn to fall from (ADR-0119 E3). */
  looseWeapon(look: WeaponLook, name: string): TransformNode {
    const holder = new TransformNode(name, this.deps.scene);
    this.redress(holder, look);
    return holder;
  }

  /** What `holder` has under it gives way to the weapon of `look` as it is made now. */
  redress(holder: TransformNode, look: WeaponLook): void {
    for (const n of holder.getChildren()) n.dispose();
    const onMeshes = (meshes: AbstractMesh[]): void => {
      for (const m of meshes) this.deps.shadow.addCaster(m);
    };
    dressWeapon(holder, look, { scene: this.deps.scene, materials: this.deps.materials, mounts: this.weapons, onMeshes });
  }

  /** Weapons in hand, holster and on the back, garment add-ons, for a rig that can aim. */
  arm(id: EntityId, rig: CharacterRig, name: string, appearance: AppearanceDescriptor): void {
    const w = appearance.weapons;
    // A baton or blade in hand swings and guards instead of aiming (ADR-0019); so do bare fists, the
    // melee slot with nothing in it (ADR-0125).
    const was = `${rig.melee}${rig.fists}`;
    rig.fists = w.active === "melee" && (w.melee === null || w.melee === "fists");
    rig.melee = w.active === "melee";
    rig.blade = rig.melee && w.melee === "blade";
    // The fists or the weapon the blow under way was thrown with went: it is over (ADR-0125 4b2a).
    if (was !== `${rig.melee}${rig.fists}`) rig.swing = null;
    this.held.set(id, w[w.active]);
    this.rigs.set(id, rig);
    // Only the character the camera follows has an empty hand (`holdInView`, also when the camera
    // takes her after this, as a new game and a load do); the others keep their pose as before
    // (the metro's riders are holstered by their ride, G-1119).
    rig.emptyHand = false;
    if (id === this.deps.cameraTarget()) this.holdInView(id);
    this.loadouts.set(rig, appearance, name);
  }
}
