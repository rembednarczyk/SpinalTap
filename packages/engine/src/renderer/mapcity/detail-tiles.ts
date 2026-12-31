import type { Mesh } from "../../babylon";
import type { RenderQuality } from "../../npr/quality";
import { barrierLayout } from "@seki/core";
import { type MeshSink, MeshSink as Sink } from "../mesh-sink";
import { barrierModel } from "./barrier-models";
import { type DrawnGround, bakeLitter, coarseShrub, dropsLeaves } from "./plants-grown";
import type { WorldProp } from "./prop-batch";
import { farGrownOf, tree } from "./prop-green";
import { chainModel, farModel, nearModel } from "./prop-models";
import type { BakePart, Placement } from "./sliced-bake";
import { grownOf } from "./prop-shapes";
import { TileFade, indicesOf } from "./tile-fade";
import { MID_LEAVES } from "./tree-plan";

/**
 * The near blocks' heaviest pieces in tiles with two levels of detail (discrete LOD by distance,
 * Luebke et al., "Level of Detail for 3D Graphics", 2002). A block's detailed mesh covers 256 m and
 * is drawn whole while the camera is within 170 m of it, so every leafy tree (6 to 9 thousand
 * triangles) and every bollard with its chain of links (some 460) was drawn at full detail up to
 * 400 m away: 8.5 million triangles a frame over the two geometry passes on Krakowskie (21.11), and
 * frames of 5 s under SwiftShader. A tile of `DETAIL_TILE` metres is drawn in full while the camera
 * is within `DETAIL_REACH` of its centre, else coarser: the trees with fewer, bigger leaves (the
 * crowns keep their outline and colour, leaf cards merged as in SpeedTree's LODs; species and style
 * stay), the bollards as on the phones (a coarser post, the chain two crossed strips).
 * The generator's shrubs and hedges (ADR-0143 P3g) go to a core with a few big leaves; the leaves under the trees go.
 *
 * All levels of every tile (the generator's trees have a third, past `FAR_REACH`) are baked into the block's one mesh, and the level is picked by the
 * index buffer (as terrain LODs switch index buffers over shared vertices): the block's triangles
 * are its own pieces' and, per tile, the full, the coarse or the far range. So the block stays one draw
 * call (ADR-0050). The phones (quality `low`) keep their coarse bollards as they were; their trees
 * tile too, the phone tree in full and the far tree (a trunk and one crown, 30 triangles) coarse:
 * whole, each of the phone's 226 to 438 triangles stood up to the block's far edge, and the crown
 * rule's trees round W-3 (T-354) took its hall past the phone's budget.
 */
export const DETAIL_TILE = 64;
export const DETAIL_REACH = 110;
/** From here on the generator's trees are drawn from afar (`farGrownTree`): a coarse one, 2.5 thousand triangles, is 5 cm to a pixel there. */
export const FAR_REACH = 170;
/** Further than the reach by this before a tile drawn in full goes coarse again (m). */
const HYSTERESIS = 10;

/** A near block's piece baked in a detail tile. */
export const inDetailTile = (p: WorldProp, quality: RenderQuality): boolean => p.prop === "tree" || (quality !== "low" && (p.prop === "bollard" || isGrownGreen(p)));
/** The generator's shrubs and hedges (`plants-grown.ts`): two thousand triangles a shrub and five hundred a metre of hedge. */
const isGrownGreen = (p: WorldProp): boolean => p.shape > 0 && (p.prop === "shrubs" || (p.prop === "barrier" && barrierLayout(p.variant ?? 0).kind === "hedge"));
/** A model built once, when it is first asked for: of a piece of its own size or place, held no longer than the bake. */
const once = (build: () => MeshSink): (() => MeshSink) => {
  let m: MeshSink | undefined;
  return () => (m ??= build());
};
const coarseShrubs = new Map<number, MeshSink>();
const coarseShrubOf = (which: number): MeshSink => {
  let m = coarseShrubs.get(which);
  if (!m) coarseShrubs.set(which, (m = coarseShrub(which)));
  return m;
};
/** Nowhere: where a model stands that is laid in the world as it is. */
const WORLD: WorldProp = { prop: "tree", x: 0, y: 0, z: 0, yaw: 0, shape: 0, scale: 1 };

