// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId } from "@seki/core";
import { type SceneryItem, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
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

describe("the map city's facades and the furniture by them, in any order (ADR-0115 point 5)", () => {
  it("are the same after two orders of entry and after the furniture went and came back", () => {
    expect(BUILT.length).toBeGreaterThan(50);
    expect(FURNITURE.length).toBeGreaterThan(0);
    const runs = {
      once: (c: MapCity) => enter(c, [...BUILT, ...FURNITURE]),
      furnitureFirst: (c: MapCity) => {
        enter(c, FURNITURE);
        enter(c, BUILT);
      },
      outAndIn: (c: MapCity) => {
        enter(c, [...BUILT, ...FURNITURE]);
        facades(c);
        leave(c, FURNITURE);
        facades(c);
        enter(c, FURNITURE);
      },
      buildingsOnly: (c: MapCity) => enter(c, BUILT),
      furnitureGone: (c: MapCity) => {
        enter(c, [...BUILT, ...FURNITURE]);
        facades(c);
        leave(c, FURNITURE);
      },
    };
    const got = Object.fromEntries(
      Object.entries(runs).map(([name, run]) => {
        const { scene, c } = city();
        run(c);
        const f = facades(c);
        scene.dispose();
        return [name, f];
      }),
    );
    expect(got.once!.size).toBeGreaterThan(0);
    // The furniture shapes the facades here: without it they are others.
    expect(got.buildingsOnly).not.toEqual(got.once);
    expect(got.furnitureFirst).toEqual(got.once);
    expect(got.outAndIn).toEqual(got.once);
    expect(got.furnitureGone).toEqual(got.buildingsOnly);
  });
});
