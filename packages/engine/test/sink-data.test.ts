import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { RenderPort } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type Mesh, RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { sinkData, sinkToMesh } from "../src/renderer/dressing";
import { MapCity, isMapView } from "../src/renderer/mapcity/map-city";
import { MapSkyline } from "../src/renderer/mapcity/skyline";
import { BODY_GLOW } from "../src/renderer/mapcity/skyline-bodies";
import { MeshSink } from "../src/renderer/mesh-sink";

/**
 * G-2042: Babylon keeps what a mesh is made of for as long as the mesh. The city's plain arrays of numbers were over half
 * of the game's heap; in typed arrays the same data lies outside it.
 */

/** A sink of `n` vertices, numbers a 32-bit float has to round among them. */
const sinkOf = (n: number): MeshSink => {
  const s = new MeshSink();
  for (let i = 0; i < n; i++) {
    s.positions.push(i / 3, 0.1, -i);
    s.normals.push(0, 1, 0);
    s.colors.push(0.2, 0.4, 0.6, 0.66);
    s.uvs.push(i, 0.7);
    s.uvs2.push(0.3, i);
    s.uvs3.push(0.9, -i / 7);
  }
  s.indices.push(0, 1, n - 1);
  return s;
};

describe("a sink's data in typed arrays (G-2042)", () => {
  it("is what the sink holds as the card takes it, 16-bit indices for up to 65535 vertices", () => {
    const sink = sinkOf(65535);
    const d = sinkData(sink, true);
    for (const k of ["positions", "normals", "colors", "uvs", "uvs2", "uvs3"] as const) expect(d[k], k).toEqual(Float32Array.from(sink[k]));
    expect(d.indices).toEqual(Uint16Array.of(0, 1, 65534));
    // Index 65535 would end a strip on the card.
    expect(sinkData(sinkOf(65536)).indices).toEqual(Uint32Array.of(0, 1, 65535));
  });

  it("holds the second and the third channel only where asked and whole", () => {
    const sink = sinkOf(3);
    expect(sinkData(sink).uvs2 ?? null).toBeNull();
    expect(sinkData(sink).uvs3).toBeInstanceOf(Float32Array);
    sink.uvs3.pop();
    expect(sinkData(sink).uvs3 ?? null).toBeNull();
    sink.uvs3.length = 0;
    expect(sinkData(sink).uvs3 ?? null).toBeNull();
  });

  it("comes back whole after a lost context: the mesh keeps it", () => {
    const engine = new NullEngine();
    const mesh = sinkToMesh(new Scene(engine), "m", sinkOf(4), true);
    const sent: number[] = [];
    const [vertex, index] = [engine.createVertexBuffer.bind(engine), engine.createIndexBuffer.bind(engine)];
    engine.createVertexBuffer = (data, ...rest) => (sent.push((data as Float32Array).length), vertex(data, ...rest));
    engine.createIndexBuffer = (data, ...rest) => (sent.push(data.length), index(data, ...rest));
    mesh.geometry!._rebuild();
    // Positions, normals, colours, three pairs of coordinates and the triangle.
    expect([...sent].sort((a, b) => a - b)).toEqual([3, 8, 8, 8, 12, 12, 16]);
  });
});

describe("the map city's meshes (G-2042)", () => {
  it("hold no plain array of numbers, near and far", () => {
    const at = { x: 319.6, z: -64.9 };
    const scene = new Scene(new NullEngine());
    const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    const port: Partial<RenderPort> = {
      spawn: (id, view, t) => {
        if (!isMapView(view)) return;
        // A ground's outline lies on the map, not round its place.
        const p = view.kind === "ground" ? view.outline[0]! : t.position;
        if (view.kind === "terrain" || Math.hypot(p.x - at.x, p.z - at.z) < 60) city.spawn(id, view, t.position);
      },
      despawn: (id) => void city.despawn(id),
    };
    const sync = new ScenerySync(port as RenderPort, WORLD_SCENERY_CATALOG);
    for (let f = 0; f < 60; f++) sync.sync(at, []);
    city.flush();
    city.pace = "whole";
    const eye = { ...at, y: groundY(at.x, at.z) + 1.7 };
    for (let f = 0; f < 5; f++) city.update(1 / 60, eye, false, null, eye, eye);
    const drawn = scene.meshes.filter((m): m is Mesh => m.getTotalVertices() > 0);
    const kinds = new Set(drawn.map((m) => m.name.replace(/-[-\d:]+.*$/, "")));
    expect([...kinds]).toEqual(expect.arrayContaining(["map-terrain", "map-far", "map-near", "map-ground", "map-signs", "map-skyline"]));
    const plain = drawn.flatMap((m) => [
      ...(m.getVerticesDataKinds().filter((k) => Array.isArray(m.getVertexBuffer(k)!.getData())).map((k) => `${m.name} ${k}`)),
      ...(Array.isArray(m.getIndices()) ? [`${m.name} indices`] : []),
    ]);
    expect(plain).toEqual([]);
  });
});

describe("the skyline once the towers' bodies are in (G-2042)", () => {
  it("is drawn anew in its two meshes, both pairs of coordinates of every vertex with it", () => {
    const sky = new MapSkyline(new Scene(new NullEngine()), true);
    const before = sky.meshes.map((m) => m.getTotalVertices());
    // A lone triangle for every tower: far fewer vertices than the towers planned without bodies.
    const model = { key: "body", size: { x: 40, y: 100, z: 40 }, roof: 100, styles: [], positions: Float32Array.of(-20, 0, 0, 20, 0, 0, 0, 100, 0), normals: Float32Array.of(0, 0, -1, 0, 0, -1, 0, 0, -1), uvs: new Float32Array(6), indices: Uint32Array.of(0, 1, 2) };
    sky.setBodies([{ model, colors: [], lit: [true, true, true] }]);
    const [towers] = sky.meshes;
    expect(towers!.getTotalVertices()).not.toBe(before[0]);
    expect(towers!.getVerticesData("uv2")!.length).toBe(towers!.getTotalVertices() * 2);
    expect(towers!.getVerticesData("uv2")).toContain(Math.fround(BODY_GLOW));
  });
});
