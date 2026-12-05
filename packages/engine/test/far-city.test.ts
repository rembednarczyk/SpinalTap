import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type ChunkDef, WORLD_CHUNKS } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { NIGHT_RIG } from "../src/npr/lighting";
import { isBuilding } from "../src/renderer/dressing-plan";
import { FAR_CHUNK_SLOTS, FarCity, planFarCity, standInsOf, unionBounds } from "../src/renderer/far-city";
import { MeshSink, type Rgba } from "../src/renderer/mesh-sink";
import { shuffled, splitMarket } from "./fixtures/split-market";

/** The stand-ins as `planFarCity` drew them for every slotted chunk before ADR-0115 C2, restricted to the chunks given. */
const standInsBefore = (chunks: readonly ChunkDef[], ring: ReadonlySet<string>): MeshSink => {
  const world = new MeshSink();
  chunks.slice(0, FAR_CHUNK_SLOTS).forEach((chunk, k) => {
    if (!ring.has(chunk.id)) return;
    for (const p of chunk.props) {
      const v = p.view;
      if (v.kind !== "block" || !p.solid || v.rungs || v.slope) continue;
      if (v.size.y < 2.5 || Math.min(v.size.x, v.size.z) < 0.3) continue;
      const building = isBuilding(v);
      const tint: Rgba = v.material === "glass" ? [0.62, 0.7, 0.86, 0.85] : v.material === "metal" ? [0.6, 0.62, 0.68, 0.85] : [0.7, 0.7, 0.74, 0.85];
      world.box(p.center, v.size.x, v.size.y, v.size.z, tint, { uv2: [building ? (k * 0.137) % 1 : 2.5, k + 1], bottom: false });
    }
  });
  return world;
};

const dump = (s: MeshSink) => ({ positions: s.positions, normals: s.normals, colors: s.colors, uvs2: s.uvs2, indices: s.indices });