const mids = new Map<number, MeshSink>();
/** The tree of `shape` at the tiles' coarser detail (the game's original trees are cheap as they are). */
export const midTree = (shape: number): MeshSink => {
  let m = mids.get(shape);
  if (!m) mids.set(shape, (m = tree(shape, grownOf(shape) !== null ? { ...MID_LEAVES, lit: true } : MID_LEAVES)));
  return m;
};

/** A piece's models in full (`coarse` false) or at the tiles' coarser detail. */
const tilePiece = (p: WorldProp, quality: RenderQuality, coarse: boolean, ground?: DrawnGround): Placement[] => {
  if (p.prop === "barrier") return [{ model: once(() => barrierModel(p.variant ?? 0, quality, true, coarse)), at: { ...p, scale: 1 } }];
  if (p.prop === "shrubs") return [{ model: () => (coarse ? coarseShrubOf(p.shape - 1) : nearModel(p.prop, p.shape, quality)), at: p }];
  if (p.prop === "tree") {
    const tree = { model: () => (coarse ? (quality === "low" ? farModel("tree", p.shape)! : midTree(p.shape)) : nearModel(p.prop, p.shape, quality)), at: p };
    // The leaves under it close by only: past the tile's reach they are specks.
    return ground && !coarse && quality !== "low" && dropsLeaves(p) ? [tree, { model: once(() => litterOf(p, ground)), at: WORLD }] : [tree];
  }
  const q = coarse ? "low" : quality;
  return [{ model: () => nearModel(p.prop, p.shape, q), at: p }, ...(p.chains ?? []).map((c) => ({ model: () => chainModel(c.end, q), at: { ...p, yaw: c.yaw } }))];
};
const litterOf = (p: WorldProp, ground: DrawnGround): MeshSink => {
  const sink = new Sink();
  bakeLitter(sink, p, ground);
  return sink;
};

/** A tile of a block's mesh: its centre and its full and coarse ranges of the baked indices. */
export interface DetailTile {
  readonly x: number;
  readonly z: number;
  readonly full: readonly [number, number];
  readonly coarse: readonly [number, number];
  /** Past `FAR_REACH`: the coarse range without the generator's trees and their far models after it. */
  readonly far: readonly [number, number];
}

/**
 * What the tiles add after the block's own parts: per tile its pieces' models in full, then coarse, the
 * generator's trees before the rest, then those trees from afar (`placements`): so the coarse level and the far one are each one range.
 * `parts` build those models, one a part, so a frame does not build them all.
 */
export class TileLayout {
  readonly placements: Placement[] = [];
  readonly parts: BakePart[] = [];
  private readonly groups: { readonly x: number; readonly z: number; readonly full: readonly Placement[]; readonly trees: readonly Placement[]; readonly rest: readonly Placement[]; readonly far: readonly Placement[] }[] = [];

