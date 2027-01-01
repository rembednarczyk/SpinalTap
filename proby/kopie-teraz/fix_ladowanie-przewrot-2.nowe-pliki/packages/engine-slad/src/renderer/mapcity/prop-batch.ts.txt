import { DECAL_KINDS, SITE_KINDS, type StreetPropItem, type StreetPropKind, TREE_SPECIES, type Vec3 } from "@seki/core";
import { type BollardChain, bollardChains } from "@seki/sim";
import type { MeshSink } from "../mesh-sink";
import { type PoolSheet, type SheetOf, levelAt } from "./lamp-pool";
import type { PropLight } from "./prop-lamps";
import { type CellBand, LEAFY_STYLE, grownShrubAt, grownStyleAt, leafyAt, scaleOf, shapeMount, shapeOf, showsNear, spreadOf, treeStyleAt } from "./prop-shapes";
import { vertex } from "./sink-ops";

/**
 * Batching of the street furniture (ADR-0047), without Babylon: pieces in world space with
 * their shape and size, instance matrices grouped per kind and shape from the cells the camera
 * is close to, far trees and lamps baked into one mesh per cell, and the quads of the halos.
 */

export interface WorldProp {
  readonly prop: StreetPropKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly shape: number;
  readonly scale: number;
  /** Width over `scale`, across and along the piece: a tree narrowed by walls (G-814); 1 when absent. */
  readonly spread?: number;
  /** A bollard's chains to the next post or lamp of its row (G-032). */
  readonly chains?: readonly BollardChain[];
  /** A road lamp drawn as a utility pole (ADR-0063, `utility-poles.ts`). */
  readonly pole?: boolean;
  /**
   * A door's variant: its model and size (ADR-0058 stage 9, `doorLayout`); a decal's layout (stage 6,
   * `decals.ts` in `@seki/core`); a still figure's pose, seat and look (stage 8, `figureLayout`); a
   * barrier's kind, length, height, rise and material (ADR-0077, `barrierLayout`).
   */
  readonly variant?: number;
}

/** A tree's style: in the full look all of them are the generator's, the smooth third of 20.11 too (the user, 31.12). */
const treeStyle = (x: number, z: number, full: boolean): number => {
  if (full && leafyAt(x, z)) return LEAFY_STYLE;
  return full ? grownStyleAt(x, z) : treeStyleAt(x, z);
};

/** A piece's model at its place; in the full look the generator's plants (`tree-grown.ts`, `plants-grown.ts`). */
const modelOf = (i: StreetPropItem, x: number, z: number, full: boolean): number => {
  if (i.prop === "tree") return shapeOf(i.prop, i.variant) + TREE_SPECIES * treeStyle(x, z, full);
  if (full && i.prop === "shrubs") return grownShrubAt(x, z);
  return full && i.prop === "barrier" ? 1 : shapeOf(i.prop, i.variant);
};

/** The pieces in the world; `full`: in the full look (`LEAFY_AT`). */
export const toWorld = (items: readonly StreetPropItem[], at: Vec3, full = false): WorldProp[] =>
  items.map((i) => ({
    prop: i.prop,
    x: i.x + at.x,
    y: i.y + at.y,
    z: i.z + at.z,
    yaw: i.yaw,
    shape: modelOf(i, i.x + at.x, i.z + at.z, full),
    scale: scaleOf(i.prop, i.variant),
    ...(spreadOf(i.prop, i.variant) < 1 ? { spread: spreadOf(i.prop, i.variant) } : {}),
    chains: bollardChains(i),
    ...(i.prop === "door" || i.prop === "figure" || i.prop === "barrier" || DECAL_KINDS.has(i.prop) || SITE_KINDS.has(i.prop) ? { variant: i.variant } : {}),
  }));

/** One instanced mesh per kind and shape. */
export const groupKey = (kind: StreetPropKind, shape: number): string => `${kind}:${shape}`;

/**
 * Writes the instance matrix of a piece at `o` (Babylon's row-vector layout): turned by yaw
 * about Y (+z towards +x), scaled (across by its spread too), moved to its foot.
 */
export const writeMatrix = (out: Float32Array | number[], o: number, p: WorldProp): void => {
  const c = Math.cos(p.yaw) * p.scale * (p.spread ?? 1);
  const s = Math.sin(p.yaw) * p.scale * (p.spread ?? 1);
  const m = [c, 0, -s, 0, 0, p.scale, 0, 0, s, 0, c, 0, p.x, p.y, p.z, 1];
  for (let i = 0; i < 16; i++) out[o + i] = m[i]!;
};