describe("far city (ADR-0027)", () => {
  const plan = planFarCity(WORLD_CHUNKS);
  const B = unionBounds(WORLD_CHUNKS);

  it("has a stand-in for every chunk, in its slot", () => {
    expect(plan.chunks).toEqual(WORLD_CHUNKS.map((c) => c.id).slice(0, FAR_CHUNK_SLOTS));
    // The stand-ins of the whole city, as of a far ring holding it all (ADR-0115 C2), and the world's rings and fillers.
    const standIns = standInsOf(WORLD_CHUNKS)(new Set(WORLD_CHUNKS.map((c) => c.id)));
    const slots = new Set<number>();
    for (const sink of [plan.world, standIns]) for (let i = 0; i < sink.vertexCount; i++) slots.add(sink.uvs2[i * 2 + 1]!);
    // Lublin has more chunks than slots, and the map's buildings are no blocks: a stand-in for
    // every slotted chunk with blocks of the game's own (ADR-0045; the game draws the map city, far city off).
    WORLD_CHUNKS.slice(0, FAR_CHUNK_SLOTS).forEach((c, k) => {
      const bulk = c.props.some((p) => p.solid && p.view.kind === "block" && !p.view.rungs && !p.view.slope && p.view.size.y >= 2.5 && Math.min(p.view.size.x, p.view.size.z) >= 0.3);
      expect(slots.has(k + 1), c.id).toBe(bulk);
    });
    expect(slots.has(0)).toBe(true);
  });

  it("keeps rings and fillers off every chunk's ground (C2: no towers inside the districts)", () => {
    // One assertion over the offenders: an `expect` per vertex and chunk took ~4 s (G-045).
    const offenders: string[] = [];
    for (let i = 0; i < plan.world.vertexCount; i++) {
      if (plan.world.uvs2[i * 2 + 1] !== 0) continue;
      const x = plan.world.positions[i * 3]!;
      const z = plan.world.positions[i * 3 + 2]!;
      for (const c of WORLD_CHUNKS) {
        const inside = x > c.bounds.minX + 0.5 && x < c.bounds.maxX - 0.5 && z > c.bounds.minZ + 0.5 && z < c.bounds.maxZ - 0.5;
        if (inside) offenders.push(`${x}, ${z} in ${c.id}`);
      }
    }
    expect(offenders).toEqual([]);
    // The rings reach well beyond the map.
    let far = 0;
    for (let i = 0; i < plan.world.vertexCount; i++) {
      const x = plan.world.positions[i * 3]!;
      const z = plan.world.positions[i * 3 + 2]!;
      if (x < B.minX - 90 || x > B.maxX + 90 || z < B.minZ - 90 || z > B.maxZ + 90) far++;
    }
    expect(far).toBeGreaterThan(100);
  });

  it("puts megabuildings on the horizon within the camera's reach, with ads and beacons", () => {
    let maxH = 0;
    for (let i = 0; i < plan.horizon.vertexCount; i++) {
      const d = Math.hypot(plan.horizon.positions[i * 3]!, plan.horizon.positions[i * 3 + 2]!);
      expect(d).toBeLessThan(320);
      expect(d).toBeGreaterThan(150);
      maxH = Math.max(maxH, plan.horizon.positions[i * 3 + 1]!);
    }
    expect(maxH).toBeGreaterThan(180);
    const kinds = new Set<number>();
    for (let i = 0; i < plan.horizonLights.vertexCount; i++) kinds.add(plan.horizonLights.uvs2[i * 2 + 1]!);
    expect(kinds.has(0)).toBe(true);
    expect(kinds.has(2)).toBe(true);
  });

  it("is deterministic", () => {
    expect(planFarCity(WORLD_CHUNKS).world.positions).toEqual(plan.world.positions);
  });

  it("draws the stand-ins of the chunks in the far ring, each its part of the whole plan, asked for in any order (ADR-0115 C2)", () => {
    // The old market cut in nine, twice: blocks of the game's own, which the map's chunks have not.
    const table = splitMarket(3, 2, 400);
    const ids = table.map((c) => c.id);
    expect(standInsBefore(table, new Set(ids)).vertexCount).toBeGreaterThan(100);
    for (const seed of [1, 2, 3]) {
      const standIns = standInsOf(table);
      for (const n of [5, 12, 3, 18, 0, 5]) {
        const ring = new Set(shuffled(ids, seed + n).slice(0, n));
        expect(dump(standIns(ring)), `${n} chunks, order ${seed}`).toEqual(dump(standInsBefore(table, ring)));
      }
    }
  });

  it("draws four meshes and the far ring's stand-ins, hides stand-ins of resident chunks and follows the camera with the horizon", () => {
    const scene = new Scene(new NullEngine());
    const far = new FarCity(scene, NIGHT_RIG);
    expect(far.meshes.map((m) => m.name).sort()).toEqual(["far-horizon", "far-horizon-lights", "far-world", "far-world-lights"]);
    const table = splitMarket(3, 1);
    const market = new FarCity(scene, NIGHT_RIG, table);
    market.setResident(new Set(["market-0-1-1"]));
    // In, out and in again: one mesh of the stand-ins at a time, the chunks gone taking theirs with them.
    for (const ring of [table.slice(0, 4), table.slice(2, 9).reverse(), [], table.slice(0, 4)]) {
      market.setRing(ring.map((c) => c.id));
      const drawn = market.meshes.filter((m) => m.name === "far-stand-ins");
      expect(drawn.length).toBe(ring.length > 0 ? 1 : 0);
      expect(scene.meshes.filter((m) => m.name === "far-stand-ins").length).toBe(drawn.length);
      expect(drawn[0]?.getTotalVertices() ?? 0).toBe(standInsBefore(table, new Set(ring.map((c) => c.id))).vertexCount);
    }
    far.setResident(new Set(["shinsekai-7"]));
    far.setDaylight(NIGHT_RIG, 0.5);
    far.update(0.1, { x: 40, y: 2, z: 90 }, false);
    const horizon = scene.getMeshByName("far-horizon")!;
    expect(horizon.position.x).toBe(40);
    expect(horizon.position.z).toBe(90);
    expect(scene.getMeshByName("far-world")!.position.x).toBe(0);
  });
});