  constructor(pieces: readonly WorldProp[], quality: RenderQuality, ground?: DrawnGround) {
    const groups = new Map<string, WorldProp[]>();
    for (const p of pieces) {
      if (!inDetailTile(p, quality)) continue;
      const key = `${Math.floor(p.x / DETAIL_TILE)}_${Math.floor(p.z / DETAIL_TILE)}`;
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    for (const key of [...groups.keys()].sort()) {
      const list = groups.get(key)!;
      const [tx, tz] = key.split("_").map(Number) as [number, number];
      const at = (of: readonly WorldProp[], coarse: boolean) => of.flatMap((p) => tilePiece(p, quality, coarse, ground));
      const grown = (p: WorldProp): boolean => quality !== "low" && p.prop === "tree" && grownOf(p.shape) !== null;
      const [trees, rest] = [list.filter(grown), list.filter((p) => !grown(p))];
      const far = trees.map((p) => ({ model: () => farGrownOf(p.shape)!, at: p }));
      const group = { x: (tx + 0.5) * DETAIL_TILE, z: (tz + 0.5) * DETAIL_TILE, full: at(list, false), trees: at(trees, true), rest: at(rest, true), far };
      this.groups.push(group);
      this.placements.push(...group.full, ...group.trees, ...group.rest, ...group.far);
    }
    this.parts = this.placements.map(({ model }) => () => void model());
  }

  /** The tiles' ranges of the baked indices, the block's own pieces' being the first `own`. */
  tiles(own: number): DetailTile[] {
    let end = own;
    const range = (list: readonly Placement[]): [number, number] => [end, (end = list.reduce((n, { model }) => n + model().indices.length, end))];
    return this.groups.map(({ x, z, full, trees, rest, far }) => {
      const [whole, thin, both, away] = [range(full), range(trees), range(rest), range(far)];
      return { x, z, full: whole, coarse: [thin[0], both[1]], far: [both[0], away[1]] };
    });
  }
}

/** Further apart than this two looks of the camera are a jump (m), and the tiles change at once. */
const JUMP = 25;

/**
 * A block mesh's level per tile: its index buffer made of the block's own triangles and each tile's
 * full, coarse or far range, set again only when a tile changes its level; in play by a fade (`tile-fade.ts`).
 */
export class TileLod {
  /** A tile's level: 0 in full, 1 coarse, 2 from afar. */
  private readonly level: number[];
  private set = false;
  private readonly fade: TileFade;
  private last: { readonly x: number; readonly z: number } | null = null;

  constructor(
    private readonly mesh: Mesh,
    private readonly indices: Uint16Array | Uint32Array,
    /** Where the block's own pieces' indices end. */
    private readonly own: number,
    private readonly tiles: readonly DetailTile[],
  ) {
    this.level = tiles.map(() => 2);
    this.fade = new TileFade(mesh, indices);
  }

  /**
   * The levels for the camera at `eye`, `dt` s after the last look: a tile fades into its new level; without `dt`, or after
   * a jump of the camera, at once. True when a level changed.
   */
  show(eye: { readonly x: number; readonly z: number }, dt = 0): boolean {
    const smooth = dt > 0 && this.set && this.last !== null && Math.hypot(eye.x - this.last.x, eye.z - this.last.z) < JUMP;
    this.last = { x: eye.x, z: eye.z };
    if (smooth) this.fade.update(dt);
    else this.fade.end();
    // One change at a time: what falls due meanwhile waits for its end.
    if (this.fade.running) return false;
    const was = [...this.level];
    let changed = !this.set;
    this.tiles.forEach((t, i) => {
      const d = Math.hypot(t.x - eye.x, t.z - eye.z);
      const now = this.level[i]!;
      const level = d < DETAIL_REACH + (now === 0 ? HYSTERESIS : 0) ? 0 : d < FAR_REACH + (now <= 1 ? HYSTERESIS : 0) ? 1 : 2;
      if (level !== now) changed = true;
      this.level[i] = level;
    });
    if (!changed) return false;
    this.set = true;
    if (smooth) {
      const turned = this.tiles.flatMap((_, i) => (was[i] === this.level[i] ? [] : [i]));
      this.fade.start(turned.map((i) => this.range(i, was[i]!)), turned.map((i) => this.range(i, this.level[i]!)), () => this.draw());
    } else this.draw();
    return true;
  }

  private range(tile: number, level: number): readonly [number, number] {
    const t = this.tiles[tile]!;
    return [t.full, t.coarse, t.far][level]!;
  }

  private draw(): void {
    this.mesh.setIndices(indicesOf(this.indices, [[0, this.own], ...this.tiles.map((_, i) => this.range(i, this.level[i]!))]), this.mesh.getTotalVertices());
  }

  /** Tiles drawn in full now (debug and tests). */
  get fullTiles(): number {
    return this.level.filter((l) => l === 0).length;
  }
}
