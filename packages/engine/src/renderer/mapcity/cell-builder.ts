import { ALCHEMIA_CUTS, METRO_CUTS, W3_CUTS, lazy } from "@seki/sim";
import type { Mesh, Scene } from "../../babylon";
import type { MoonShadow } from "../../npr/moon-shadow";
import type { ToonMaterials } from "../../npr/toon-material";
import type { CityProps } from "../city-props";
import { sinkToMesh } from "../dressing";
import { MeshSink } from "../mesh-sink";
import { planPavilionSigns } from "../metro/pavilion-signs";
import { planAlchemiaSigns } from "../alchemia/front-signs";
import { planDeptakSigns } from "../alchemia/deptak-signs";
import { findSpans, planFarCanyon, planNearCanyon } from "./canyon-plan";
import { planCanyonSigns } from "./canyon-signs";
import { quietSpans } from "./lantern-lines";
import { chanceLanterns, planLanternBodies, planLanternGlass } from "./street-lanterns";
import { curtainSpans, planNeonLines } from "./neon-curtain";
import { type FaraLook, planFaraHolo } from "./fara-holo-signs";
import { planKagamiAd } from "./fara-kagami-ad";
import { planVigilCandles } from "./fara-vigil-candles";
import { planFestoons, planNeonEdges } from "./festoon-signs";
import { planBeacons } from "./beacon-signs";
import { planGround } from "./cell-ground";
import { giveCellNeon } from "./cell-neon";
import { planFarSolids, planFrameSigns, planNearFrames, planStreetCases } from "./cell-plan";
import { facadeFrame } from "./facade-frame";
import { planFronts2077 } from "./facade2077/plan-near";
import { overheadOf } from "./facade2077/taken";
import { cullByBox } from "./frustum-box";
import { type ObstacleQuery, type PropSlot, bakeSlots } from "./facade-props";
import { type SiteTextMap, planSiteSigns } from "./construction/site-signs";
import { cutGround } from "./ground-cut";
import { planTerrain } from "./ground-plan";
import { withLandmark } from "./landmarks";
import type { Cell } from "./map-cells";
import type { MapEntries, TerrainEntry } from "./map-entries";
import type { MapSignMaterial } from "./map-signs";
import type { MapWaterMaterial } from "./map-water";
import { MAP_SIGN_KIND, type SignGround } from "./sign-plan";
import { WaterField } from "./water-field";
import { paveScrap } from "./wet-scraps";
import { type Box2, boundsOf } from "./polygon";

/** Where a cell's water lies, x and z (`Cell.waterBox`); null without water. */
export const waterBox = (water: MeshSink): Box2 | null => {
  const p = water.positions;
  return water.empty ? null : boundsOf(Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[3 * i]!, z: p[3 * i + 2]! })));
};

/**
 * The ground dug out under the metro's pavilions (ADR-0071 stage 2), Alchemia's food hall
 * (ADR-0074) and in W-3's hall (ADR-0082 stage 2: its shafts down to the basement, store S's
 * levelled floor, the culvert's mouth): no terrain or paving over their stairs and floors.
 */
/** Read on the first cell built (ADR-0115 B3c5c3b, W6): the pavilions' cuts are dug under the terrain. */
const shafts = lazy(() => [...METRO_CUTS, ...ALCHEMIA_CUTS, ...W3_CUTS].map((c) => c.bounds));

export interface CellBuilderDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow | null;
  /** The phone's lighter plans. */
  readonly lite: boolean;
  readonly entries: MapEntries;
  readonly signs: MapSignMaterial;
  readonly water: MapWaterMaterial;
  /** The building sites' board texts in the player's language (ADR-0087 stage 2), by catalog key. */
  readonly siteTexts: () => SiteTextMap;
  /** What stands over the fara's foundations (ADR-0108): the church's hologram while it is on, Kagami's ad once the scan is sold, the vigil's candles once it is kept. */
  readonly fara: () => FaraLook;
  /** May a plaque take a row of the names atlas for this name (#1349, `NameRows`)? */
  readonly allowsName: (name: string) => boolean;
}

/**
 * Builds the meshes of the map city (ADR-0044) from its entries: a terrain chunk, a cell's far,
 * sign, ground and water meshes, and its near mesh with the full facades.
 */
export class CellBuilder {
  constructor(private readonly deps: CellBuilderDeps) {}

