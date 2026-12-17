// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { TAKEAWAY_MODEL } from "../src/renderer/loot-takeaway";
import { buildLootBag } from "../src/renderer/props";

/**
 * The loot bag (ADR-0015) as a real duffel (`docs/zasady-lokacji.md` §9; the Hebi bag on the pavilion's roof,
 * `docs/lokacje/alchemia-pawilon-dach.md`): a canvas cylinder lying on the ground with its rims, zip, handles and
 * strap in one mesh, the rarity's neon strip on its side, two meshes as before.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);

describe("the loot bag", () => {
  it("is a duffel of one mesh on the ground with its rarity strip, two meshes as the capsule was", () => {
    const at = new Vector3(10, 2, -3);
    const view = buildLootBag(scene, materials, "bag-test", { kind: "loot", style: "bag", best: "rare" }, at);
    const meshes = view.root.getChildMeshes(true) as Mesh[];
    expect(meshes).toHaveLength(2);
    const [body] = view.casters;
    expect(body!.isPickable).toBe(true);
    expect(view.glowing).toHaveLength(1);
    body!.computeWorldMatrix(true);
    body!.refreshBoundingInfo();
    const { minimumWorld: lo, maximumWorld: hi } = body!.getBoundingInfo().boundingBox;
    // Lying on the ground, half a metre long and a hand under 0.3 m high with its handles, the strap slack beside it.
    expect(lo.y - at.y).toBeGreaterThan(-0.02);
    expect(lo.y - at.y).toBeLessThan(0.02);
    expect(hi.y - at.y).toBeGreaterThan(0.24);
    expect(hi.y - at.y).toBeLessThan(0.35);
    expect(hi.x - lo.x).toBeGreaterThan(0.5);
    expect(hi.x - lo.x).toBeLessThan(0.7);
    // Many more faces than the 10-sided capsule: rims, zip, handles and strap.
    expect(body!.getTotalIndices() / 3).toBeGreaterThan(300);
    view.root.dispose();
  });

  it("a takeaway bag is Blender's model of loot-props.glb standing on the ground, the rarity's strip across it (ADR-0119 E3 part 4)", () => {
    const bytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/loot-props.glb", import.meta.url));
    const props = parseCityProps(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    const model = props.models.get(TAKEAWAY_MODEL)!;
    expect(model).toBeDefined();
    // On the palette of the other props files: the app merges it with them (a mismatch would throw).
    const room = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-props.glb", import.meta.url));
    expect(mergeCityProps(parseCityProps(room.buffer.slice(room.byteOffset, room.byteOffset + room.byteLength) as ArrayBuffer), props).models.get(TAKEAWAY_MODEL)).toBe(model);
    const at = new Vector3(10, 2, -3);
    const view = buildLootBag(scene, materials, "takeaway-test", { kind: "loot", style: "takeaway", best: "epic" }, at, props);
    expect(view.root.getChildMeshes(true)).toHaveLength(2);
    const [body] = view.casters;
    expect(body!.isPickable).toBe(true);
    expect(body!.getTotalVertices()).toBe(model.positions.length / 3);
    body!.computeWorldMatrix(true);
    body!.refreshBoundingInfo();
    const { minimumWorld: lo, maximumWorld: hi } = body!.getBoundingInfo().boundingBox;
    // A paper bag 24 x 14 cm standing on its foot, its pail's handle some 0.42 m up: smaller than the duffel.
    expect(Math.abs(lo.y - at.y)).toBeLessThan(0.01);
    expect(hi.y - at.y).toBeGreaterThan(0.38);
    expect(hi.y - at.y).toBeLessThan(0.46);
    expect(hi.x - lo.x).toBeLessThan(0.3);
    expect(hi.z - lo.z).toBeLessThan(0.18);
    // The strip shows on both broad sides: through the bag, a hair deeper than it.
    const strip = view.glowing[0]!;
    strip.computeWorldMatrix(true);
    strip.refreshBoundingInfo();
    const s = strip.getBoundingInfo().boundingBox;
    expect(s.minimumWorld.z).toBeLessThan(lo.z + 0.01);
    expect(s.maximumWorld.z).toBeGreaterThan(hi.z - 0.01);
    view.root.dispose();
  });

  it("a takeaway bag before the props files load is a box of its size, not a duffel", () => {
    const at = new Vector3(0, 0, 0);
    const view = buildLootBag(scene, materials, "takeaway-bare", { kind: "loot", style: "takeaway", best: null }, at);
    const [body] = view.casters;
    body!.computeWorldMatrix(true);
    body!.refreshBoundingInfo();
    const { minimumWorld: lo, maximumWorld: hi } = body!.getBoundingInfo().boundingBox;
    expect(lo.y).toBeCloseTo(0, 3);
    expect(hi.x - lo.x).toBeLessThan(0.3);
    view.root.dispose();
  });
});
