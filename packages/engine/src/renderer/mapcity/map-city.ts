import type { EntityId, Vec3, ViewDescriptor } from "@seki/core";
import type { BaseTexture, Mesh, Scene, ShaderMaterial } from "../../babylon";
import type { MoonShadow } from "../../npr/moon-shadow";
import type { RenderQuality } from "../../npr/quality";
import type { ToonMaterials } from "../../npr/toon-material";
import type { CityProps } from "../city-props";
import { SPAN_MAX } from "./canyon-plan";
import { CellBuilder } from "./cell-builder";
import { CellQueue } from "./cell-queue";
import { lightCity } from "./city-neon";
import { SiteTexts, siteBoardSpots } from "./construction/site-signs";
import { FaraHoloState, faraHoloSpot } from "./fara-holo-signs";
import { type MapLod, forgetNear, streamCells } from "./cell-stream";
import type { DetailPace } from "./frame-slice";
import { landmarkAt } from "./landmarks";
import { type CellLod, MapCells, cellMeshes } from "./map-cells";
import { closeOff } from "./interior-mode";
import { type MapCityStats, mapCityMeshes, mapCityStats } from "./map-city-stats";
import { MapEntries } from "./map-entries";
import { MapFurniture } from "./map-furniture";
import { SceneLamps } from "./scene-lamps";
import { cellKey, grow } from "./map-index";
import { MapLook } from "./map-look";
import { NameRows } from "./name-rows";
import { buildTerrainTiles, dropTerrainTile, terrainTilePieces } from "./terrain-tiles";
import { type Box2, type P2, boundsOf, centroid, cleanRing } from "./polygon";

export type { CellLod } from "./map-cells";
export type { MapLod } from "./cell-stream";
export type { MapCityStats } from "./map-city-stats";

/** Views drawn by the map city (ADR-0042, ADR-0044). */
export type MapView = Extract<ViewDescriptor, { kind: "building" | "terrain" | "ground" | "street-props" | "road-marking" }>;

export const isMapView = (v: ViewDescriptor): v is MapView => v.kind === "building" || v.kind === "terrain" || v.kind === "ground" || v.kind === "street-props" || v.kind === "road-marking";

export const MAP_LOD: Readonly<Record<RenderQuality, MapLod>> = {
  high: { near: 170, far: 1400, ground: 650, signs: 500 },
  medium: { near: 130, far: 900, ground: 480, signs: 380 },
  low: { near: 80, far: 550, ground: 320, signs: 240 },
};

export interface MapCityDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow | null;
  readonly quality: RenderQuality;
  /** Replaces the drawn sign atlases (tests without a canvas). */
  readonly signAtlas?: BaseTexture;
  /** The building sites' board texts the app hands the renderer (ADR-0087 stage 2); none without. */
  readonly siteTexts?: SiteTexts;
  /** The fara's hologram on or off (ADR-0108); on without. */
  readonly faraHolo?: FaraHoloState;
  /** Milliseconds for the cells' slice of a frame (tests); `performance.now` by default. */
  readonly now?: () => number;
}

const toRing = (outline: readonly { x: number; z: number }[], at: Vec3): P2[] => cleanRing(outline.map((p) => ({ x: p.x + at.x, z: p.z + at.z })));

/**
 * The city from map data (ADR-0044) behind the `BabylonRenderer` facade: buildings, terrain and
 * ground surfaces batched per 128 m cell. Each cell has a far mesh (one block per building), a
 * near mesh with the full facades built on demand, one sign mesh and one ground mesh (plus
 * water); terrain is one mesh per map tile. `update` picks the level per cell from the camera.
 *
 * A facade over its parts: `MapEntries` (the data and the queries on it), `MapCells` (the cells
 * and their rebuild marks), `CellBuilder` (the meshes), `streamCells` (levels of detail),
 * `MapLook` (signs, water, skyline, daylight) and `MapFurniture` (street and facade props).
 */
