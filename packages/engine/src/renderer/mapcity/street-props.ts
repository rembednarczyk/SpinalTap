import type { EntityId, StreetPropItem, Vec3 } from "@seki/core";
import type { Mesh, Scene } from "../../babylon";
import type { RenderQuality } from "../../npr/quality";
import type { ToonMaterials } from "../../npr/toon-material";
import type { CityProps } from "../city-props";
import type { Obstacle } from "./facade-props";
import { barrierBlock } from "./barrier-models";
import { type FixedFurniture, WORLD_FURNITURE } from "./fixed-furniture";
import { type DetailPace, bakeSlice } from "./frame-slice";
import { LampHalos } from "./lamp-halos";
import type { PoolGround } from "./lamp-pool";
import { cellKey } from "./map-index";
import { type WorldProp, toWorld } from "./prop-batch";
import { type PropBakeDeps, type PropBlock, buildFar, continueNear, newBlock } from "./prop-block";
import { standingObstacles } from "./prop-obstacles";
import type { DrawnGround } from "./plants-grown";
import { PropPoles } from "./prop-poles";
import { PROP_BLOCK, PROP_LOD, type PropLod, blockBand } from "./prop-shapes";
import { type Box2, distanceToBox } from "./polygon";
import { isPoleLamp } from "./utility-poles";
import { dogChunksOf } from "./robodogs";
import { mapTilesEntered, tilesLeftCheck } from "@seki/sim/lublin";
import { closeOff } from "./interior-mode";

export interface StreetPropsDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly quality: RenderQuality;
  /** Milliseconds for the bake's share of a frame (tests); `performance.now` by default. */
  readonly now?: () => number;
  /** Which blocks hold furniture for a view, for its barriers (#1349); the city's scenery by default. */
  readonly furniture?: FixedFurniture;
  /** The drawn ground the lamps' pools lie on (G-2101); without it they are level. */
  readonly ground?: PoolGround;
  /** The drawn ground with its pavements, for the fallen leaves (`plants-grown.ts`). */
  readonly drawnGround?: DrawnGround;
}

export interface StreetPropsStats {
  /** Pieces held. */
  readonly pieces: number;
  /** Blocks with pieces. */
  readonly cells: number;
  /** Detailed pieces drawn now, per kind. */
  readonly drawn: Readonly<Record<string, number>>;
  /** Detailed block meshes drawn now (one draw call per pass each). */
  readonly groups: number;
  /** Blocks drawing their far mesh. */
  readonly far: number;
}

/** A block starts baking this far before it comes near (m), so its detail is ready when it does. */
const PREFETCH = 40;

/** A near block draws its detail once that is baked, its far mesh till then. */
const isDetailed = (b: PropBlock): boolean => b.band === "near" && b.baked;

const distance = (eye: Vec3, b: Box2): number => Math.hypot(distanceToBox(eye.x, eye.z, b), Math.max(eye.y - 2, 0));

/**
 * Street furniture of the map city (ADR-0047, ADR-0050) behind the `BabylonRenderer` facade.
 * Pieces fall into 256 m blocks. A block within the detail distance draws all its pieces baked
 * into one mesh (baked when it first comes near, kept after); further away its far mesh of
 * simplified trees, lamps and monuments; beyond that nothing. So the draw calls follow the
 * blocks in view (two or three), not the kinds of furniture in them, which as thin instances per
 * kind cost one draw call per kind in view. The halos of every lamp of the city are one
 * additive mesh.
 *
 * The facade over its parts (ADR-0031): the blocks' meshes are baked by `prop-block`, the CC-BY
 * poles and dogs are `PropPoles`, the halos `LampHalos`, the awnings' obstacles `prop-obstacles`.
 */
export class StreetProps {
  private readonly entities = new Map<EntityId, Set<string>>();
  private readonly blocks = new Map<string, PropBlock>();
  private readonly halos: LampHalos;
  private readonly poles: PropPoles;
  private readonly bake: PropBakeDeps;
  private readonly lod: PropLod;
  private waitingBlocks = 0;
  private readonly now: () => number;
  /** When the last frame updated the blocks (ms, `now`): the frame's length sets its bake's budget. */
  private lastUpdate: number | null = null;
  /** The map tiles in when the blocks last looked (`mapTilesEntered`, ADR-0115 B3c6d3b). */
  private tilesSeen = mapTilesEntered();
  /**
   * Marks for baking again the blocks whose dogs read a chunk whose content is not what they were baked over: a tile
   * left since (ADR-0115 B3c8c, `tilesLeftCheck`, the count of tiles that left as `mapTilesEntered` is of those in), also
   * one back by now; under other tables every block with dogs' chunks.
   */
  private readonly tilesLeft = tilesLeftCheck((kept) => {
    for (const block of this.blocks.values()) if (block.held && block.held.split(",").some((id) => !kept?.(id))) block.dirty = true;
  });

