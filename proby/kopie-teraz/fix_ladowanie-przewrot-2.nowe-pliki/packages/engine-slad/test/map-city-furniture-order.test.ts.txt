// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId } from "@seki/core";
import { type SceneryItem, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { beforeAll, describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { MapCity, type MapView, isMapView } from "../src/renderer/mapcity/map-city";

/**
 * ADR-0115 point 5: the scenery comes and goes by chunk and ring, in the order the player travels,
 * so the map city's picture must not depend on that order. The facades' awnings keep clear of the
 * street furniture (ADR-0058): furniture coming rebuilt the facades by it, and now so does
 * furniture going. On Krakowskie Przedmieście at the start: buildings and terrain (far ring) and
 * furniture (near ring) in two orders, and the furniture out and in again, give the same detailed
 * facades as one entry; the furniture out gives those of the buildings alone.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("street-props.glb")));

const START = { x: 319.6, z: -64.9 };
const chunk = WORLD_SCENERY_CATALOG.chunks().find((c) => c.bounds.minX <= START.x && START.x <= c.bounds.maxX && c.bounds.minZ <= START.z && START.z <= c.bounds.maxZ)!;

type Views = readonly (readonly [EntityId, SceneryItem])[];
const viewsOf = (tier: "far" | "near", keep: (s: SceneryItem) => boolean): Views =>
  WORLD_SCENERY_CATALOG.itemsOf(chunk.id, tier).flatMap((s, i) => (keep(s) && isMapView(s.view) ? [[WORLD_SCENERY_CATALOG.viewId(chunk.id, tier, i), s] as const] : []));
const BUILT = viewsOf("far", (s) => s.view.kind === "building" || s.view.kind === "terrain");
const FURNITURE = viewsOf("near", (s) => s.view.kind === "street-props");

const city = () => {
  const scene = new Scene(new NullEngine());
  const c = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
  c.setProps(props);
  return { scene, c };
};
const enter = (c: MapCity, views: Views) => {
  for (const [id, s] of views) c.spawn(id, s.view as MapView, s.at);
  c.flush();
};
const leave = (c: MapCity, views: Views) => {
  for (const [id] of [...views].reverse()) c.despawn(id);
  c.flush();
};

/** The detailed facades round the start once built: each near mesh's vertex count and coordinate sum. */
const facades = (c: MapCity): Map<string, string> => {
  const eye = { ...START, y: groundY(START.x, START.z) + 1.7 };
  for (let k = 0; k < 200 && (k < 2 || c.waiting > 0); k++) c.update(1 / 60, eye, false);
  const out = new Map<string, string>();
  for (const m of c.meshes) {
    if (!m.name.startsWith("map-near-")) continue;
    const p = m.getVerticesData("position")!;
    let s = 0;
    for (let i = 0; i < p.length; i += 3) s += p[i]! * 1.3 + p[i + 1]! * 0.7 + p[i + 2]!;
    out.set(m.name, `${p.length / 3}:${s.toFixed(2)}`);
  }
  return out;
};

/** One map city through a run of entries and exits, its detailed facades at the end. */
const facadesAfter = (run: (c: MapCity) => void): Map<string, string> => {
  const { scene, c } = city();
  run(c);
  const f = facades(c);
  scene.dispose();
  return f;
};

describe("the map city's facades and the furniture by them, in any order (ADR-0115 point 5)", () => {
  // The two pictures the orders are held to, built once as the file's fixture: each order is then a
  // test of its own (the five runs in one test took 13-17 s on CI, 6.12; ADR-0083).
  let once = new Map<string, string>();
  let buildingsOnly = new Map<string, string>();
  beforeAll(() => {
    once = facadesAfter((c) => enter(c, [...BUILT, ...FURNITURE]));
    buildingsOnly = facadesAfter((c) => enter(c, BUILT));
  }, 60_000);

  it("are shaped by the furniture: without it the facades are others", () => {
    expect(BUILT.length).toBeGreaterThan(50);
    expect(FURNITURE.length).toBeGreaterThan(0);
    expect(once.size).toBeGreaterThan(0);
    expect(buildingsOnly).not.toEqual(once);
  });

  it("are the same with the furniture entered first", () => {
    const got = facadesAfter((c) => {
      enter(c, FURNITURE);
      enter(c, BUILT);
    });
    expect(got).toEqual(once);
  });

  it("are the same after the furniture went and came back", () => {
    const got = facadesAfter((c) => {
      enter(c, [...BUILT, ...FURNITURE]);
      facades(c);
      leave(c, FURNITURE);
      facades(c);
      enter(c, FURNITURE);
    });
    expect(got).toEqual(once);
  });

  it("are those of the buildings alone after the furniture went", () => {
    const got = facadesAfter((c) => {
      enter(c, [...BUILT, ...FURNITURE]);
      facades(c);
      leave(c, FURNITURE);
    });
    expect(got).toEqual(buildingsOnly);
  });
});
