import type { AppearanceDescriptor, GarmentMeshId, PaletteKey } from "@seki/core";
import type { AbstractMesh, Mesh, Scene, TransformNode } from "../babylon";
import { COAT_OUTLINE_WIDTH, IMPORTED_OUTLINE_WIDTH, applyOutline } from "../npr/outline";
import type { ToonMaterials } from "../npr/toon-material";
import { wearArmsOut } from "./arm-room";
import type { CharacterRig } from "./characters";
import { ADD_ONS } from "./garment-addons";
import { type GarmentAssets, type SkinnedGarmentId, isSkinnedGarment } from "./garment-assets";
import { GarmentWear } from "./garment-wear";
import { HairUnderHats } from "./hair-under";
import { type Hat, drawInBack, fitHat } from "./hat-shell";
import type { VariantHat } from "./model-dress";
import { toonSourceOf } from "./model-library";
import { type AnchorBone, armBoneOf, isHeadBone } from "./model-rig";
import { wearOver } from "./upper-fit";

/** What of a dressed model the garments need: its meshes, its bone anchors and its size against the rig's. */
export interface GarmentModel {
  readonly meshes: readonly AbstractMesh[];
  readonly anchors: Partial<Record<AnchorBone, TransformNode>>;
  readonly fit: number;
  /** The model variant's own hat (ADR-0076). */
  readonly hat?: VariantHat | null | undefined;
}

/** A bone's name in the file, without the figure's prefix. */
const bare = (name: string): string => name.replace(/^.*(?=J_(Bip|Sec|Adj)_)/, "");

interface Attached {
  readonly id: GarmentMeshId;
  readonly mesh: Mesh;
  readonly onModel: boolean;
}

/**
 * The garments a character wears, a part of `Loadouts` (ADR-0031): the rigid add-ons on the
 * procedural rig's head and body or the model's bones, the shells of the model's own cloth
 * (the vest, G-870) and the skinned garment assets on the model's skeleton (ADR-0086).
 */
/**
 * Does `make` with the figure standing straight: a vest is cut to her height and to what is ahead of her in the world, so a
 * file that came while she bent over got its vest askew, and the strap over it went into it (ADR-0132 E14i).
 */
const standing = (rig: CharacterRig, make: () => void): void => {
  const nodes = [rig.root, rig.body];
  const was = nodes.map((n) => n.rotation.clone());
  const settle = () => { for (const n of [rig.root, ...rig.root.getChildTransformNodes(false)]) n.computeWorldMatrix(true); };
  rig.root.rotation.set(0, rig.root.rotation.y, 0);
  rig.body.rotation.setAll(0);
  settle();
  make();
  nodes.forEach((n, i) => n.rotation.copyFrom(was[i]!));
  settle();
};