  /** A map tile's terrain, its chunks' grids in one mesh (`terrain-tiles.ts`). */
  terrain(tile: string, grids: readonly TerrainEntry[]): Mesh | null {
    const sink = new MeshSink();
    for (const t of grids) planTerrain(sink, t.grid, t.open);
    cutGround(sink, shafts());
    return sink.empty ? null : this.mesh(`map-terrain-${tile}`, sink, "mapTerrain");
  }

  /** The facade frames and spans of a cell, its far and sign meshes, then its ground and water. */
  cell(cell: Cell): void {
    const { entries } = this.deps;
    const { facades, dusk, neons, rooms } = this.deps.materials.cityLook;
    const ids = [...cell.buildings].sort((a, b) => a - b);
    cell.frames = ids.flatMap((id) => {
      const e = entries.buildings.get(id);
      return e ? [withLandmark(facadeFrame(entries.building(id, e), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt), e.landmark, dusk)] : [];
    });
    const spans = cell.frames.flatMap((f) => findSpans(f, entries.acrossAt));
    cell.spans = facades ? quietSpans(spans) : spans;
    cell.curtains = facades || this.street() ? cell.frames.flatMap((f) => curtainSpans(f, findSpans(f, entries.acrossAt, entries.drawnGround), entries.acrossAt, entries.drawnGround)) : [];
    cell.fronts = facades ? planFronts2077(cell.frames, this.deps.lite, overheadOf(cell.spans, entries.drawnGround)) : null;
    const far = new MeshSink();
    planFarSolids(far, cell.frames, facades, neons, rooms);
    planFarCanyon(far, cell.spans);
    planStreetCases(far, cell.frames, this.street());
    const field = new WaterField(entries, cell.bounds);
    cell.far = far.empty ? null : this.mesh(`map-far-${cell.key}`, far, "facade");
    cell.signs = this.planSigns(cell, field);
    this.ground(cell, field);
    cell.lod = "off";
    cell.signsDirty = false;
    for (const m of [cell.far, cell.signs, cell.ground, cell.water]) m?.setEnabled(false);
  }

  /** Only the cell's signs again, from its frames: the names its plaques may take changed (#1349). */
  signs(cell: Cell): void {
    cell.signsDirty = false;
    cell.signs?.dispose(false, false);
    cell.signs = this.planSigns(cell, new WaterField(this.deps.entries, cell.bounds));
    cell.signs?.setEnabled(false);
  }

  /** The ground under the model street's upright signs (ADR-0143 F3), which hang in the full look alone: with its dusk and its neons' light. */
  private street(): SignGround | null {
    const { dusk, neons } = this.deps.materials.cityLook;
    return dusk && neons ? this.deps.entries.drawnGround : null;
  }

  /** The cell's sign mesh: its buildings' signs and plaques, and every other light planned over its box. */
  private planSigns(cell: Cell, field: WaterField): Mesh | null {
    const { entries, lite } = this.deps;
    const signs = new MeshSink();
    // The rows of the names atlas its plaques take, given back when it is built again or goes (G-916).
    const names: string[] = [];
    const asked: string[] = [];
    const nameSlot = (name: string): number | null => {
      asked.push(name);
      if (!this.deps.allowsName(name)) return null;
      const slot = this.deps.signs.slotFor(name);
      if (slot !== null) names.push(name);
      return slot;
    };
    planFrameSigns(signs, cell.frames, nameSlot, entries.drawnGround, lite);
    cell.names = names;
    cell.asked = asked;
    planCanyonSigns(signs, cell.frames, cell.spans, lite, this.deps.materials.cityLook.facades, cell.curtains, this.street());
    if (this.deps.materials.cityLook.facades) planLanternGlass(signs, cell.spans, cell.bounds, lite, entries.drawnGround);
    // The metro's glass and names (ADR-0071 stage 3) join a cell's signs; the glass is a pavilion's walls, so in any cell.
    planPavilionSigns(signs, cell.bounds, lite);
    // So do the building sites' beacons and boards (ADR-0087 stage 2), the boards in the player's language.
    if (!signs.empty) planSiteSigns(signs, cell.bounds, this.deps.siteTexts(), lite);
    // So does the light of Alchemia's front (ADR-0074 C4): its sign's letters, the holograms, the screens' pictures.
    if (!signs.empty) planAlchemiaSigns(signs, cell.bounds);
    // And the neons of the deptak on Lubartowska on the tenement across from it (ADR-0074 C7).
    if (!signs.empty) planDeptakSigns(signs, cell.bounds);
    // And the hologram of the parish church over its foundations on Plac po Farze, whether the cell has signs or not.
    const fara = this.deps.fara();
    if (fara.lit) planFaraHolo(signs, cell.bounds);
    else if (fara.kagami) planKagamiAd(signs, cell.bounds);
    if (fara.vigil) planVigilCandles(signs, cell.bounds);
    // And the markets' festoons (Plac Zamkowy's from its lamp posts, the night markets' across their aisles) and their canopies' neon strips (24.11).
    planFestoons(signs, cell.bounds);
    planNeonEdges(signs, cell.bounds);
    // And the masts' obstruction lights (Plac Katedralny's tower, 24.11).
    planBeacons(signs, cell.bounds);
    // The full look's own lanterns are in the signs; without its fronts chance's hang in the near mesh.
    giveCellNeon(this.deps.materials, cell, signs, () => (this.deps.materials.cityLook.facades ? [] : chanceLanterns(cell.spans, lite, entries.drawnGround)));
    if (signs.empty) return null;
    // The neon's streaks shine in the puddles of the ground under them (ADR-0084).
    field.bakeOver(signs, (v) => Math.round(signs.uvs2[v * 2 + 1] ?? 0) === MAP_SIGN_KIND.reflection);
    const m = sinkToMesh(this.deps.scene, `map-signs-${cell.key}`, signs, true);
    m.material = this.deps.signs.material;
    return m;
  }