export class MapCity {
  private readonly entries = new MapEntries();
  private readonly grid = new MapCells(this.entries);
  private readonly cells = this.grid.all;
  /** Which names take the names atlas's rows: the nearest to the player's cell (#1349). */
  private readonly names = new NameRows(this.entries);
  /** Buildings came or went since the names were last chosen. */
  private namesStale = false;
  private readonly look: MapLook;
  private readonly builder: CellBuilder;
  /** The street furniture (ADR-0047); the slot lets go of its detail on a clear (`MapCitySlot.park`, G-1121). */
  readonly furniture: MapFurniture;
  /** The scenes' lights in their models' fittings, near their places (ADR-0102 point 5). */
  private readonly lamps: SceneLamps;
  private readonly lod: MapLod;
  private terrainsDirty = false;
  /** Cells near the eye still waiting for their detailed buildings after the last update. */
  private waitingNear = 0;
  /**
   * How the near cells' detail and the street furniture are built (`RendererLoading.pace`). In a game stepped by hand
   * (tests that `freeze` and `step`) whole in the next update, as the queue does in `flush`: in slices, a teleport's shot
   * under SwiftShader (a frame some 2 s) waited 7-9 frames on them, two cells a frame (ADR-0134 stage 1's night shot).
   */
  pace: DetailPace = "play";
  /** The building sites' board texts and the version of them the cells were built with. */
  private readonly siteTexts: SiteTexts;
  private textsSeen = 0;
  /** The fara's hologram's state and the version of it the cells were built with. */
  private readonly faraHolo: FaraHoloState;
  private faraSeen = 0;
  /** Whether a fixed camera moved and the cells it came to reach still come in slices (G-1538). */
  private readonly fixed = new FixedEye();
  /** The furniture views' boxes: the facades by them build again when they go, as when they came (ADR-0058). */
  private readonly furnitureBoxes = new Map<EntityId, Box2>();
  /** The cells due to build again, all at once or nearest first in a frame's slice (ADR-0115 commit 5). */
  private readonly queue: CellQueue;
  /**
   * The next update forgets the detail another camera had built (G-1599): the near meshes and the detail its camera
   * does not want, as the city built from scratch round it would have none (`forgetNear`, `StreetProps.forgetDetail`).
   */
  forgetDetail = false;

  constructor(private readonly deps: MapCityDeps) {
    this.look = new MapLook(deps);
    const texts = deps.siteTexts ?? new SiteTexts();
    this.siteTexts = texts;
    const holo = deps.faraHolo ?? new FaraHoloState();
    this.faraHolo = holo;
    this.builder = new CellBuilder({ ...deps, lite: deps.quality === "low", entries: this.entries, signs: this.look.signs, water: this.look.water, siteTexts: () => texts.texts, fara: () => holo, allowsName: (n) => this.names.allows(n) });
    this.furniture = new MapFurniture({ scene: deps.scene, materials: deps.materials, quality: deps.quality, ground: this.entries.poolGround, drawnGround: this.entries.drawnGround });
    this.lamps = new SceneLamps(deps.materials);
    this.lod = MAP_LOD[deps.quality];
    this.queue = new CellQueue({ cells: this.cells, builder: this.builder, names: this.names, now: deps.now ?? (() => performance.now()) });
    deps.materials.neon.solids = (...box) => this.entries.solidsIn(...box);
    deps.materials.neon.heightAt = (x, z) => this.entries.heightAt(x, z);
    const terrain = deps.materials.get("mapTerrain");
    // Terrain gives way in depth to the surfaces laid on it, at any distance.
    terrain.zOffset = 2;
    terrain.zOffsetUnits = 4;
  }

  has(id: EntityId): boolean {
    const e = this.entries;
    return e.buildings.has(id) || e.grounds.has(id) || e.terrains.has(id) || (this.furniture.current?.has(id) ?? false);
  }

  ids(): EntityId[] {
    const e = this.entries;
    return [...e.buildings.keys(), ...e.grounds.keys(), ...e.terrains.keys(), ...(this.furniture.current?.ids() ?? [])];
  }

  get size(): number {
    const e = this.entries;
    return e.buildings.size + e.grounds.size + e.terrains.size + (this.furniture.current?.size ?? 0);
  }

