// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { VEHICLE_MODELS, VEHICLE_SIZE, type VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Material, MultiMaterial, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { kitUvs, mergeCityProps, parseCityProps, triangleCount } from "../src/renderer/city-props";
import { PAINTS, type VehicleTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import { TROLLEY_LIVERY, VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";
import { VEHICLE_LOD, VehicleViews } from "../src/renderer/vehicle-views";

/** A close-up pool's body's material: the first of its two since its panes have their own (ADR-0131 stage 3b). */
const bodyOf = (m: Material | null): Material | null => (m instanceof MultiMaterial ? (m.subMaterials[0] ?? null) : m);

/**
 * The street's vehicles of ADR-0058 stage 4: `vehicle-props.glb` (CC-BY cars of the user's second
 * pack, CC0 Kenney and Quaternius), the looks the renderer picks for the sim's bodies, and their
 * near, phone and far versions fitted to those bodies (collision and size stay the sim's).
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(file("city-kit.glb"));
const vehicleBytes = file("vehicle-props.glb");
const vehicles = parseCityProps(vehicleBytes);
/** Its close-ups in files of their own (ADR-0131, 18.12), the Kozioł's loaded with it. */
const hiFile = parseCityProps(file("vehicles/veh-koziol-hi.glb"));
/** The looks with files of their own (4.12, `city/vehicles/<look>.glb`), loaded with the props. */
const looks = mergeCityProps(mergeCityProps(parseCityProps(file("vehicles/veh-porsche.glb")), parseCityProps(file("vehicles/veh-datsun.glb"))), mergeCityProps(parseCityProps(file("vehicles/veh-tessen.glb")), parseCityProps(file("vehicles/veh-cyber.glb"))));
const props = mergeCityProps(mergeCityProps(parseCityProps(file("city-props.glb")), mergeCityProps(vehicles, hiFile)), looks);
/** A look's models in its file: the props file's, or the look's own. */
const fileOf = (key: string) => (looks.models.has(key) ? looks : vehicles);
const look = { data: props, uvs: kitUvs(props, kit) };
const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);

const extent = (t: VehicleTemplate) => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < t.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, t.positions[i + k]!);
      max[k] = Math.max(max[k]!, t.positions[i + k]!);
    }
  }
  return { min, max };
};

describe("vehicle-props.glb (ADR-0058 stage 4)", () => {
  it("has every look of every body with its phone and far versions, each fitted to its own body in the file", () => {
    for (const model of VEHICLE_MODELS) {
      for (const v of VEHICLE_VARIANTS[model]) {
        expect(has(v.key), v.key).toBe(true);
        // The body the file fits it to (the sports car a hatchback's): the renderer fits it to the vehicle's own.
        const own = v.key.startsWith("veh-") ? (fileOf(v.key).models.get(v.key)!.styles[0]!.slice(4) as typeof model) : model;
        const size = VEHICLE_SIZE[own];
        const hi = hiFile.models.has(`${v.key}-hi`) ? [`${v.key}-hi`] : [];
        for (const k of [`${v.key}-lite`, `${v.key}-far`, ...(v.key.startsWith("veh-") ? [v.key] : []), ...hi]) {
          const m = (hiFile.models.has(k) ? hiFile : fileOf(v.key)).models.get(k)!;
          expect(m, k).toBeDefined();
          // Across and along exactly the body's; never above it.
          expect(m.size.x, k).toBeCloseTo(size.width, 2);
          expect(m.size.z, k).toBeCloseTo(size.length, 2);
          expect(m.size.y, k).toBeLessThanOrEqual(size.height + 1e-3);
          expect(m.size.y, k).toBeGreaterThan(size.height * 0.6);
        }
        if (v.key.startsWith("veh-")) expect(VEHICLE_SIZE[own], v.key).toBeDefined();
      }
    }
  });

  it("is light: near up to 2500 triangles, the sports car's close-up up to 12000, the phone's up to 350, far ones under 200, a file under 1600 KiB, on the props' palette", () => {
    // Decisions of the user: the sports car close up (`-hi`) at some 4 thousand triangles (19.11), then whole, 11.4 thousand, as the
    // player's car is in plain view (21.11); the file grows with it (845 to 1450 KiB).
    expect(vehicleBytes.byteLength).toBeLessThan(1600 * 1024);
    expect(vehicles.swatches).toEqual(props.swatches);
    expect(hiFile.swatches).toEqual(props.swatches);
    expect(triangleCount(hiFile.models.get("veh-koziol-hi")!)).toBeGreaterThan(11000);
    for (const m of [...vehicles.models.values(), ...hiFile.models.values()]) {
      const cap = m.key.endsWith("-far") ? 200 : m.key.endsWith("-lite") ? 350 : m.key.endsWith("-hi") ? 12000 : 2500;
      expect(triangleCount(m), m.key).toBeLessThanOrEqual(cap);
      expect(m.key).toMatch(/^(veh|car)-[a-z-]+$/);
      for (const i of m.indices) expect(i).toBeLessThan(m.positions.length / 3);
    }
    const json = new TextDecoder().decode(new Uint8Array(vehicleBytes, 20, new DataView(vehicleBytes, 12, 4).getUint32(0, true)));
    for (const id of ["sketchfab-cyberpunk-car", "sketchfab-dirty-car"]) expect(json).toContain(`"credit":"${id}"`);
  });

  it("names in `sources.json` only the looks the file has, each under its pack", () => {
    const sources = (JSON.parse((readFileSync as (url: URL, enc: string) => string)(new URL("../../../tools/assets/sources.json", import.meta.url), "utf8")) as {
      sources: { id: string; used?: string[] }[];
    }).sources;
    const used = sources.flatMap((s) => (s.used ?? []).filter((k) => k.startsWith("veh-")).map((k) => ({ id: s.id, k })));
    expect(used.map((u) => u.k).sort()).toEqual([...vehicles.models.keys(), ...looks.models.keys()].filter((k) => k.startsWith("veh-") && !/-(lite|far|hi)$/.test(k)).sort());
    expect(used.find((u) => u.k === "veh-koziol")!.id).toBe("sketchfab-cyberpunk-car");
    expect(used.find((u) => u.k === "veh-trolleybus")!.id).toBe("sketchfab-city-bus-5236");
    expect(used.find((u) => u.k === "veh-porsche")!.id).toBe("sketchfab-porsche-911-930-turbo");
    expect(used.find((u) => u.k === "veh-datsun")!.id).toBe("sketchfab-datsun-240k-gt");
    expect(used.find((u) => u.k === "veh-tessen")!.id).toBe("sketchfab-merc-hovercar");
    expect(used.find((u) => u.k === "veh-cyber")!.id).toBe("sketchfab-cyberpunk-hovercar");
  });
});

