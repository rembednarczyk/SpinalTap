// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Constants, GlowLayer, type Mesh, MultiMaterial, Scene, type ShaderMaterial } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { CloseUpPool } from "../src/renderer/vehicle-closeups";
import { DRIVING_TINT, GLASS_TINT_KIND, fadeAt, glassAlpha } from "../src/renderer/vehicle-glass";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { pickVariant } from "../src/renderer/vehicle-variants";
import { VEHICLE_LOD, streetVehicles } from "../src/renderer/vehicle-views";

/**
 * ADR-0131 stage 3b: the close-ups' panes (`VehicleTemplate.glass`, stage 3a) drawn clear in a sub-mesh of their own
 * on the scene's glass, every look at once: tinted as their file says on parked cars and hers (0.25 ahead of the
 * B-pillar, 0.65 behind it), 0.85 on the other driving cars, opaque as the near version's from 60% of the close-ups'
 * reach to its end. Before it a pool was one sub-mesh on its look's material: the panes the body's dark paint.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const props = mergeCityProps(mergeCityProps(parseCityProps(bytesOf("city-props.glb")), parseCityProps(bytesOf("vehicle-props.glb"))), parseCityProps(bytesOf("vehicles/veh-porsche.glb")));
const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);
const porsche = [...Array(200).keys()].filter((i) => pickVariant("sedan", i, has)?.key === "veh-porsche");
const at = (x: number, z: number): Transform => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });
const R = Math.fround;

/** Two Porsches 5 m off the camera, driving or parked, at a quality; her at the wheel of the first when `chased`; with a glow layer when `glowing`. */
const street = async (quality: "high" | "medium" | "low", parked: boolean, chased: boolean, glowing = false) => {
  const scene = new Scene(new NullEngine());
  const glow = glowing ? new GlowLayer("glow", scene) : null;
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const target = chased ? { ...at(0, 5), seat: "driver" as const } : null;
  const views = streetVehicles({ scene, kit: () => city, glow, eye: () => ({ x: 0, z: 0 }), quality, closeUps: { url: (n) => `vehicles/${n}.glb`, fetch: (u) => Promise.resolve(bytesOf(u)) } }, { cameraTargetTransform: target });
  const flag = parked ? { parked: true as const } : {};
  views.spawn(1, { kind: "vehicle", model: "sedan", tint: porsche[0]!, ...flag }, at(0, 5));
  views.spawn(2, { kind: "vehicle", model: "sedan", tint: porsche[1]!, ...flag }, at(4, 3));
  views.update(1 / 60);
  await views.closeUpFiles?.settled();
  for (let i = 0; i < 3; i++) views.update(1 / 60);
  const mesh = scene.getMeshByName(`${parked ? "parked" : "vehicles"}-hi-veh-porsche`) as Mesh | null;
  return { scene, views, mesh, glow };
};

/** The first two places' sets of tints in the pool's glass tint buffer, of its `places`. */
const tintsByPlace = (mesh: Mesh, places: number): number[][] => {
  const t = Float32Array.from(mesh.getVerticesData(GLASS_TINT_KIND)!);
  const verts = mesh.getTotalVertices() / places;
  return [0, 1].map((p) => [...new Set(t.subarray(p * verts, (p + 1) * verts))].sort());
};

