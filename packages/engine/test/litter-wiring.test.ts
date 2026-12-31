import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId } from "@seki/core";
import { WORLD_SCENERY_CATALOG } from "@seki/sim";
import { expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { grownStyleAt, leafyAt, treeStyleAt } from "../src/renderer/mapcity/prop-shapes";
import { MapCity, type MapView, isMapView } from "../src/renderer/mapcity/map-city";

/* The city tells its furniture where the drawn ground is, so the leaves lie under the generator's trees in the game (ADR-0143 P3g). */

const START = { x: 319.6, z: -64.9 };
const chunk = WORLD_SCENERY_CATALOG.chunks().find((c) => c.bounds.minX <= START.x && START.x <= c.bounds.maxX && c.bounds.minZ <= START.z && START.z <= c.bounds.maxZ)!;
const ground = WORLD_SCENERY_CATALOG.itemsOf(chunk.id, "far").flatMap((s, i) => (s.view.kind === "terrain" && isMapView(s.view) ? [[WORLD_SCENERY_CATALOG.viewId(chunk.id, "far", i), s] as const] : []));

it("a tree of the generator on the city's ground has leaves under it, none before the ground is there", () => {
  const drawn = (withGround: boolean): number => {
    const scene = new Scene(new NullEngine());
    const c = new MapCity({ scene, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, dusk: true, neons: true }), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    if (withGround) for (const [id, s] of ground) c.spawn(id, s.view as MapView, s.at);
    c.flush();
    const [x, z] = Array.from({ length: 40 }, (_, i) => [START.x + i * 1.3, START.z] as const).find(([a, b]) => treeStyleAt(a, b) === 0 && !leafyAt(a, b) && grownStyleAt(a, b) > 1)!;
    const y = withGround ? c.heightAt(x, z)! : 0;
    c.spawn(9_999_999 as EntityId, { kind: "street-props", items: [{ prop: "tree", x: 0, y: 0, z: 0, yaw: 0, variant: 0 }] } as unknown as MapView, { x, y, z });
    c.flush();
    for (let k = 0; k < 200 && (k < 2 || c.waiting > 0); k++) c.update(1 / 60, { x: x + 8, y: y + 1.7, z }, false);
    const n = c.meshes.filter((m) => /^props-[-\d]/.test(m.name)).reduce((s, m) => s + m.getTotalVertices(), 0);
    scene.getEngine().dispose();
    return n;
  };
  const bare = drawn(false);
  expect(bare).toBeGreaterThan(5000);
  expect(drawn(true)).toBeGreaterThan(bare + 300);
});
