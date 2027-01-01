import { FRONT_SHOP_DETAIL, GALLERY_DETAIL } from "@seki/sim";
import type { Mesh, Scene } from "../../babylon";
import type { RenderQuality } from "../../npr/quality";
import type { ToonMaterials } from "../../npr/toon-material";
import type { CityProps } from "../city-props";
import { toWorld } from "../mapcity/prop-batch";
import { bakeRoomDetail } from "../mapcity/room-detail-models";
import { MeshSink } from "../mesh-sink";
import { SlicedMesh } from "./sliced-mesh";

export interface GalleryDetailDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  /** The rooms' detail's models once the props files have loaded (ADR-0098). */
  readonly props: () => CityProps | null;
  readonly quality: RenderQuality;
}

/**
 * The goods of Alchemia's shops (ADR-0098, `docs/pomieszczenia/alchemia-gallery.md`): Blender's models on their shelves,
 * in their cases and on their rails, the windows' mannequins, baked into one mesh on the street props' material and drawn
 * with the hall's inside only, as the boxes of goods they stand for were (`AlchemiaView`). Some two thousand models: in
 * the city's furniture block they would be drawn whenever the block is near (from 170 m, Neon Koi's street included), the
 * hall's walls between. Built once the props have loaded, over the frames before it is shown (`prepare`, G-2265), on the
 * phone with their simpler models.
 */
export class GalleryDetailView {
  private seen: CityProps | null = null;
  /** Its mesh, made or under way. */
  private bake: SlicedMesh<MeshSink> | null = null;

  constructor(private readonly deps: GalleryDetailDeps) {}

  private get mesh(): Mesh | null {
    return this.bake?.mesh ?? null;
  }

  /** Its triangles (debug, tests). */
  get triangles(): number {
    return this.mesh ? this.mesh.getTotalIndices() / 3 : 0;
  }

  get shown(): boolean {
    return this.mesh?.isEnabled(false) ?? false;
  }

  /** Shown with the hall's inside; what of it is not built yet, once the props have loaded, is built at once. */
  show(on: boolean): void {
    if (on) this.prepare(() => false);
    if (this.mesh && this.mesh.isEnabled(false) !== on) this.mesh.setEnabled(on);
  }

  /** Bakes it on until `stop()`, asked after each model; nothing before the props have loaded. */
  prepare(stop: () => boolean): void {
    const props = this.deps.props();
    if (!props) return;
    if (props !== this.seen) {
      this.dispose();
      this.seen = props;
      const parts = toWorld([...GALLERY_DETAIL, ...FRONT_SHOP_DETAIL], { x: 0, y: 0, z: 0 }).map((p) => (sink: MeshSink) => bakeRoomDetail(sink, props, p, this.deps.quality));
      this.bake = new SlicedMesh(this.deps.scene, "alchemia-goods", this.deps.materials.get("streetProp"), parts, () => new MeshSink());
    }
    this.bake?.run(stop);
  }

  /** Its mesh, made or under way, goes; `prepare` starts anew. */
  dispose(): void {
    this.bake?.dispose();
    this.bake = null;
    this.seen = null;
  }
}