describe("the close-ups' clear glass (ADR-0131 stage 3b)", () => {
  it("draws a pool's panes in a sub-mesh of their own on the glass: the two sub-meshes share its indices with none left over", async () => {
    const { views, mesh } = await street("high", true, false);
    expect(mesh?.isEnabled()).toBe(true);
    const indices = mesh!.getIndices()!;
    const [body, glass] = mesh!.subMeshes;
    expect(mesh!.subMeshes.length).toBe(2);
    expect([body!.indexStart, body!.indexCount + glass!.indexCount, glass!.indexStart]).toEqual([0, indices.length, body!.indexCount]);
    expect([body!.materialIndex, glass!.materialIndex]).toEqual([0, 1]);
    // The panes' sub-mesh: each place's panes (the file's range), the body's the rest; the glass the scene's.
    const hi = closeUpTemplate(kit, parseCityProps(bytesOf("vehicles/veh-porsche-hi.glb")), "veh-porsche-hi", "sedan", 0)!;
    expect(glass!.indexCount).toBe(VEHICLE_LOD.high.high * hi.glass!.range[1]);
    const multi = mesh!.material as MultiMaterial;
    expect(multi).toBeInstanceOf(MultiMaterial);
    expect(multi.subMaterials[1]).toBe(views.glass!.material);
    expect(multi.subMaterials[0]).not.toBe(views.glass!.material);
    // Each culled within the fleet's bounds (the cars 3 to 5 m ahead), not those of the vertices folded at the origin when laid out.
    for (const s of [body!, glass!]) expect(s.getBoundingInfo().boundingBox.maximumWorld.z).toBeGreaterThan(5);
  });

  it("makes the sub-meshes again each time the pool is laid out (Babylon's `setIndices` leaves one)", () => {
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
    const hi = closeUpTemplate(kit, parseCityProps(bytesOf("vehicles/veh-datsun-hi.glb")), "veh-datsun-hi", "sedan", 0)!;
    const pool = new CloseUpPool(scene, "t", null, () => true);
    const glassMaterial = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high" }, { cameraTargetTransform: null }).glass!.material;
    for (const places of [3, 2]) {
      pool.layout(hi, places, city.material, glassMaterial);
      const mesh = scene.getMeshByName("t") as Mesh;
      expect(mesh.subMeshes.map((s) => [s.indexStart, s.indexCount])).toEqual([
        [0, places * (hi.indices.length - hi.glass!.range[1])],
        [places * (hi.indices.length - hi.glass!.range[1]), places * hi.glass!.range[1]],
      ]);
    }
    // Without the glass (or a close-up without panes): one sub-mesh, its look's material, no tint.
    pool.layout(hi, 2, city.material, null);
    const mesh = scene.getMeshByName("t") as Mesh;
    expect([mesh.subMeshes.length, mesh.material === city.material, pool.glassTints, mesh.isVerticesDataPresent(GLASS_TINT_KIND)]).toEqual([1, true, null, false]);
  });

  it("is transparent glass: premultiplied alpha, no depth written, faces turned away culled, no texture to glow", async () => {
    const { views } = await street("high", true, false);
    const m = views.glass!.material as ShaderMaterial & { emissiveTexture?: unknown };
    expect([m.needAlphaBlending(), m.alphaMode, m.disableDepthWrite, m.backFaceCulling, m.emissiveTexture]).toEqual([true, Constants.ALPHA_PREMULTIPLIED, true, true, undefined]);
    // A pane's alpha: its tint seen square on, mirror past it at a grazing look; 1 once faded.
    expect(glassAlpha(0.25, 1)).toBeCloseTo(0.25, 6);
    expect(glassAlpha(0.25, 0)).toBeCloseTo(0.85, 6);
    expect(glassAlpha(0.65, 1, 1)).toBe(1);
  });

  // 20.12: the glow layer drew every sub-mesh of the pools it holds, the panes too (in its neutral colour), one draw a
  // pool more than ADR-0131 counted (`npr-perf`: up to 8 calls more where it counted 2).
  it("keeps the panes out of the glow layer: it draws a pool's body, not its glass", async () => {
    const { scene, mesh, glow } = await street("high", true, false, true);
    const drawn: string[] = [];
    glow!.onBeforeRenderMeshToEffect.add((m) => drawn.push(m.name));
    const eye = new FreeCamera("eye", new Vector3(0, 1.5, -2), scene);
    eye.setTarget(new Vector3(0, 1, 5));
    scene.activeCamera = eye;
    scene.render();
    expect(mesh!.subMeshes.length).toBe(2);
    expect(drawn.filter((n) => n === mesh!.name).length).toBe(1);
  });

  it("turns the panes opaque from 60% of the close-ups' reach to its end: 27 to 45 m at High, 21 to 35 at Medium", () => {
    expect([fadeAt(26.9, 45), fadeAt(27.1, 45) > 0, fadeAt(44.9, 45) < 1, fadeAt(45, 45), fadeAt(60, 45)]).toEqual([0, true, true, 1, 1]);
    expect([fadeAt(20.9, 35), fadeAt(21.1, 35) > 0, fadeAt(34.9, 35) < 1, fadeAt(35, 35)]).toEqual([0, true, true, 1]);
    expect(fadeAt(36, 45)).toBeCloseTo(0.5, 6);
  });

  it("has no glass at Low: no close-ups, its panes the near version's dark ones (the user's decision of 18.12)", async () => {
    const low = await street("low", true, false);
    expect([low.views.glass, low.mesh]).toEqual([null, null]);
    const medium = await street("medium", true, false);
    expect(medium.views.glass).not.toBeNull();
    expect(medium.mesh!.subMeshes.length).toBe(2);
  });

  it("tints a parked car's panes as its file: 0.25 ahead of the B-pillar, 0.65 behind it", async () => {
    const { mesh } = await street("high", true, false);
    // Of 12 places two held.
    expect(tintsByPlace(mesh!, VEHICLE_LOD.high.high)).toEqual([[0, R(0.25), R(0.65)], [0, R(0.25), R(0.65)]].map((s) => s.sort()));
  });

  it("darkens a driving car's panes to 0.85 but hers: hers 0.25 and 0.65", async () => {
    const chased = await street("high", false, true);
    const places = tintsByPlace(chased.mesh!, VEHICLE_LOD.high.driving).map((s) => JSON.stringify(s));
    expect(places.sort()).toEqual([JSON.stringify([0, R(0.25), R(0.65)].sort()), JSON.stringify([0, R(DRIVING_TINT)])].sort());
    expect(DRIVING_TINT).toBe(0.85);
    // On foot: every driving car's dark.
    const foot = await street("high", false, false);
    expect(tintsByPlace(foot.mesh!, VEHICLE_LOD.high.driving)).toEqual([
      [0, R(0.85)],
      [0, R(0.85)],
    ]);
  });
});