  constructor(private readonly deps: StreetPropsDeps) {
    this.now = deps.now ?? (() => performance.now());
    this.halos = new LampHalos(deps.scene, deps.materials, deps.quality, deps.ground);
    this.lod = PROP_LOD[deps.quality];
    this.poles = new PropPoles(deps.quality);
    this.bake = { ...deps, poles: this.poles };
  }

  has(id: EntityId): boolean {
    return this.entities.has(id);
  }

  ids(): EntityId[] {
    return [...this.entities.keys()];
  }

  get size(): number {
    return this.entities.size;
  }

  spawn(id: EntityId, items: readonly StreetPropItem[], at: Vec3): void {
    this.despawn(id);
    const keys = new Set<string>();
    const byBlock = new Map<string, WorldProp[]>();
    for (const w of toWorld(items, at, this.deps.materials.cityLook.dusk && this.deps.materials.cityLook.neons)) {
      const p = isPoleLamp(w) ? { ...w, pole: true } : w;
      // The map's barriers (ADR-0077) go with the furniture's blocks. The scenery comes in rings, in the
      // order the player travels (ADR-0115), so which blocks hold furniture is the city's, read per chunk:
      // a piece lands in the same block whichever way the player came (#1349).
      const k = p.prop === "barrier" ? barrierBlock(p.x, p.z, PROP_BLOCK, (key) => this.furnished(key, id, items)) : cellKey(p.x, p.z, PROP_BLOCK);
      const list = byBlock.get(k);
      if (list) list.push(p);
      else byBlock.set(k, [p]);
    }
    for (const [k, list] of byBlock) {
      const block = this.blockOf(k);
      block.pieces.set(id, list);
      block.dirty = true;
      keys.add(k);
    }
    this.entities.set(id, keys);
  }

  /** The props file has loaded (ADR-0063): the detailed blocks and the halos are made again with its poles and dogs. */
  setProps(props: CityProps): void {
    this.poles.setProps(props);
    this.forgetNear();
    for (const b of this.blocks.values()) {
      // The far poles too, enabled again by the next update's band.
      b.far?.dispose(false, false);
      b.far = null;
      buildFar(this.bake, b);
    }
    this.halos.build(this.blocks, this.poles);
  }

  /**
   * The blocks' detailed meshes go, baked again for those the camera comes near; the pieces and the far meshes stay.
   * A block keeps its detail once baked till it changes or leaves, and a clear (new game, load) that keeps the
   * furniture (G-1121) would keep the detail of every block the title and the game before ever came near.
   */
  forgetNear(): void {
    for (const b of this.blocks.values()) {
      b.near?.dispose(false, false);
      b.near = null;
      b.baked = false;
      b.job = null;
      b.layout = null;
      b.lod = null;
    }
  }

  /** Furniture standing up within `r` of (x, z), for the awnings of the facades (ADR-0058). */
  obstacles(x: number, z: number, r: number): Obstacle[] {
    return standingObstacles(this.blocks, this.poles, x, z, r);
  }

  despawn(id: EntityId): void {
    const keys = this.entities.get(id);
    if (!keys) return;
    this.entities.delete(id);
    for (const k of keys) {
      const block = this.blocks.get(k);
      if (!block) continue;
      block.pieces.delete(id);
      block.dirty = true;
    }
  }

  /**
   * Rebuilds the far meshes of changed blocks and the halos; forgets their detailed meshes. A map tile that came in
   * (ADR-0115 B3c6d3b; Observer, GoF, by the tiles' count) changes a block whose gateways' dogs read its chunks: it
   * is built again with them, and so is one whose dogs read a chunk of a tile that left.
   */
  flush(): boolean {
    let changed = false;
    this.tilesLeft();
    const tiles = mapTilesEntered();
    if (tiles !== this.tilesSeen) {
      this.tilesSeen = tiles;
      for (const block of this.blocks.values()) if (block.held !== dogChunksOf(block.bounds)) block.dirty = true;
    }
    for (const [key, block] of this.blocks) {
      if (!block.dirty) continue;
      changed = true;
      block.dirty = false;
      block.held = dogChunksOf(block.bounds);
      block.far?.dispose(false, false);
      block.near?.dispose(false, false);
      block.far = block.near = null;
      block.baked = false;
      block.job = null;
      block.lod = null;
      block.band = "off";
      if (block.pieces.size === 0) this.blocks.delete(key);
      else buildFar(this.bake, block);
    }
    if (changed) this.halos.build(this.blocks, this.poles);
    return changed;
  }