/** A local point of a model at a piece's place. */
export const placePoint = (p: WorldProp, v: { x: number; y: number; z: number }): { x: number; y: number; z: number } => {
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const across = p.scale * (p.spread ?? 1);
  return { x: p.x + (v.x * c + v.z * s) * across, y: p.y + v.y * p.scale, z: p.z + (-v.x * s + v.z * c) * across };
};

export interface CellPieces {
  readonly band: CellBand;
  readonly pieces: readonly WorldProp[];
}

/** Instance matrices per group of everything the cells show in detail. */
export const collectInstances = (cells: Iterable<CellPieces>): Map<string, Float32Array> => {
  const lists = new Map<string, WorldProp[]>();
  for (const cell of cells) {
    for (const p of cell.pieces) {
      if (!showsNear(p.prop, cell.band)) continue;
      const k = groupKey(p.prop, p.shape);
      const l = lists.get(k);
      if (l) l.push(p);
      else lists.set(k, [p]);
    }
  }
  const out = new Map<string, Float32Array>();
  for (const [k, l] of lists) {
    const m = new Float32Array(l.length * 16);
    l.forEach((p, i) => writeMatrix(m, i * 16, p));
    out.set(k, m);
  }
  return out;
};

/** Pieces per kind among instance matrices (stats and tests). */
export const countByKind = (groups: ReadonlyMap<string, Float32Array>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, m] of groups) {
    const kind = k.slice(0, k.lastIndexOf(":"));
    out[kind] = (out[kind] ?? 0) + m.length / 16;
  }
  return out;
};

/**
 * Appends a model's triangles at a piece's place (the far mesh of a cell, the near blocks), its UVs
 * zero. The same numbers as `placePoint` per vertex, in one tight loop: a near block bakes some
 * hundred thousand vertices in a frame.
 */
export const bake = (sink: MeshSink, model: MeshSink, p: WorldProp): void => {
  const base = sink.vertexCount;
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const k = p.scale;
  // A narrowed piece is squeezed across by its spread; its normals lean out by the inverse, as long as
  // they were: the wind reads a leaf's (`npr/leaf-wind.ts`).
  const w = p.spread ?? 1;
  const across = k * w;
  const { positions: mp, normals: mn, colors: mc } = model;
  const { positions, normals, colors, uvs, uvs2 } = sink;
  const n = model.vertexCount;
  for (let i = 0; i < n; i++) {
    const x = mp[i * 3]!;
    const z = mp[i * 3 + 2]!;
    positions.push(p.x + (x * c + z * s) * across, p.y + mp[i * 3 + 1]! * k, p.z + (-x * s + z * c) * across);
    const nx = mn[i * 3]! / w;
    const ny = mn[i * 3 + 1]!;
    const nz = mn[i * 3 + 2]! / w;
    const r = w === 1 ? 1 : Math.hypot(mn[i * 3]!, ny, mn[i * 3 + 2]!) / Math.hypot(nx, ny, nz);
    normals.push((nx * c + nz * s) * r, ny * r, (-nx * s + nz * c) * r);
    colors.push(mc[i * 4]!, mc[i * 4 + 1]!, mc[i * 4 + 2]!, mc[i * 4 + 3]!);
    uvs.push(0, 0);
    uvs2.push(0, 0);
  }
  const indices = sink.indices;
  for (const i of model.indices) indices.push(base + i);
};

/** A mesh's vertices and triangles in the types the card takes. */
export interface PackedMesh {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  /** Whole numbers in two bytes each where all are such: the trees', nearly all of the furniture's vertices, are zero (G-2249). */
  readonly uvs: Float32Array | Uint16Array;
  readonly indices: Uint16Array | Uint32Array;
}

/**
 * What `bake` appends, written straight into a packed mesh from its vertex `base` and index `first` (G-2132): the start
 * of a game bakes some ten million vertices of trees, and most of that time went on growing plain arrays number by number,
 * converting and joining them. The arithmetic of `bake`, rounded once as it is stored: the same bytes. The UVs stay zero.
 */