  /** A cell that is gone lights nothing. */
  forgetNeon(key: string): void {
    this.deps.materials.neon.field?.give(key, []);
    this.deps.materials.wet.givePanes(key, []);
  }

  /**
   * Gives back the rows of the names atlas the cell's plaques took (G-916), or only those of the names
   * `which` picks; true when it gave back any.
   */
  releaseNames(cell: Cell, which: (name: string) => boolean = () => true): boolean {
    const kept = cell.names.filter((name) => !which(name));
    if (kept.length === cell.names.length) return false;
    for (const name of cell.names) if (which(name)) this.deps.signs.release(name);
    cell.names = kept;
    return true;
  }

  /** The cell's ground with its water field (ADR-0084), piece by piece, and its water. */
  private ground(cell: Cell, field: WaterField): void {
    const { entries } = this.deps;
    const ground = new MeshSink();
    const water = new MeshSink();
    for (const id of [...cell.grounds].sort((a, b) => a - b)) {
      const from = ground.vertexCount;
      planGround(ground, water, entries, id);
      if (this.deps.materials.cityLook.wet) paveScrap(ground, from, entries.grounds.get(id));
      field.bake(ground, entries.grounds.get(id));
    }
    cutGround(ground, shafts());
    cell.ground = ground.empty ? null : this.mesh(`map-ground-${cell.key}`, ground, "mapGround");
    cell.waterBox = waterBox(water);
    if (!water.empty) {
      const m = sinkToMesh(this.deps.scene, `map-water-${cell.key}`, water, false);
      m.material = this.deps.water.material;
      cell.water = m;
    }
  }

  /** The cell's detailed buildings, with the facade props baked in once they have loaded (ADR-0058). */
  near(cell: Cell, facadeProps: CityProps | null, obstacles: ObstacleQuery): void {
    cell.near?.dispose(false, false);
    cell.near = null;
    cell.nearDirty = false;
    const sink = new MeshSink(cell.fronts?.sink);
    const lite = this.deps.lite;
    const slots: PropSlot[] = [];
    const place = facadeProps ? (s: PropSlot) => slots.push(s) > 0 : undefined;
    const { facades, neons, rooms } = this.deps.materials.cityLook;
    planNearFrames(sink, cell.frames, lite, place, obstacles, cell.fronts?.built, neons, rooms);
    if (facadeProps) bakeSlots(sink, facadeProps, slots, lite);
    planNearCanyon(sink, cell.spans, lite, this.deps.entries.drawnGround, facades);
    if (facades) planLanternBodies(sink, cell.spans, cell.bounds, lite, this.deps.entries.drawnGround);
    planNeonLines(sink, cell.curtains);
    planStreetCases(sink, cell.frames, this.street());
    if (sink.empty) return;
    const m = this.mesh(`map-near-${cell.key}`, sink, "facade");
    m.setEnabled(false);
    cell.near = m;
    // Only the detailed buildings near the camera cast the moon shadow; they never move, so the
    // shadow keeps them between frames while the view stands still.
    this.deps.shadow?.addFixedCaster(m);
  }

  private mesh(name: string, sink: MeshSink, preset: "facade" | "mapGround" | "mapTerrain"): Mesh {
    const m = sinkToMesh(this.deps.scene, name, sink, true);
    m.material = this.deps.materials.get(preset);
    return cullByBox(m);
  }
}