  spawn(id: EntityId, view: MapView, at: Vec3): void {
    this.despawn(id);
    if (view.kind === "street-props") {
      this.furniture.get().spawn(id, view.items, at);
      if (view.items.length === 0) return;
      const box = boundsOf(view.items.map((p) => ({ x: p.x + at.x, z: p.z + at.z })));
      this.furnitureBoxes.set(id, box);
      // The awnings keep clear of the furniture (ADR-0058): the facades by it are rebuilt.
      if (this.furniture.facadeProps) this.grid.touchNear(box);
      return;
    }
    if (view.kind === "terrain") {
      const g = view.grid;
      const bounds = { minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell };
      this.entries.terrains.set(id, { grid: g, open: view.open, bounds, mesh: null });
      this.terrainsDirty = true;
      this.grid.touch(bounds);
      return;
    }
    if (view.kind === "road-marking") {
      const line = view.line.map((p) => ({ x: p.x + at.x, z: p.z + at.z }));
      if (line.length < 2) return;
      const bounds = boundsOf(line);
      const cell = cellKey((bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2);
      this.entries.addGround(id, { surface: "road", marking: view.marking, ring: line, y: at.y, bounds, cell });
      this.grid.cellOf(cell).grounds.add(id);
      this.grid.touch(bounds);
      return;
    }
    const ring = toRing(view.outline, at);
    if (ring.length < 3) return;
    const bounds = boundsOf(ring);
    const c = centroid(ring);
    const cell = cellKey(c.x, c.z);
    if (view.kind === "building") {
      this.entries.addBuilding(id, { ring, view, at: { x: at.x, y: at.y, z: at.z }, base: at.y, bounds, cell, landmark: landmarkAt(at.x, at.z, view.outline.length) });
      this.grid.cellOf(cell).buildings.add(id);
      this.grid.touchUnder(ring, view);
      this.namesStale = true;
    } else {
      this.entries.addGround(id, { surface: view.surface, ring, y: at.y, bounds, cell, ...(view.deck ? { deck: view.deck } : {}), ...(view.zebra ? { zebra: toRing(view.zebra, at) } : {}) });
      this.grid.cellOf(cell).grounds.add(id);
    }
    if (view.kind === "building") this.deps.materials.neon.touch(bounds);
    // Neighbours' firewalls and kerbs depend on this one, and the spans across the street (ADR-0051).
    this.grid.touch(grow(bounds, view.kind === "building" ? SPAN_MAX : 1));
  }

  despawn(id: EntityId): void {
    const street = this.furniture.current;
    if (street?.has(id)) {
      street.despawn(id);
      // And again when it goes (ADR-0115 point 5): the awnings reach where it stood.
      const box = this.furnitureBoxes.get(id);
      this.furnitureBoxes.delete(id);
      if (box && this.furniture.facadeProps) this.grid.touchNear(box);
      return;
    }
    const t = this.entries.terrains.get(id);
    if (t) {
      this.entries.terrains.delete(id);
      dropTerrainTile(this.entries.terrains, t);
      this.terrainsDirty = true;
      this.grid.touch(t.bounds);
      return;
    }
    const b = this.entries.buildings.get(id);
    const e = b ?? this.entries.grounds.get(id);
    if (!e) return;
    if (b) this.grid.touchUnder(b.ring, b.view);
    if (b) this.namesStale = true;
    if (b) this.deps.materials.neon.touch(b.bounds);
    this.entries.remove(id);
    const cell = this.cells.get(e.cell);
    cell?.buildings.delete(id);
    cell?.grounds.delete(id);
    this.grid.touch(grow(e.bounds, 1));
  }

  clear(): void {
    for (const id of this.ids()) this.despawn(id);
    this.flush();
  }

  /** Whether a map building's roof is above (x, y, z): a gate's passage, the footbridge, a room under the floors. */
  roofOver(x: number, y: number, z: number): boolean {
    return this.entries.roofOver(x, y, z);
  }

  /** Ground height at (x, z) from the terrain of the chunk there, or null outside every terrain. */
  /** The signs' material: the metro platforms' letters are drawn on it too (ADR-0071 stage 4). */
  get signMaterial(): ShaderMaterial {
    return this.look.signs.material;
  }

  heightAt(x: number, z: number): number | null {
    return this.entries.heightAt(x, z);
  }

  /** How far the picture lifts feet at (x, y, z) above the terrain: `surfaceLiftAt`. */
  surfaceLift(x: number, y: number, z: number): number {
    return this.entries.surfaceLift(x, y, z);
  }

  /**
   * Rebuilds what changed: terrain meshes and the cells' far, sign and ground meshes. With a `slice`
   * (ms, `frameSlice`) and the place to start `from` (the player, the rider's destination platform),
   * the cells nearest it first, till the slice is spent but at least one, and the rest in the next
   * frames (ADR-0115 commit 5); without, every cell (a reset, a game stepped by hand, the reference
   * frame, tests). With a `reach` (m, the loading screen, ADR-0115 B1), every cell within it of
   * `from` and none beyond: those wait for the slices of the game's frames. With both, once `from`
   * moves (a fixed camera that moves, G-1538), those within it nearest first in the slice till they
   * are built. The picture once the queue is through is the same.
   */
  flush(slice = Infinity, from: P2 | null = null, reach = Infinity): boolean {
    let changed = this.furniture.current?.flush() ?? false;
    // The sites' board texts changed (another language, ADR-0087 stage 2): the cells with boards build their signs again.
    if (this.siteTexts.version !== this.textsSeen) {
      this.textsSeen = this.siteTexts.version;
      for (const b of siteBoardSpots()) this.grid.touch(b);
    }
    // The fara's hologram went off or on (ADR-0108): its cell builds its signs again, with or without the panes.
    if (this.faraHolo.version !== this.faraSeen) {
      this.faraSeen = this.faraHolo.version;
      this.grid.touch(faraHoloSpot());
    }
    if (this.terrainsDirty) {
      this.terrainsDirty = false;
      changed = true;
      buildTerrainTiles(this.entries.terrains, (tile, grids) => this.builder.terrain(tile, grids));
    }
    if (this.namesStale) {
      this.namesStale = false;
      if (this.names.refresh()) this.names.mark(this.cells.values());
    }
    const moved = this.fixed.moved(slice, from, reach);
    const due = [...this.cells].filter(([, cell]) => cell.dirty || cell.signsDirty);
    if (due.length === 0) {
      this.queue.all(due);
      return changed;
    }
    // Before the first update no names are chosen yet and there is no player to start from: everything at once.
    const sliced = Number.isFinite(slice) && from !== null && this.names.focused;
    // Behind the loading screen a frame with only the cells beyond the reach due builds nothing.
    if (from && Number.isFinite(reach)) {
      // A fixed camera slices only once it moves (G-1538): one that stands builds its cells at once, as a slice takes
      // the signs of those waiting whose names the camera no longer chooses. The frame after the move slices too: its
      // update marks the cells the camera came to reach after this flush.
      const moving = sliced && this.fixed.sliding;
      const built = this.queue.within(due, from, reach, moving ? slice : Infinity);
      this.fixed.sliding = moving && (moved || this.queue.pending > this.queue.later);
      return built || changed;
    }
    if (sliced) this.queue.nearest(due, from, slice);
    else this.queue.all(due);
    return true;
  }

  /**
   * Levels of detail from the camera, the water's ripples and the signs' hum; the interior mode over
   * them (ADR-0082 §3.8): with `keep`, the box round a closed hall the eye is in, the cells, terrains
   * and furniture clear of it and the skyline go off; null puts them back. `focus`: where the light
   * slots are centred (what the camera follows, `light-focus.ts`); `names`: the place the plaques'
   * names are chosen round (`NameRows`), the destination's platform during a metro ride.
   */
  update(dt: number, eye: Vec3, frozen: boolean, keep: Box2 | null = null, focus: Vec3 = eye, names: Vec3 = focus): void {
    this.look.update(dt, frozen);
    if (this.names.focus(names.x, names.z)) this.names.mark(this.cells.values());
    if (this.forgetDetail) {
      this.forgetDetail = false;
      forgetNear(this.cells.values(), eye, this.lod);
      this.furniture.current?.forgetDetail(eye);
    }
    this.waitingNear = streamCells(this.cells.values(), eye, this.lod, (cell) => this.builder.near(cell, this.furniture.facadeProps, (x, z, r) => this.furniture.current?.obstacles(x, z, r) ?? []), this.look.water.reach, this.pace === "whole" ? Infinity : this.pace === "hold" ? 0 : undefined);
    this.furniture.current?.update(eye, this.pace);
    this.lamps.update(eye, keep === null, [focus.x, focus.z]);
    this.look.updateSkyline(dt, eye, frozen);
    // Not while cells its lights hang on are still to be built.
    if (this.queue.pending <= this.queue.later) lightCity(this.deps.materials.neon, this.entries, dt, eye, this.pace === "whole", this.deps.now);
    if (keep !== this.keep) {
      this.keep = keep;
      this.look.setSkylineShown(keep === null);
      if (!keep) for (const [, t] of this.entries.terrains) t.mesh?.setEnabled(true);
    }
    if (!keep) return;
    closeOff([...this.cells.values()].map((c) => ({ bounds: c.bounds, meshes: cellMeshes(c) })), keep);
    closeOff(terrainTilePieces(this.entries.terrains), keep);
    this.furniture.current?.closeOff(keep);
  }

  /** The box round a closed hall the eye is in (ADR-0082 §3.8), null outside. */
  private keep: Box2 | null = null;

  /**
   * Cells, near cells and street props still to build after the last update; none: the city is settled. The cells by what they are now, not by what the last
   * flush left (`CellQueue.pending`): where the player has come to other names, the update after it marks cells to build their signs again, and the wet probe renders after them.
   */
  get waiting(): number {
    let due = 0;
    for (const c of this.cells.values()) if (c.dirty || c.signsDirty) due++;
    return due + this.waitingNear + (this.furniture.current?.waiting ?? 0) + this.deps.materials.neon.waiting;
  }

  /**
   * Of them, those within the reach of the last flush (the loading bar, ADR-0057 and ADR-0115 B1):
   * the cells the loading screen left beyond it for the game do not hold the start.
   */
  get waitingInReach(): number {
    return this.waiting - this.queue.later - this.deps.materials.neon.waiting;
  }

  /** The facade props have loaded (ADR-0058): the near meshes are rebuilt with them. */
  setProps(props: CityProps): void {
    this.look.setProps(props);
    for (const c of this.cells.values()) c.nearDirty = true;
    this.furniture.setProps(props);
  }

  /** Night 0 .. day 1 (ADR-0017): lit windows and shop fronts follow, the neon dims. */
  setDaylight(daylight: number): void {
    this.look.setDaylight(daylight);
    this.deps.materials.neon.night = 1 - Math.max(0, Math.min(1, daylight));
    this.furniture.setDaylight(daylight);
  }

  setReduceFlashes(on: boolean): void {
    this.look.setReduceFlashes(on);
  }

  /** Level of the cell around (x, z) (debug and tests). */
  lodAt(x: number, z: number): CellLod | null {
    return this.grid.lodAt(x, z);
  }

  get stats(): MapCityStats {
    return mapCityStats(this.cells, this.entries, this.furniture.current);
  }

  /** Every mesh the map city has built (debug and tests). */
  get meshes(): Mesh[] {
    return mapCityMeshes(this.cells, this.entries, this.furniture.current);
  }
}

/** Where a fixed camera was at the last flush, and whether the cells it came to reach still come in slices (G-1538). */
class FixedEye {
  private at: P2 | null = null;
  sliding = false;

  /** Whether a fixed camera (a reach and a slice) moved since the last flush; a move starts its slices, anything else ends them. */
  moved(slice: number, from: P2 | null, reach: number): boolean {
    const at = from !== null && Number.isFinite(reach) && Number.isFinite(slice) ? { x: from.x, z: from.z } : null;
    const moved = at !== null && this.at !== null && (at.x !== this.at.x || at.z !== this.at.z);
    this.at = at;
    if (moved) this.sliding = true;
    else if (!at) this.sliding = false;
    return moved;
  }
}
