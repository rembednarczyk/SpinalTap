import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { StreetPropItem, StreetPropKind } from "@seki/core";
import { chainVariant } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type Mesh, MeshClass, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { DETAIL_REACH, DETAIL_TILE, FAR_REACH, TileLayout, TileLod, midTree } from "../src/renderer/mapcity/detail-tiles";
import { farGrownOf, farTree, tree } from "../src/renderer/mapcity/prop-green";
import { farModel, nearModel } from "../src/renderer/mapcity/prop-models";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { treeSpeciesOf } from "../src/renderer/mapcity/prop-shapes";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import { FULL_LEAVES, MID_LEAVES } from "../src/renderer/mapcity/tree-plan";

const item = (prop: StreetPropKind, x: number, z: number, variant = 0): StreetPropItem => ({ prop, x, y: 0, z, yaw: 0, variant });

const make = (quality: "high" | "low") => {
  const scene = new Scene(new NullEngine());
  return new StreetProps({ scene, materials: new ToonMaterials(scene), quality, now: () => 0 });
};
const blockMesh = (props: StreetProps): Mesh => props.meshes.find((m) => /^props-[-\d]/.test(m.name))!;

describe("the near blocks' trees and bollards in tiles of two levels of detail", () => {
  // Two tiles: trees and a chained bollard in the first (centre 32, 32), a tree in the second (centre 96, 32); a bench of the block's own.
  const pieces = [item("tree", 10, 10, 0), item("tree", 20, 12, 3), item("bollard", 30, 20, chainVariant(2, 0, 0)), item("tree", DETAIL_TILE + 10, 10, 1), item("bench", 40, 40)];

  it("draws a tile in full near its centre and coarser beyond the reach, in the block's one mesh", () => {
    const props = make("high");
    props.spawn(1, pieces, { x: 0, y: 0, z: 0 });
    props.flush();
    // Both tiles within reach: all in full.
    props.update({ x: 64, y: 2, z: 32 });
    expect(props.waiting).toBe(0);
    const mesh = blockMesh(props);
    const full = mesh.getTotalIndices();
    // The first tile's centre beyond the reach, the second within: the first coarse.
    props.update({ x: 32 + DETAIL_REACH + 20, y: 2, z: 32 });
    const one = mesh.getTotalIndices();
    expect(one).toBeLessThan(0.8 * full);
    // Both beyond: fewer still; back near, all in full again.
    props.update({ x: 96 + DETAIL_REACH + 20, y: 2, z: 32 + DETAIL_REACH });
    expect(mesh.getTotalIndices()).toBeLessThan(one);
    props.update({ x: 64, y: 2, z: 32 });
    expect(mesh.getTotalIndices()).toBe(full);
    // One mesh, one draw call, whatever the levels (ADR-0050); the stats count the pieces as before.
    expect(props.stats.groups).toBe(1);
    expect(props.meshes.filter((m) => /^props-[-\d]/.test(m.name))).toHaveLength(1);
    expect(props.stats.drawn).toEqual({ tree: 3, bollard: 1, bench: 1 });
  });

  it("lays each tile's full and coarse models one after the other past the block's own pieces (G-2132)", () => {
    const layout = new TileLayout(toWorld(pieces, { x: 0, y: 0, z: 0 }), "high");
    const tiles = layout.tiles(120);
    const ranges = tiles.flatMap((t) => [t.full, t.coarse]);
    expect(tiles.map((t) => [t.x, t.z])).toEqual([[32, 32], [96, 32]]);
    expect(ranges[0]![0]).toBe(120);
    for (let i = 1; i < ranges.length; i++) expect(ranges[i]![0]).toBe(ranges[i - 1]![1]);
    expect(ranges.at(-1)![1]).toBe(120 + layout.placements.reduce((n, p) => n + p.model().indices.length, 0));
    for (const t of tiles) expect(t.coarse[1] - t.coarse[0]).toBeLessThan(t.full[1] - t.full[0]);
  });

  it("places each tile's models as its ranges say: all in full, then all coarse (G-2132)", () => {
    const layout = new TileLayout(toWorld(pieces, { x: 0, y: 0, z: 0 }), "high");
    const lengths = layout.placements.map((p) => p.model().indices.length);
    // Two trees, the bollard and its chain; the lone tree of the second tile.
    const counts = [4, 4, 1, 1];
    const placed = counts.map((n) => lengths.splice(0, n).reduce((sum, l) => sum + l, 0));
    expect(placed).toEqual(layout.tiles(0).flatMap((t) => [t.full[1] - t.full[0], t.coarse[1] - t.coarse[0]]));
  });

  it.each(["low", "medium", "high"] as const)("asks for the same model every time, the far tree of the phones and the thinned one too (%s, G-2132)", (quality) => {
    // A bake asks for each model some seven times (its part, its room in the mesh, its place, its tile's range): built anew
    // each time, the phones' far trees made their bake slower than before the models went straight into the mesh.
    const { placements } = new TileLayout(toWorld(pieces, { x: 0, y: 0, z: 0 }), quality);
    // Three trees in full and coarse; but on phones the bollard and its chain too.
    expect(placements).toHaveLength(quality === "low" ? 6 : 10);
    for (const { model } of placements) expect(model()).toBe(model());
  });

  it("keeps one far tree per species, each its own (G-2132)", () => {
    const shapes = Array.from({ length: 40 }, (_, i) => i);
    const species = [...new Set(shapes.map(treeSpeciesOf))];
    expect(species.length).toBeGreaterThan(1);
    // Asked for twice, so that what the first round kept answers the second.
    for (const shape of [...shapes, ...shapes]) expect(farModel("tree", shape)!.positions).toEqual(farTree(treeSpeciesOf(shape)).positions);
    expect(new Set(shapes.map((shape) => farModel("tree", shape))).size).toBe(species.length);
  });

  it("turns each chain of a bollard its own way, the post's place kept (G-2132)", () => {
    const post = { ...item("bollard", 30, 20, chainVariant(2, 1.5, 0.5)), yaw: 0.3 };
    const [at] = toWorld([post], { x: 0, y: 0, z: 0 });
    const yaws = at!.chains!.map((c) => c.yaw);
    expect(new Set([at!.yaw, ...yaws]).size).toBeGreaterThan(1);
    const { placements } = new TileLayout([at!], "high");
    // The post and its two chains in full, then coarse.
    const turns = [at!.yaw, ...yaws];
    expect(placements.map((p) => p.at.yaw)).toEqual([...turns, ...turns]);
    for (const p of placements) expect([p.at.x, p.at.z]).toEqual([30, 20]);
  });

  it("draws the block's own pieces at every level, then each tile's range (G-2132)", () => {
    const mesh = new MeshClass("block", new Scene(new NullEngine()));
    const lod = new TileLod(mesh, Uint16Array.from({ length: 24 }, (_, i) => i), 6, [
      { x: 0, z: 0, full: [6, 12], coarse: [12, 15], far: [14, 15] },
      { x: 1000, z: 0, full: [15, 21], coarse: [21, 24], far: [22, 24] },
    ]);
    const drawn = () => [...mesh.getIndices()!];
    const own = [0, 1, 2, 3, 4, 5];
    lod.show({ x: Infinity, z: Infinity });
    expect(drawn()).toEqual([...own, 14, 22, 23]);
    lod.show({ x: 0, z: 0 });
    expect(drawn()).toEqual([...own, 6, 7, 8, 9, 10, 11, 22, 23]);
    // Past the reach coarse, past the far one from afar, each held for a margin.
    const at = (x: number): number[] => (lod.show({ x: -x, z: 0 }), drawn().slice(own.length, -2));
    expect(at(DETAIL_REACH + 15)).toEqual([12, 13, 14]);
    expect(at(FAR_REACH + 5)).toEqual([12, 13, 14]);
    expect(at(FAR_REACH + 15)).toEqual([14]);
    expect(at(FAR_REACH + 5)).toEqual([14]);
    expect(at(FAR_REACH - 5)).toEqual([12, 13, 14]);
  });

  it("keeps the coarse trees to 165 m and draws the far ones from 185 m on", () => {
    const mesh = new MeshClass("block", new Scene(new NullEngine()));
    const lod = new TileLod(mesh, Uint16Array.from({ length: 9 }, (_, i) => i), 0, [{ x: 0, z: 0, full: [0, 4], coarse: [4, 7], far: [7, 9] }]);
    expect([165, 185].map((x) => (lod.show({ x, z: 0 }), mesh.getTotalIndices()))).toEqual([3, 2]);
  });

  it("draws the generator's trees from afar in their own far model, the rest of the tile as it was", () => {
    const [grown, plain] = [true, false].map((full) => toWorld(pieces, { x: 0, y: 0, z: 0 }, full)) as [ReturnType<typeof toWorld>, ReturnType<typeof toWorld>];
    const size = (r: readonly [number, number]): number => r[1] - r[0];
    const [tile] = new TileLayout(grown, "high").tiles(0);
    const trees = grown.filter((p) => p.prop === "tree" && p.x < DETAIL_TILE);
    const sum = (of: (shape: number) => { readonly indices: readonly number[] }): number => trees.reduce((n, p) => n + of(p.shape).indices.length, 0);
    const bollard = size(tile!.coarse) - sum(midTree);
    expect(bollard).toBeGreaterThan(0);
    expect(size(tile!.far)).toBe(bollard + sum((s) => farGrownOf(s)!));
    expect(sum((s) => farGrownOf(s)!) * 8).toBeLessThan(sum(midTree));
    // What lies in the ranges, not their lengths alone: the bollard at both levels, the trees each at its own.
    const layout = new TileLayout(grown, "high");
    let end = 0;
    const drawnIn = (r: readonly [number, number]): unknown[] => {
      end = 0;
      return layout.placements.filter(({ model }) => {
        const from = end;
        end += model().indices.length;
        return from >= r[0] && end <= r[1];
      }).map(({ model }) => model());
    };
    const others = drawnIn(tile!.coarse).filter((m) => !trees.some((p) => midTree(p.shape) === m));
    expect(others).toHaveLength(2);
    expect(drawnIn(tile!.coarse)).toEqual([...trees.map((p) => midTree(p.shape)), ...others]);
    expect(drawnIn(tile!.far)).toEqual([...others, ...trees.map((p) => farGrownOf(p.shape))]);
    // Without the full look, and on the phones in it, there is no such level.
    for (const [list, quality] of [[plain, "high"], [plain, "low"], [grown, "low"]] as const) for (const t of new TileLayout(list, quality).tiles(0)) expect(t.far).toEqual(t.coarse);
  });

  it("goes coarse again only past the reach by a margin", () => {
    const props = make("high");
    props.spawn(1, [item("tree", 10, 10, 0)], { x: 0, y: 0, z: 0 });
    props.flush();
    props.update({ x: 32, y: 2, z: 32 });
    const full = blockMesh(props).getTotalIndices();
    props.update({ x: 32 + DETAIL_REACH + 5, y: 2, z: 32 });
    expect(blockMesh(props).getTotalIndices()).toBe(full);
    props.update({ x: 32 + DETAIL_REACH + 15, y: 2, z: 32 });
    expect(blockMesh(props).getTotalIndices()).toBeLessThan(full);
  });

  it("keeps the phones' coarse bollards as they were, and draws their trees far beyond the reach (T-354)", () => {
    const props = make("low");
    props.spawn(1, [item("bollard", 30, 20, chainVariant(2, 0, 0)), item("bench", 40, 40)], { x: 0, y: 0, z: 0 });
    props.flush();
    props.update({ x: 64, y: 2, z: 32 });
    const near = blockMesh(props).getTotalIndices();
    props.update({ x: 64 + DETAIL_REACH + 40, y: 2, z: 32 });
    expect(blockMesh(props).getTotalIndices()).toBe(near);
    // A phone tree (226-438 triangles) is the far tree (30) past the reach, whole again within it.
    const trees = make("low");
    trees.spawn(1, [item("tree", 10, 10, 0), item("tree", 20, 12, 3)], { x: 0, y: 0, z: 0 });
    trees.flush();
    trees.update({ x: 32, y: 2, z: 32 });
    const full = blockMesh(trees).getTotalIndices();
    trees.update({ x: 32 + DETAIL_REACH + 20, y: 2, z: 32 });
    const far = blockMesh(trees).getTotalIndices();
    // The block's own parts stay; of the two trees' indices, over 60% go.
    const phoneTrees = nearModel("tree", 0, "low").indices.length + nearModel("tree", 3, "low").indices.length;
    expect(full - far).toBeGreaterThan(0.6 * phoneTrees);
    trees.update({ x: 32, y: 2, z: 32 });
    expect(blockMesh(trees).getTotalIndices()).toBe(full);
  });

  it("thins a leafy tree to fewer, bigger leaves, the game's original trees as they are", () => {
    expect(MID_LEAVES.perCluster).toBeLessThan(FULL_LEAVES.perCluster / 3);
    expect(MID_LEAVES.leaf).toBeGreaterThan(FULL_LEAVES.leaf);
    for (let s = 0; s < 5; s++) expect(tree(s, MID_LEAVES).indices.length).toBeLessThan(0.4 * tree(s).indices.length);
    // Style 1 (shapes 5..9) is the original tree: no leaves to thin.
    for (let s = 5; s < 10; s++) expect(tree(s, MID_LEAVES).indices.length).toBe(tree(s).indices.length);
  });
});