describe("vehicle looks (ADR-0058 stage 4)", () => {
  it("picks a body's look from its seed, the same every time, every look in turn", () => {
    for (const model of VEHICLE_MODELS) {
      const seen = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const v = pickVariant(model, i * 7919, has)!;
        expect(v, model).not.toBeNull();
        expect(pickVariant(model, i * 7919, has)).toBe(v);
        seen.add(v.key);
      }
      expect([...seen].sort(), model).toEqual(VEHICLE_VARIANTS[model].map((v) => v.key).sort());
    }
  });

  it("keeps the kit's cars and the procedural trolleybus before the file has loaded", () => {
    const kitOnly = (k: string) => kit.models.has(k);
    // Before the file: no look of its own, the kit's car of the body (every body's look is the file's sports car).
    for (let i = 0; i < 100; i++) expect(pickVariant("sedan", i, kitOnly)).toBeNull();
    expect(vehicleTemplates(kit, "sedan", 0, { props: null, variant: null })).not.toBeNull();
    expect(pickVariant("trolleybus", 3, kitOnly)).toBeNull();
    const pair = vehicleTemplates(kit, "trolleybus", 0, { props: null, variant: null })!;
    expect(extent(pair.near).max[1]).toBeGreaterThan(5.8);
  });

  it("draws every look within its body: wheels on the ground, the far one lighter, the phone's lighter still", () => {
    for (const model of VEHICLE_MODELS) {
      const size = VEHICLE_SIZE[model];
      for (const variant of VEHICLE_VARIANTS[model]) {
        const pair = vehicleTemplates(kit, model, 2, { props: look, variant })!;
        const lite = vehicleTemplates(kit, model, 2, { props: look, variant, lite: true })!;
        for (const [name, t] of [["near", pair.near], ["far", pair.far], ["lite", lite.near]] as const) {
          const { min, max } = extent(t);
          const at = `${variant.key} ${name}`;
          // The trolleybus's neon strips stand 3 cm off its sides, as they always have.
          expect(max[0]! - min[0]!, at).toBeLessThanOrEqual(size.width + (model === "trolleybus" ? 0.07 : 0.01));
          expect(max[2]! - min[2]!, at).toBeGreaterThan(size.length * 0.98);
          expect(max[2]! - min[2]!, at).toBeLessThanOrEqual(size.length + 0.05);
          expect(min[1]!, at).toBeGreaterThan(-0.01);
          expect(min[1]!, at).toBeLessThan(0.05);
          // The trolleybus's booms reach up to the wires; anything else stays in its body.
          if (model === "trolleybus" && name !== "far") expect(max[1]!, at).toBeGreaterThan(5.8);
          else expect(max[1]!, at).toBeLessThanOrEqual(size.height + 1e-3);
        }
        expect(pair.far.indices.length, variant.key).toBeLessThan(pair.near.indices.length / 3);
        expect(lite.near.indices.length, variant.key).toBeLessThan(pair.near.indices.length);
      }
    }
  });

  it("lights the front of every look's near, phone and far versions with its headlights (G-250: the sports car's had none)", () => {
    const [hu, hv] = swatchUv(kit, "headlight");
    const lit = (t: VehicleTemplate) =>
      Array.from({ length: t.vertexCount }, (_, v) => v)
        .filter((v) => Math.abs(t.uvs[v * 2]! - hu) < 1e-4 && Math.abs(t.uvs[v * 2 + 1]! - hv) < 1e-4)
        .map((v) => t.positions[v * 3 + 2]!);
    // The looks the street draws, and the old saloon the props file still carries (the glitch's second car).
    const looks: [VehicleModel, string][] = [...VEHICLE_MODELS.flatMap((m) => VEHICLE_VARIANTS[m].map((v) => [m, v.key] as [VehicleModel, string])), ["sedan", "veh-dirty"]];
    for (const [model, key] of looks) {
      const variant = { key, weight: 1 };
      const pair = vehicleTemplates(kit, model, 2, { props: look, variant })!;
      const lite = vehicleTemplates(kit, model, 2, { props: look, variant, lite: true })!;
      for (const [name, t] of [["near", pair.near], ["far", pair.far], ["lite", lite.near]] as const) {
        const z = lit(t);
        expect(z.length, `${key} ${name}`).toBeGreaterThan(0);
        // In the front fifth of the body, facing the road ahead.
        expect(Math.min(...z), `${key} ${name}`).toBeGreaterThan(extent(t).max[2]! - VEHICLE_SIZE[model].length / 5);
      }
    }
  });

  it("paints a car with its paint and the trolleybus with Lublin's livery", () => {
    const colours = (t: VehicleTemplate) => new Set(Array.from({ length: t.vertexCount }, (_, v) => [0, 1, 2].map((k) => Math.round(t.colors[v * 4 + k]! * 255)).join(",")));
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
    const dirty = vehicleTemplates(kit, "sedan", 1, { props: look, variant: { key: "veh-dirty", weight: 1 } })!;
    expect([...colours(dirty.near)]).toEqual([hex(PAINTS[1])]);
    const busNear = vehicleTemplates(kit, "trolleybus", 0, { props: look, variant: VEHICLE_VARIANTS.trolleybus[0] })!.near;
    const bus = colours(busNear);
    for (const c of Object.values(TROLLEY_LIVERY)) expect(bus.has(hex(c)), c).toBe(true);
    // Lublin 2077's neon on it only as a thin line along the roof's edge, in the red band, off MPK's white and green (4.12).
    const [cu, cv] = swatchUv(kit, "neon-cyan");
    const neon = Array.from({ length: busNear.vertexCount }, (_, v) => v)
      .filter((v) => Math.abs(busNear.uvs[v * 2]! - cu) < 1e-4 && Math.abs(busNear.uvs[v * 2 + 1]! - cv) < 1e-4)
      .map((v) => busNear.positions[v * 3 + 1]!);
    expect(neon.length).toBeGreaterThan(0);
    expect(Math.min(...neon)).toBeGreaterThan(2.62);
    expect(Math.max(...neon) - Math.min(...neon)).toBeLessThan(0.025);
    // Every vehicle but the trolleybus wears the sports car (19.11), the sedans and hatchbacks the Porsche 930 too; the
    // Datsun 240K GT has its own body (4.12; a third of the sedans before); the taxis are amber whatever their seed.
    const cars: Partial<Record<string, string[]>> = { sedan: ["veh-koziol", "veh-porsche"], hatchback: ["veh-koziol", "veh-porsche"], datsun: ["veh-datsun"] };
    for (const model of VEHICLE_MODELS) if (model !== "trolleybus") expect(VEHICLE_VARIANTS[model].map((v) => v.key)).toEqual(cars[model] ?? ["veh-koziol"]);
    expect(VEHICLE_VARIANTS.taxi[0]!.paint).toBe(4);
  });
});

