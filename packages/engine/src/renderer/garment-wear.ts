import type { AppearanceDescriptor, PaletteKey } from "@seki/core";
import type { AbstractMesh } from "../babylon";
import { kitOf } from "./carry-fit";
import { GarmentAssets, type SkinnedGarmentId, type WornGarment, isSkinnedGarment } from "./garment-assets";

/** What a look asks of the skinned garments: each one with the tint of its slot's garment. */
export const skinnedGarmentsOf = (look: AppearanceDescriptor): { readonly id: SkinnedGarmentId; readonly tint: PaletteKey | null }[] =>
  Object.values(look.garments).flatMap((g) => (g?.attachments ?? []).flatMap((a) => (isSkinnedGarment(a.mesh) ? [{ id: a.mesh, tint: g?.tint ?? null }] : [])));

/**
 * The belts over a character's clothes (ADR-0132 E14i) are triangles of its trousers: whatever is fitted to the clothes, or
 * read off them for everyone in the same file, is so with the belts `off`; they go `on` over what is worn then.
 */
export interface Belts<Who> {
  readonly off: (who: Who) => void;
  readonly on: (who: Who) => void;
}

interface Wearer {
  meshes: readonly AbstractMesh[] | null;
  readonly worn: Map<SkinnedGarmentId, WornGarment>;
  /** Garments on their way (the file loading), so a look set twice asks once. */
  readonly coming: Set<SkinnedGarmentId>;
  /** Garments whose file failed: asked for again by its clock (G-2130). */
  readonly later: Set<SkinnedGarmentId>;
  wanted: Map<SkinnedGarmentId, string | null>;
  /** Carries weapons, in belts that go over the garments (`carry-gear.ts`). */
  strapped: boolean;
}

/**
 * The skinned garments (ADR-0086) of every character with an imported model, a part of `Loadouts`:
 * they follow the look and the model, arrive when their file has loaded, and go with the model.
 * Characters without a model (the procedural rig) wear none.
 */
export class GarmentWear {
  private readonly wearers = new Map<object, Wearer>();

  constructor(
    private readonly assets: GarmentAssets,
    /** The colour of a garment tint (`GARMENT_TINT`), or null for the garment's own. */
    private readonly tintOf: (key: PaletteKey) => string | null,
    private readonly onMeshes: (meshes: AbstractMesh[]) => void,
    /** `on`: what a character wears has changed. */
    private readonly belts: Belts<object>,
  ) {}

  /** The character's look and model meshes now (null: no model); garments come and go to match. */
  sync(who: object, name: string, look: AppearanceDescriptor, meshes: readonly AbstractMesh[] | null): void {
    let w = this.wearers.get(who);
    if (!w) {
      if (!meshes) return;
      w = { meshes, worn: new Map(), coming: new Set(), later: new Set(), wanted: new Map(), strapped: false };
      this.wearers.set(who, w);
    }
    if (w.meshes !== meshes) this.takeOffAll(w);
    w.meshes = meshes;
    w.strapped = kitOf(look) !== null;
    w.wanted = new Map(meshes ? skinnedGarmentsOf(look).map((g) => [g.id, g.tint ? this.tintOf(g.tint) : null] as const) : []);
    for (const [id, worn] of [...w.worn]) {
      if (w.wanted.has(id)) continue;
      this.assets.takeOff(worn);
      w.worn.delete(id);
    }
    for (const [id, tint] of w.wanted) {
      const worn = w.worn.get(id);
      if (worn) {
        this.repaint(worn, tint, w.strapped);
        this.assets.follow(worn, w.strapped);
      }
      else if (meshes && !w.coming.has(id) && !this.wait(who, w, id, name)) this.bring(who, w, id, name);
    }
    if (!meshes && w.coming.size === 0) this.wearers.delete(who);
  }

  /** The skinned garments a character wears now. */
  worn(who: object): SkinnedGarmentId[] {
    return [...(this.wearers.get(who)?.worn.keys() ?? [])];
  }

  /** The garment's mesh on a character, if worn. */
  meshOf(who: object, id: SkinnedGarmentId): AbstractMesh | null {
    return this.wearers.get(who)?.worn.get(id)?.mesh ?? null;
  }

  /** Every mesh of the garments a character wears, with what they leave of the cloth under them. */
  meshesOf(who: object): AbstractMesh[] {
    return [...(this.wearers.get(who)?.worn.values() ?? [])].flatMap((w) => GarmentAssets.meshesOf(w));
  }

  /** Everything off, the character gone. */
  drop(who: object): void {
    const w = this.wearers.get(who);
    if (!w) return;
    this.takeOffAll(w);
    w.meshes = null;
    w.wanted.clear();
    this.wearers.delete(who);
  }

  /** Garments on their way to the characters. */
  get loading(): number {
    return [...this.wearers.values()].reduce((n, w) => n + w.coming.size, 0);
  }

  /** A garment is on its way to the character by the first try of its file: a loading screen waits for no other (G-2132). */
  firstComing(who: object): boolean {
    const w = this.wearers.get(who);
    return w !== undefined && [...w.coming].some((id) => !this.assets.lost(id));
  }

  /** Resolves once every garment on its way has arrived (tests). */
  async settled(): Promise<void> {
    while (this.loading > 0) await new Promise((r) => setTimeout(r, 0));
  }

  /** Puts the garment on once its file is in: on the model the character has by then, if it still wants it (G-2141). */
  private bring(who: object, w: Wearer, id: SkinnedGarmentId, name: string): void {
    w.coming.add(id);
    void this.assets
      .template(id)
      .then((template) => {
        w.coming.delete(id);
        // A character gone wants nothing (`drop`).
        if (!w.meshes || !w.wanted.has(id)) return;
        if (!template) return void this.wait(who, w, id, name);
        this.belts.off(who);
        const worn = this.assets.wear(id, template, w.meshes, name, w.wanted.get(id) ?? null, w.strapped);
        if (worn) {
          w.worn.set(id, worn);
          this.onMeshes(GarmentAssets.meshesOf(worn));
        }
        this.belts.on(who);
      })
      .catch(() => w.coming.delete(id));
  }

  /** The garment's file failed: true while its clock runs; the character puts it on once the file comes, if it still wants it. */
  private wait(who: object, w: Wearer, id: SkinnedGarmentId, name: string): boolean {
    const again = this.assets.again(id);
    if (!again || w.later.has(id)) return again !== null;
    w.later.add(id);
    void again.then(() => {
      w.later.delete(id);
      if (this.wearers.get(who) !== w || !w.meshes || !w.wanted.has(id) || w.worn.has(id) || w.coming.has(id)) return;
      this.bring(who, w, id, name);
    });
    return true;
  }

  private repaint(worn: WornGarment, tint: string | null, strapped: boolean): void {
    void this.assets.template(worn.id).then((t) => {
      if (t && !worn.mesh.isDisposed()) this.assets.paint(worn.mesh, t, tint, strapped);
    });
  }

  private takeOffAll(w: Wearer): void {
    for (const worn of w.worn.values()) this.assets.takeOff(worn);
    w.worn.clear();
  }
}