export const placeModel = (out: PackedMesh, base: number, first: number, model: MeshSink, p: WorldProp): void => {
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const k = p.scale;
  const w = p.spread ?? 1;
  const across = k * w;
  const { positions: mp, normals: mn } = model;
  const { positions, normals, indices } = out;
  const n = model.vertexCount * 3;
  for (let i = 0, o = base * 3; i < n; i += 3, o += 3) {
    const x = mp[i]!;
    const z = mp[i + 2]!;
    positions[o] = p.x + (x * c + z * s) * across;
    positions[o + 1] = p.y + mp[i + 1]! * k;
    positions[o + 2] = p.z + (-x * s + z * c) * across;
    const nx = mn[i]! / w;
    const ny = mn[i + 1]!;
    const nz = mn[i + 2]! / w;
    const r = w === 1 ? 1 : Math.hypot(mn[i]!, ny, mn[i + 2]!) / Math.hypot(nx, ny, nz);
    normals[o] = (nx * c + nz * s) * r;
    normals[o + 1] = ny * r;
    normals[o + 2] = (-nx * s + nz * c) * r;
  }
  out.colors.set(model.colors, base * 4);
  const mi = model.indices;
  for (let i = 0; i < mi.length; i++) indices[first + i] = base + mi[i]!;
};

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Halo kinds read by the halo shader from uv2.y. */
export const HALO_KIND = { sprite: 0, pool: 1 } as const;

type P3 = { readonly x: number; readonly y: number; readonly z: number };

/** The pool under a light hanging `height` over the ground: wider the higher it hangs (m, half its side). */
export const poolSize = (height: number): number => Math.min(2.5 + height * 0.6, 7.5);

/** A pool on the ground: how wide (m, half its side) and its sheet over it. */
export interface HaloPool {
  readonly size: number;
  readonly sheet: PoolSheet;
}

/** A light's halo: a camera-facing sprite of `size` at `at` (the shader spreads the corners from uv) and its soft pool on the ground under it. */
export const planHalo = (sink: MeshSink, at: P3, color: string, size: number, pool: HaloPool | null): void => {
  const [r, g, b] = hex(color);
  const up = { x: 0, y: 1, z: 0 };
  /** The cells of a square round (at.x, at.z), its corners' heights row by row; those wholly outside the circle light nothing. */
  const square = (cells: number, heights: readonly number[], s: number, kind: number): void => {
    const side = (n: number): number => (2 * n) / cells - 1;
    const ids = heights.map((y, n) => vertex(sink, { x: at.x, y, z: at.z }, up, [r, g, b, 1], [side(n % (cells + 1)), side(Math.floor(n / (cells + 1)))], [s, kind]));
    for (let k = 0; k < cells; k++)
      for (let i = 0; i < cells; i++) {
        const nearest = Math.hypot(...[i, k].map((n) => Math.max(0, side(n), -side(n + 1))));
        if (nearest >= 1) continue;
        const o = k * (cells + 1) + i;
        sink.indices.push(ids[o]!, ids[o + 1]!, ids[o + cells + 2]!, ids[o]!, ids[o + cells + 2]!, ids[o + cells + 1]!);
      }
  };
  square(1, [at.y, at.y, at.y, at.y], size, HALO_KIND.sprite);
  if (pool) square(pool.sheet.cells, pool.sheet.heights, pool.size, HALO_KIND.pool);
};

/**
 * The halos of a piece's lights: a camera-facing sprite at each light and a soft pool on the
 * ground under lamps that light the pavement, `sheetOf` the pool's lie on it (level at the lamp's foot without).
 */
export const planHalos = (sink: MeshSink, p: WorldProp, lights: readonly PropLight[], sheetOf: SheetOf = levelAt): void => {
  // A lamp on a low wall's crown pools its light on the pavement under it, not on the crown (G-1122).
  const ground = p.y - shapeMount(p.prop, p.shape);
  for (const l of lights) {
    const at = placePoint(p, l.at);
    const size = poolSize(at.y - ground);
    planHalo(sink, at, l.color, l.size * p.scale, l.pool ? { size, sheet: sheetOf(at.x, at.z, size, ground) } : null);
  }
};

/** The lights of a piece that pool on the street, as the wet street mirrors them (ADR-0084): where each hangs and its colour. */
export const poolLights = (p: WorldProp, lights: readonly PropLight[]): { x: number; y: number; z: number; color: [number, number, number] }[] =>
  lights.filter((l) => l.pool).map((l) => ({ ...placePoint(p, l.at), color: hex(l.color) }));