describe("vehicle views with the vehicles' file (ADR-0058 stage 4)", () => {
  /** The looks' close-up files (4.12) as the browser would fetch them, off the disk. */
  const closeUps = { url: (name: string) => `vehicles/${name}.glb`, fetch: (url: string) => Promise.resolve(file(url)) };
  const verts = (scene: Scene, name: string) => scene.getMeshByName(name)?.getTotalVertices() ?? 0;
  const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });

  it("takes the looks once the props have loaded, the phone's versions on low, in one mesh (and the close-ups' own while one is shown)", () => {
    const counts: Record<string, number> = {};
    for (const quality of ["high", "low"] as const) {
      const scene = new Scene(new NullEngine());
      const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
      const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality });
      VEHICLE_MODELS.forEach((model: VehicleModel, i) => views.spawn(i + 1, { kind: "vehicle", model, tint: 40 + i, parked: true }, at(i * 15, 10)));
      views.update();
      const before = verts(scene, "parked");
      city.setProps(props);
      views.update();
      expect(views.stats).toMatchObject({ parked: VEHICLE_MODELS.length, meshes: views.stats.high > 0 ? 2 : 1 });
      counts[`${quality}:before`] = before;
      counts[quality] = verts(scene, "parked");
    }
    expect(counts.high).not.toBe(counts["high:before"]);
    expect(counts.low).toBeLessThan(counts.high!);
  });

  it("draws the close-up whole on its own skin, the original's texture in the kit's code, its paint on every vertex (user's notes of 21.11)", () => {
    const hi = hiFile.models.get("veh-koziol-hi")!;
    expect(hi.skin).toBe("veh-koziol");
    expect(hiFile.skins?.get("veh-koziol")?.color.length).toBeGreaterThan(100_000);
    expect(hiFile.skins?.get("veh-koziol")?.glow).not.toBeNull();
    // Its UVs spread over its texture, at 16 bits: not the palette's swatch corners.
    expect(new Set(Array.from(hi.uvs, (u) => Math.round(u * 1000))).size).toBeGreaterThan(500);
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
    city.setProps(props);
    const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high" });
    for (let i = 0; i < 4; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: 7 + i, parked: true }, at(0, 5 + i * 3));
    views.update();
    expect(views.stats.high).toBeGreaterThan(0);
    const closeUps = scene.getMeshByName("parked-hi-veh-koziol")!;
    expect(closeUps.isEnabled()).toBe(true);
    expect(bodyOf(closeUps.material)).toBe(city.skinMaterial("veh-koziol"));
    expect(bodyOf(closeUps.material)).not.toBe(city.material);
  });

  it("puts the close-up on the nearest few of the nearest's look only, as many as the pool's places, none on phones; a car leaving gives its place to the next", async () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const scene = new Scene(new NullEngine());
      const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
      city.setProps(props);
      let eye = { x: 0, z: 0 };
      const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => eye, quality, closeUps });
      // Thirty parked cars in a row, 2 m apart from 5 m off the eye; the looks' own close-up files come in a moment.
      for (let i = 0; i < 30; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: 7 + i, parked: true }, at(0, 5 + i * 2));
      views.update();
      await views.closeUpFiles!.settled();
      views.update();
      const lod = VEHICLE_LOD[quality];
      // All of one look (one pool drawn per fleet): the nearest's, the first car's.
      const lookOf = (i: number) => pickVariant("sedan", 7 + i, has)?.key;
      const within = Array.from({ length: 30 }, (_, i) => i).filter((i) => 5 + i * 2 <= lod.highReach && lookOf(i) === lookOf(0)).length;
      expect(views.stats.high, quality).toBe(Math.min(lod.high, within));
      expect(views.stats.meshes, quality).toBe(lod.high > 0 ? 2 : 1);
      expect(views.stats.near, quality).toBe(Array.from({ length: 30 }, (_, i) => 5 + i * 2).filter((d) => d <= lod.near).length);
      // The eye moves along the row: the close-ups follow it, never more than the places.
      eye = { x: 0, z: 40 };
      views.update();
      expect(views.stats.high, quality).toBeLessThanOrEqual(lod.high);
      if (quality !== "low") expect(views.stats.high, quality).toBeGreaterThan(0);
    }
  });

  it("puts the close-up on the nearest of the driving cars too (the player's own), as many as their pool's places", async () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const scene = new Scene(new NullEngine());
      const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
      city.setProps(props);
      const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality, closeUps });
      for (let i = 0; i < 10; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: 7 + i }, at(0, 4 + i * 3));
      views.update();
      await views.closeUpFiles!.settled();
      views.update();
      const lod = VEHICLE_LOD[quality];
      expect(views.stats.high, quality).toBe(lod.driving);
      // It moves on in its close-up: the place stays its own.
      views.move(1, at(0, 3));
      views.update();
      expect(views.stats.high, quality).toBe(lod.driving);
    }
  });
});