  /**
   * Bands of the blocks from the camera, the detailed meshes they need, the halos' look. `pace`: what a frame bakes of the
   * blocks due, every one in a game stepped by hand, else the game's slice or the loading screen's.
   */
  update(eye: Vec3, pace: DetailPace = "play"): void {
    const now = this.now();
    const frame = this.lastUpdate === null ? 0 : now - this.lastUpdate;
    this.lastUpdate = now;
    this.halos.setFog(this.deps.materials.currentRig.fogDensity);
    const due: { block: PropBlock; d: number; near: boolean }[] = [];
    for (const block of this.blocks.values()) {
      const d = distance(eye, block.bounds);
      block.band = blockBand(d, this.lod, block.band);
      if (!block.baked && (block.band === "near" || d < this.lod.medium + PREFETCH)) due.push({ block, d, near: block.band === "near" });
    }
    this.bakeDue(due, (near) => bakeSlice(pace, near, frame));
    let waiting = 0;
    for (const block of this.blocks.values()) {
      if (block.band === "near" && !block.baked) waiting += 1;
      const detailed = isDetailed(block);
      block.near?.setEnabled(detailed);
      // In play the tiles fade into their levels; in a game stepped by hand and behind the loading screen they are there.
      if (detailed) block.lod?.show(eye, pace === "play" ? frame / 1000 : 0);
      // The far mesh stands in for a near block until its detail is baked.
      block.far?.setEnabled(block.band === "far" || (block.band === "near" && !block.baked));
    }
    this.halos.show(eye);
    this.waitingBlocks = waiting;
  }

  /**
   * The blocks as the camera at `eye` would have baked them from scratch (G-1599, `MapCity.forgetDetail`): the detailed
   * meshes of those it would not bake go, those kept draw their tiles coarse till the next update reads the camera, and
   * no block is near or far by the margin of one that was.
   */
  forgetDetail(eye: Vec3): void {
    for (const block of this.blocks.values()) {
      block.band = "off";
      block.lod?.show({ x: Infinity, z: Infinity });
      if (distance(eye, block.bounds) < this.lod.medium + PREFETCH) continue;
      block.near?.dispose(false, false);
      block.near = null;
      block.baked = false;
      block.job = null;
      block.layout = null;
      block.lod = null;
    }
  }

  /** The interior mode (ADR-0082 §3.8): the blocks clear of `keep` off till the next update. */
  closeOff(keep: Box2): void {
    closeOff([...this.blocks.values()].map((b) => ({ bounds: b.bounds, meshes: [b.near, b.far] })), keep);
  }

  /**
   * Bakes on the blocks due for their detail, the near ones first and the nearest first, for
   * `budget` ms of the frame: at least a part of the first (or its mesh), so a slow frame still gets on; with none, nothing.
   */
  private bakeDue(due: { block: PropBlock; d: number; near: boolean }[], budget: (near: boolean) => number): void {
    if (due.length === 0) return;
    due.sort((a, b) => (a.near === b.near ? a.d - b.d : a.near ? -1 : 1));
    const start = this.now();
    for (const [i, { block, near }] of due.entries()) {
      const ms = budget(near);
      const stop = () => this.now() - start >= ms;
      if (ms === 0 || (i > 0 && stop())) return;
      if (!continueNear(this.bake, block, stop)) return;
    }
  }

  /** Blocks near the camera still waiting for their detailed mesh. */
  get waiting(): number {
    return this.waitingBlocks;
  }

  /** Night 0 .. day 1 (ADR-0017): lamps' glass and the neon dim by day, the halos go out. */
  setDaylight(daylight: number): void {
    const day = Math.max(0, Math.min(1, daylight));
    this.deps.materials.get("streetProp").setFloat("selfLit", 1 - 0.4 * day);
    this.halos.setDaylight(day);
  }

  /** Counted when asked (debug, tests), not in every frame: the pieces drawn in detail are those of the detailed blocks (ADR-0079). */
  get stats(): StreetPropsStats {
    const drawn: Record<string, number> = {};
    let pieces = 0;
    let groups = 0;
    let far = 0;
    for (const b of this.blocks.values()) {
      for (const l of b.pieces.values()) pieces += l.length;
      if (b.near?.isEnabled()) groups++;
      if (b.far?.isEnabled()) far++;
      if (isDetailed(b)) for (const l of b.pieces.values()) for (const p of l) drawn[p.prop] = (drawn[p.prop] ?? 0) + 1;
    }
    return { pieces, cells: this.blocks.size, drawn, groups, far };
  }

  /** Every mesh built (debug and tests). */
  get meshes(): Mesh[] {
    const out: Mesh[] = [];
    for (const b of this.blocks.values()) for (const m of [b.near, b.far]) if (m) out.push(m);
    const halo = this.halos.mesh;
    if (halo) out.push(halo);
    return out;
  }

  /** Does the block at `key` hold furniture, not barriers alone, for view `id`: by the city's scenery, else by the blocks held? */
  private furnished(key: string, id: EntityId, items: readonly StreetPropItem[]): boolean {
    const fixed = (this.deps.furniture ?? WORLD_FURNITURE).furnished(key, id, items);
    if (fixed !== null) return fixed;
    const b = this.blocks.get(key);
    if (!b) return false;
    for (const list of b.pieces.values()) if (list.some((p) => p.prop !== "barrier")) return true;
    return false;
  }

  private blockOf(key: string): PropBlock {
    let b = this.blocks.get(key);
    if (!b) {
      b = newBlock(key);
      this.blocks.set(key, b);
    }
    return b;
  }
}