export class GarmentDresser {
  private readonly attached = new Map<CharacterRig, Attached[]>();
  /** The meshes of the models dressed over the rigs. */
  private readonly bodies = new WeakMap<CharacterRig, readonly AbstractMesh[]>();
  /** Skinned garments on the imported models (ADR-0086). */
  private readonly wear: GarmentWear;
  /** The models' hair under a helmet (G-2015). */
  private readonly hair: HairUnderHats;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    private readonly onMeshes: (meshes: AbstractMesh[]) => void,
    assets: GarmentAssets,
    tintOf: (key: PaletteKey) => string | null,
    /** What a character wears has changed. */
    private readonly onClothes: (rig: CharacterRig) => void = () => undefined,
  ) {
    this.hair = new HairUnderHats(scene);
    this.wear = new GarmentWear(assets, tintOf, onMeshes, (rig) => this.clearOf(rig as CharacterRig));
  }

  /** Builds the character's garments again for its look, on the model while one is dressed. */
  dress(rig: CharacterRig, name: string, look: AppearanceDescriptor, model: GarmentModel | null): void {
    standing(rig, () => this.attach(rig, name, look, model));
    this.wear.sync(rig, name, look, model?.meshes ?? null);
    if (model) this.bodies.set(rig, model.meshes);
    else this.bodies.delete(rig);
    this.clearOf(rig);
  }

  /** The arms hang clear of what is worn now (G-2098). */
  private clearOf(rig: CharacterRig): void {
    this.armsClearOf(rig);
    this.onClothes(rig);
  }

  /** What a belt goes over: the model's own clothes and skin that show, and the garments on it. */
  clothesOf(rig: CharacterRig): AbstractMesh[] {
    const own = (this.bodies.get(rig) ?? []).filter((m) => m.isEnabled(false) && ["skin", "torso", "legs", "tie"].includes(toonSourceOf(m)?.source.part ?? ""));
    const shells = (this.attached.get(rig) ?? []).map((a) => a.mesh).filter((m) => m.skeleton);
    return [...own, ...shells, ...this.wear.meshesOf(rig)];
  }

  private armsClearOf(rig: CharacterRig): void {
    const meshes = this.bodies.get(rig);
    if (!meshes) return;
    const shells = (this.attached.get(rig) ?? []).filter((a) => a.mesh.skeleton);
    const skinned = this.wear.worn(rig).flatMap((id) => {
      const mesh = this.wear.meshOf(rig, id);
      return mesh ? [{ id, mesh }] : [];
    });
    wearOver(rig, skinned.map((s) => s.mesh));
    rig.armsOut = wearArmsOut(rig.armsOut, meshes, [...shells, ...skinned], { armBoneOf: (n) => armBoneOf(bare(n)), isHeadBone: (n) => isHeadBone(bare(n)) });
  }

  /** Takes off what hangs on the model (it is about to go); the rest stays on the rig. */
  dropModel(rig: CharacterRig): void {
    this.hair.drop(rig);
    const list = this.attached.get(rig) ?? [];
    for (const a of list.filter((x) => x.onModel)) a.mesh.dispose();
    this.attached.set(
      rig,
      list.filter((x) => !x.onModel),
    );
  }

  /** Everything off, the character gone. */
  dispose(rig: CharacterRig): void {
    for (const a of this.attached.get(rig) ?? []) a.mesh.dispose();
    this.attached.delete(rig);
    this.hair.drop(rig);
    this.wear.drop(rig);
  }

  /** The hats a character wears of its look: a helmet. */
  hats(rig: CharacterRig): Mesh[] {
    return (this.attached.get(rig) ?? []).filter((a) => ADD_ONS[a.id as keyof typeof ADD_ONS].hat).map((a) => a.mesh);
  }

  /** Garment add-ons on a character, and whether they hang on the imported model's bones. */
  attachments(rig: CharacterRig): { id: GarmentMeshId; onModel: boolean }[] {
    return (this.attached.get(rig) ?? []).map(({ id, onModel }) => ({ id, onModel }));
  }

  /** Skinned garments (ADR-0086) on the character's model now; they arrive once their file has loaded. */
  garments(rig: CharacterRig): SkinnedGarmentId[] {
    return this.wear.worn(rig);
  }

  /** Skinned garments on their way to the characters' models. */
  get loading(): number {
    return this.wear.loading;
  }

  /** A skinned garment is on its first way to the character's model (`GarmentWear.firstComing`). */
  firstComing(rig: CharacterRig): boolean {
    return this.wear.firstComing(rig);
  }

  /** Resolves once the skinned garments on their way have arrived (tests). */
  settled(): Promise<void> {
    return this.wear.settled();
  }

  /** The rigid add-ons and shells, on the model's bones and cloth while dressed. */
  private attach(rig: CharacterRig, name: string, look: AppearanceDescriptor, model: GarmentModel | null): void {
    for (const a of this.attached.get(rig) ?? []) a.mesh.dispose();
    const list: Attached[] = [];
    this.attached.set(rig, list);
    let hat: Hat | null = null;
    for (const garment of Object.values(look.garments)) {
      for (const a of garment?.attachments ?? []) {
        if (isSkinnedGarment(a.mesh)) continue;
        const spec = ADD_ONS[a.mesh];
        const meshName = `${name}-${a.mesh}`;
        // A shell of the model's cloth is skinned with it and already in place.
        const shell = model && spec.shell ? spec.shell(this.scene, meshName, model.meshes, rig.body) : null;
        const anchor = shell ? undefined : model?.anchors[spec.model.bone];
        const mesh = shell ?? spec.build(this.scene, meshName);
        if (anchor) {
          if (spec.hat) {
            hat = fitHat(anchor, spec.hat, model!.meshes, model!.fit);
            drawInBack(mesh, hat, spec.model.at, spec.model.size);
          }
          const fit = spec.hat ? hat!.size : model!.fit;
          mesh.parent = anchor;
          mesh.position.set(...spec.model.at).scaleInPlace(fit);
          mesh.scaling.setAll(spec.model.size * fit);
        } else if (!shell) {
          const at = spec.rig(rig);
          mesh.parent = at.parent;
          mesh.position.set(...at.at);
          mesh.scaling.setAll(at.size);
        }
        mesh.material = this.materials.get(shell ? "charVertexColor" : spec.preset);
        mesh.isPickable = false;
        if (anchor && spec.hat) {
          // As thin a line as the model's own, whatever the add-on's scale: the rig's thick one ran over the shell and the brow.
          applyOutline(mesh, IMPORTED_OUTLINE_WIDTH / mesh.scaling.x);
        } else if (shell) applyOutline(mesh, COAT_OUTLINE_WIDTH); // as thin as the jacket's line under it: a plate's edges stand out by themselves
        else applyOutline(mesh);
        list.push({ id: a.mesh, mesh, onModel: shell !== null || anchor !== undefined });
      }
    }
    // One hat at a time cuts the hair: the variant's own gives it back whole first, and takes it again after.
    if (hat) model?.hat?.show(false);
    const hair = this.hair.sync(rig, hat, model?.meshes ?? null);
    this.onMeshes([...list.map((a) => a.mesh), ...hair, ...((hat ? null : model?.hat?.show(true)) ?? [])]);
  }
}
