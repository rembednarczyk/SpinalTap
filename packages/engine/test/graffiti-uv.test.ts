import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
// @ts-expect-error The engine is typed for the browser; the test reads the props files off disk.
import { readFileSync } from "node:fs";
import { METRO_ENTRANCES, WORLD_STREET_PROPS } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { PAINT_FROM } from "../src/npr/wall-graffiti";
import { alchemiaIn, arkadyIn } from "../src/renderer/alchemia/alchemia-far";
import { GalleryDetailView } from "../src/renderer/alchemia/gallery-detail-view";
import { p2In } from "../src/renderer/alchemia/p2-far";
import { parkingIn } from "../src/renderer/alchemia/parking-far";
import { pavilionIn } from "../src/renderer/alchemia/pavilion-far";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { takeawayBody } from "../src/renderer/loot-takeaway";
import { GRAFFITI_ATLAS, GRAFFITI_RECTS } from "../src/renderer/mapcity/graffiti-atlas.generated";
import { cellBounds, cellKey } from "../src/renderer/mapcity/map-index";
import { type WorldProp, toWorld } from "../src/renderer/mapcity/prop-batch";
import { bakeNear, buildFar, nearSink, newBlock } from "../src/renderer/mapcity/prop-block";
import { PROP_KINDS } from "../src/renderer/mapcity/prop-models";
import { PropPoles } from "../src/renderer/mapcity/prop-poles";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import { isPoleLamp, polePairs } from "../src/renderer/mapcity/utility-poles";

/**
 * The street furniture's material paints its atlas on what has a place there, and cuts away where the atlas is empty
 * (`npr/wall-graffiti.ts`, ADR-0143 P3i). A box and a quad of any other piece run from 0 to 1 (`MeshSink`): taken for
 * paint, the metro's pavilions and Alchemia's stand-ins lost half of every wall.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const props = ["city-props.glb", "street-props.glb", "market-props.glb", "door-props.glb", "crowd-props.glb", "extra-props.glb", "room-detail-props.glb", "room-detail-alchemia-props.glb", "room-detail-galeria-props.glb", "loot-props.glb"].map((n) => parseCityProps(file(n))).reduce((a, b) => mergeCityProps(a, b));
const HERE = { x: 0, y: 0, z: 0 };
const QUALITIES = ["high", "low"] as const;
const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const polesOf = (quality: "high" | "low", loaded = true): PropPoles => {
  const poles = new PropPoles(quality);
  if (loaded) poles.setProps(props);
  return poles;
};
/** How many vertices the shader takes for paint, and the widest uv of the rest. */
const painted = (uvs: ArrayLike<number>): { paint: number; rest: number; all: number } => {
  let [paint, rest] = [0, 0];
  for (let i = 0; i < uvs.length; i += 2) {
    if (uvs[i]! > PAINT_FROM) paint++;
    else rest = Math.max(rest, uvs[i]!);
  }
  return { paint, rest, all: uvs.length / 2 };
};
const uvOf = (m: Mesh | null): ArrayLike<number> => m!.getVerticesData(VertexBuffer.UVKind)!;
const blockOf = (key: string, pieces: WorldProp[] = []) => ({ ...newBlock(key), pieces: new Map([[1, pieces]]) });

describe("what the street furniture's material takes for graffiti", () => {
  it("is what starts at the atlas' first paint: the edge lies between a quad's own 1 and that", () => {
    expect(Math.min(...GRAFFITI_RECTS.map((r) => r[0]))).toBe(GRAFFITI_ATLAS.left);
    expect(PAINT_FROM).toBeGreaterThan(1.5);
    expect(PAINT_FROM).toBeLessThan(GRAFFITI_ATLAS.left - 1.5);
  });

  it("is nothing of the metro's pavilions nor of the stand-ins of Alchemia, the Arkady, the pavilion and the car parks, near and far", () => {
    const standIns = [alchemiaIn, arkadyIn, pavilionIn, parkingIn, p2In];
    const keys = new Set(METRO_ENTRANCES.map((e) => cellKey(e.spot.x, e.spot.z, PROP_BLOCK)));
    const seen = new Set<number>();
    for (let x = -3; x < 12; x++) for (let z = -3; z < 5; z++) {
      const key = cellKey((x + 0.5) * PROP_BLOCK, (z + 0.5) * PROP_BLOCK, PROP_BLOCK);
      standIns.forEach((within, i) => within(cellBounds(key, PROP_BLOCK)) && (seen.add(i), keys.add(key)));
    }
    expect(seen.size).toBe(standIns.length);
    for (const quality of QUALITIES) for (const key of keys) {
      const block = blockOf(key);
      const deps = { scene, materials, quality, poles: polesOf(quality, false) };
      buildFar(deps, block);
      bakeNear(deps, block);
      for (const uvs of [nearSink(deps, block).uvs, uvOf(block.far), uvOf(block.near)]) {
        const { paint, rest, all } = painted(uvs);
        expect([key, paint, rest]).toEqual([key, 0, 1]);
        expect(all).toBeGreaterThan(20);
      }
      block.far!.dispose();
      block.near!.dispose();
    }
  });

  it("is nothing of any other kind of furniture, with the models' files and without, near and far; a piece of graffiti is it whole", () => {
    const kinds = PROP_KINDS.filter((k) => k !== "graffiti");
    expect(kinds.length).toBeGreaterThan(50);
    const items = [0, 1, 2].flatMap((variant) => kinds.map((prop, i) => ({ prop, x: 20 + variant * 60, y: 0, z: 10 + i * 4, yaw: 0, variant })));
    const wall = { prop: "graffiti" as const, x: 200, y: 0, z: 20, yaw: 0, variant: 0 };
    for (const quality of QUALITIES) for (const loaded of [true, false]) {
      const deps = { scene, materials, quality, poles: polesOf(quality, loaded) };
      const key = cellKey(1, 1, PROP_BLOCK);
      const block = blockOf(key, toWorld(items, HERE));
      buildFar(deps, block);
      for (const uvs of [nearSink(deps, block).uvs, uvOf(block.far)]) {
        const { paint, rest } = painted(uvs);
        expect(paint).toBe(0);
        expect(rest).toBeLessThanOrEqual(1);
      }
      block.far!.dispose();
      expect(painted(nearSink(deps, blockOf(key, toWorld([...items, wall], HERE))).uvs).paint).toBe(4);
    }
  });

  it("is nothing of the poles' cables, of the goods in Alchemia nor of a takeaway bag", () => {
    const poles = Object.values(WORLD_STREET_PROPS).flatMap((items) => toWorld(items, HERE)).filter(isPoleLamp).map((p) => ({ ...p, pole: true }));
    const strung = polePairs(poles).slice(0, 6).flat();
    expect(strung.length).toBe(12);
    const { paint, rest, all } = painted(nearSink({ quality: "high", poles: polesOf("high") }, blockOf("0:0", strung)).uvs);
    expect([paint, all > 1000]).toEqual([0, true]);
    // The cables are boxes with a quad's own uv: there is something to tell from paint.
    expect(rest).toBe(1);
    const goods = new GalleryDetailView({ scene, materials, quality: "high", props: () => props } as never);
    goods.show(true);
    const bag = takeawayBody(scene, materials, "bag", props);
    for (const m of [scene.getMeshByName("alchemia-goods") as Mesh, bag]) {
      expect(m.material).toBe(materials.get("streetProp"));
      expect(painted(uvOf(m)).paint).toBe(0);
    }
  });
});
