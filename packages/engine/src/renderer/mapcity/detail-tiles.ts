import type { Mesh } from "../../babylon";
import type { RenderQuality } from "../../npr/quality";
import { barrierLayout } from "@seki/core";
import { type MeshSink, MeshSink as Sink } from "../mesh-sink";
import { barrierModel } from "./barrier-models";
import { type DrawnGround, bakeLitter, coarseShrub, dropsLeaves } from "./plants-grown";
import type { WorldProp } from "./prop-batch";
import { tree } from "./prop-green";
import { chainModel, farModel, nearModel } from "./prop-models";
import type { BakePart, Placement } from "./sliced-bake";
import { grownOf } from "./prop-shapes";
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
 * Both levels of every tile are baked into the block's one mesh, and the level is picked by the
 * index buffer (as terrain LODs switch index buffers over shared vertices): the block's triangles
 * are its own pieces' and, per tile, the full or the coarse range. So the block stays one draw
 * call (ADR-0050). The phones (quality `low`) keep their coarse bollards as they were; their trees
 * tile too, the phone tree in full and the far tree (a trunk and one crown, 30 triangles) coarse:
 * whole, each of the phone's 226 to 438 triangles stood up to the block's far edge, and the crown
 * rule's trees round W-3 (T-354) took its hall past the phone's budget.
 */
export const DETAIL_TILE = 64;
export const DETAIL_REACH = 110;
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
}

/**
 * What the tiles add after the block's own parts: per tile its pieces' models in full, then coarse
 * (`placements`). `parts` build those models, one a part, so a frame does not build them all.
 */
export class TileLayout {
  readonly placements: Placement[] = [];
  readonly parts: BakePart[] = [];
  private readonly groups: { readonly x: number; readonly z: number; readonly full: readonly Placement[]; readonly coarse: readonly Placement[] }[] = [];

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
      const at = (coarse: boolean) => list.flatMap((p) => tilePiece(p, quality, coarse, ground));
      const group = { x: (tx + 0.5) * DETAIL_TILE, z: (tz + 0.5) * DETAIL_TILE, full: at(false), coarse: at(true) };
      this.groups.push(group);
      this.placements.push(...group.full, ...group.coarse);
    }
    this.parts = this.placements.map(({ model }) => () => void model());
  }

  /** The tiles' ranges of the baked indices, the block's own pieces' being the first `own`. */
  tiles(own: number): DetailTile[] {
    let end = own;
    const range = (list: readonly Placement[]): [number, number] => [end, (end = list.reduce((n, { model }) => n + model().indices.length, end))];
    return this.groups.map(({ x, z, full, coarse }) => ({ x, z, full: range(full), coarse: range(coarse) }));
  }
}

/**
 * A block mesh's level per tile: its index buffer made of the block's own triangles and each tile's
 * full or coarse range, set again only when a tile changes its level.
 */
export class TileLod {
  private readonly full: boolean[];
  private set = false;

  constructor(
    private readonly mesh: Mesh,
    private readonly indices: Uint16Array | Uint32Array,
    /** Where the block's own pieces' indices end. */
    private readonly own: number,
    private readonly tiles: readonly DetailTile[],
  ) {
    this.full = tiles.map(() => false);
  }

  /** The levels for the camera at `eye`; true when the index buffer changed. */
  show(eye: { readonly x: number; readonly z: number }): boolean {
    let changed = !this.set;
    this.tiles.forEach((t, i) => {
      const d = Math.hypot(t.x - eye.x, t.z - eye.z);
      const full = d < DETAIL_REACH + (this.full[i] ? HYSTERESIS : 0);
      if (full !== this.full[i]) changed = true;
      this.full[i] = full;
    });
    if (!changed) return false;
    this.set = true;
    const ranges: (readonly [number, number])[] = [[0, this.own], ...this.tiles.map((t, i) => (this.full[i] ? t.full : t.coarse))];
    const count = ranges.reduce((n, [a, b]) => n + b - a, 0);
    const out = this.indices instanceof Uint16Array ? new Uint16Array(count) : new Uint32Array(count);
    let at = 0;
    for (const [a, b] of ranges) {
      out.set(this.indices.subarray(a, b), at);
      at += b - a;
    }
    this.mesh.setIndices(out, this.mesh.getTotalVertices());
    return true;
  }

  /** Tiles drawn in full now (debug and tests). */
  get fullTiles(): number {
    return this.full.filter(Boolean).length;
  }
}
