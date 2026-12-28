import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { describe, expect, it } from "vitest";
import { type AbstractMesh, RawTexture, Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import { type CityLook, TODAY_LOOK, shownLook } from "../src/npr/city-look";
import { DUSK } from "../src/npr/dusk-look";
import { FIGURE_NEON, FIGURE_NEON_CROWD, FIGURE_NEON_UNIFORMS } from "../src/npr/figure-neon";
import { NIGHT_RIG } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { CrowdViews } from "../src/renderer/crowd-views";
import { MapCity } from "../src/renderer/mapcity/map-city";

/** How the neons' light gets to the people (ADR-0143 P1d-2, `?look=neony,postacie`), without a browser: which programs have it, and who hands it on. */

const LIT: CityLook = { ...TODAY_LOOK, neons: true, figures: true };
const materialsOf = (look?: CityLook, lineArt = true) => new ToonMaterials(new Scene(new NullEngine()), NIGHT_RIG, null, look, lineArt);
const SIGN = { x: 3.5, y: 2, z: 0.5, color: [0, 1, 0.6], power: 4, reach: 8 } as const;
/** All of the light in the air at once, and what waits of it with `slice` 0. */
const written = (m: ToonMaterials) => m.neon.update(0.016, { x: 0, z: 0 }, 0, Infinity, () => 0);

describe("the programs with the neons' light on the people", () => {
  it("are those of the figures and of the crowd, on a phone too, and not the eyes, the lips, the city or what is held", () => {
    for (const lineArt of [true, false]) {
      const m = materialsOf(LIT, lineArt);
      const has = (made: ShaderMaterial) => [FIGURE_NEON, FIGURE_NEON_CROWD].map((word) => made.options.defines.includes(word));
      expect(has(m.forImported("#ffffff", null))).toEqual([true, false]);
      expect(has(m.get("crowd"))).toEqual([true, true]);
      for (const none of ["eyes", "lips", "facade", "mapGround", "dressing", "importedProp"] as const) expect(has(m.get(none)), none).toEqual([false, false]);
      for (const lit of [m.forImported("#ffffff", null), m.get("crowd")]) expect(lit.options.uniforms).toEqual(expect.arrayContaining([...FIGURE_NEON_UNIFORMS]));
    }
  });

  it.each([
    ["the player's game", undefined],
    ["the full look", { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: false }],
    ["the light on the people without the neons", { ...TODAY_LOOK, dusk: true, figures: true }],
  ] as const)("are none in %s, nor a uniform or a reader of the light", (_, look) => {
    const m = materialsOf(look);
    expect(m.neon.figures).toBeNull();
    for (const made of [m.forImported("#ffffff", null), m.get("crowd")]) {
      expect(made.options.defines.filter((d) => d.startsWith(FIGURE_NEON))).toEqual([]);
      expect(made.options.uniforms.filter((u) => /figureNeon|crowdNeon/.test(u))).toEqual([]);
    }
  });

  it("change nothing else of a figure's program, and nothing at all of the city's", () => {
    const [today, lit] = [materialsOf({ ...LIT, dusk: true, figures: false }), materialsOf({ ...LIT, dusk: true })];
    const defines = (m: ToonMaterials) => m.forImported("#ffffff", null).options.defines;
    expect(defines(lit).filter((d) => d !== FIGURE_NEON)).toEqual(defines(today));
    expect(defines(lit)).toContain(DUSK);
    for (const preset of ["facade", "mapGround", "dressing", "eyes"] as const) expect(lit.get(preset).options).toMatchObject({ defines: today.get(preset).options.defines, uniforms: today.get(preset).options.uniforms, samplers: today.get(preset).options.samplers });
    expect(lit.forImported("#ffffff", null).options.samplers).toEqual(today.forImported("#ffffff", null).options.samplers);
  });

  it("are asked for with the neons alone", () => {
    expect(shownLook(LIT, false).figures).toBe(true);
    expect(shownLook({ ...LIT, neons: false }, true).figures).toBe(false);
    expect(shownLook({ ...LIT, figures: false }, true).figures).toBe(false);
    expect(TODAY_LOOK.figures).toBe(false);
  });
});

/** What a material's program is given as `mesh` is drawn. */
const drawn = (m: ShaderMaterial, mesh: AbstractMesh): Record<string, number[]> => {
  const given: Record<string, number[]> = {};
  const set = (name: string, ...v: number[]) => void (given[name] = v);
  // Whatever else the material sets as it is bound goes nowhere.
  const effect = new Proxy({ setFloat2: set, setFloat3: set, setFloat4: set, setArray4: (name: string, v: number[]) => void (given[name] = [...v]) } as Record<string, unknown>, { get: (t, key) => t[key as string] ?? (() => effect) });
  m.getEffect = () => effect as never;
  m.onBindObservable.notifyObservers(mesh);
  return given;
};

describe("the light on its way to a figure", () => {
  const city = () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, LIT);
    materials.neon.field!.give("sign", [SIGN]);
    written(materials);
    return { scene, materials };
  };
  const at = (x: number, z: number, y = 0) => ({ position: { x, y, z }, yaw: 0, pitch: 0, speed: 0 });

  it("is read for each character in sight as it is posed, and given to its materials mesh by mesh", () => {
    const { scene, materials } = city();
    const eye = new Vector3(0, 2, -4);
    const views = new CharacterViews({
      scene, materials, shadow: { addCaster: () => undefined, removeCaster: () => undefined }, camera: { camera: { position: eye }, setHeldWeapon: () => undefined } as unknown as CameraRig,
      cameraTarget: () => 1, lift: () => 0, ragdolls: { ground: () => 0 },
    } as unknown as ConstructorParameters<typeof CharacterViews>[0]);
    views.spawn(1, { kind: "npc", preset: "civilian", umbrella: false }, at(0.5, 0.5));
    views.spawn(2, { kind: "npc", preset: "civilian", umbrella: false }, at(-40.5, 0.5));
    const light = (id: number) => {
      const mesh = views.rigOf(id)!.meshes.find((m) => (m.material as ShaderMaterial | null)?.options?.defines.includes(FIGURE_NEON))!;
      return drawn(mesh.material as ShaderMaterial, mesh);
    };
    views.update(0.016);
    const near = light(1);
    // To the sign, in its green, at the figure's own place.
    expect(near["figureNeonFrom"]![3]!).toBeGreaterThan(0.5);
    expect(near["figureNeonFrom"]![0]!).toBeGreaterThan(0.5);
    expect(near["figureNeonHue"]![1]).toBe(1);
    expect(near["figureNeonAt"]).toEqual([0.5, 0.5]);
    expect(light(2)["figureNeonFrom"]![3]).toBe(0);
    // With the sign out it goes, over the frames.
    materials.neon.field!.give("sign", []);
    written(materials);
    views.update(0.35);
    expect(light(1)["figureNeonFrom"]![3]! / near["figureNeonFrom"]![3]!).toBeCloseTo(Math.exp(-1), 3);
    for (let i = 0; i < 8; i++) views.update(0.35);
    expect(light(1)["figureNeonFrom"]![3]).toBe(0);
    // Read as high as it stands: with light over 4 m alone, the one on a terrace has it.
    materials.neon.field!.lightAt = (_, y) => [0, 0, 0, y > 4 ? 1 : 0];
    views.spawn(3, { kind: "npc", preset: "civilian", umbrella: false }, at(0.5, 0.5, 5));
    views.update(0.016);
    expect([light(1), light(3)].map((l) => l["figureNeonFrom"]![3])).toEqual([0, 1]);
  });

  it("is read for the residents near enough to be drawn, and given to the crowd's mesh with their places", () => {
    const { scene, materials } = city();
    const eye = { x: 3, z: 0 };
    const crowd = new CrowdViews({ scene, materials, eye: () => eye, drawDistance: 30, lift: () => 0 });
    crowd.spawn(1, { kind: "crowd", look: 11, umbrella: false }, at(0.5, 0.5));
    crowd.spawn(2, { kind: "crowd", look: 12, umbrella: false }, at(2.5, 1.5));
    crowd.spawn(3, { kind: "crowd", look: 13, umbrella: false }, at(60, 0));
    crowd.update(0.016);
    const mesh = crowd.meshOrNull!;
    const given = () => drawn(mesh.material as ShaderMaterial, mesh);
    const { crowdNeonAt, crowdNeonHue } = given();
    expect(crowdNeonAt).toHaveLength(64);
    expect(crowdNeonAt!.slice(0, 2)).toEqual([2.5, 1.5]);
    expect(crowdNeonAt!.slice(4, 6)).toEqual([0.5, 0.5]);
    expect(crowdNeonAt![8]!).toBeGreaterThan(1e5);
    expect(crowdNeonHue![1]!).toBeGreaterThan(0.5);
    // Each frame anew, the nearest to the eye first.
    Object.assign(eye, { x: 0, z: 0 });
    crowd.update(0.016);
    expect(given()["crowdNeonAt"]!.slice(0, 2)).toEqual([0.5, 0.5]);
    crowd.despawn(1);
    crowd.update(0.016);
    expect(given()["crowdNeonAt"]!.slice(0, 2)).toEqual([2.5, 1.5]);
    expect(given()["crowdNeonAt"]![4]!).toBeGreaterThan(1e5);
  });

  it("goes out for the residents over the frames, and is read as high as each stands", () => {
    const { scene, materials } = city();
    const crowd = new CrowdViews({ scene, materials, eye: () => ({ x: 0, z: 0 }), drawDistance: 30, lift: () => 0 });
    crowd.spawn(1, { kind: "crowd", look: 11, umbrella: false }, at(0.5, 0.5));
    crowd.update(0.016);
    const mesh = crowd.meshOrNull!;
    const first = () => {
      const { crowdNeonAt, crowdNeonHue } = drawn(mesh.material as ShaderMaterial, mesh);
      return { x: crowdNeonAt![0]!, green: crowdNeonHue![1]! };
    };
    const { green } = first();
    expect(green).toBeGreaterThan(0.5);
    materials.neon.field!.give("sign", []);
    written(materials);
    crowd.update(0.35);
    expect(first().green / green).toBeCloseTo(Math.exp(-1), 3);
    for (let i = 0; i < 8; i++) crowd.update(0.35);
    expect(first().green).toBe(0);
    // With light over 4 m alone, only the one on a terrace has it.
    materials.neon.field!.lightAt = (_, y) => [0, 0, 0, y > 4 ? 1 : 0];
    crowd.spawn(2, { kind: "crowd", look: 11, umbrella: false }, at(2.5, 1.5, 5));
    crowd.update(0.016);
    const { crowdNeonAt } = drawn(crowd.meshOrNull!.material as ShaderMaterial, crowd.meshOrNull!);
    expect([crowdNeonAt!.slice(0, 2), crowdNeonAt![4]! > 1e5]).toEqual([[2.5, 1.5], true]);
  });

  it("is each resident's own: two under signs of two colours, on either side, the nearer to the eye first", () => {
    const { scene, materials } = city();
    // The green one to the right of the one who stands far along z, the pink one to the left of the other.
    materials.neon.field!.give("sign", [{ ...SIGN, z: 6 }, { ...SIGN, x: -9.5, color: [1, 0, 0.4] }]);
    written(materials);
    const crowd = new CrowdViews({ scene, materials, eye: () => ({ x: -2.8, z: 0 }), drawDistance: 30, lift: () => 0 });
    crowd.spawn(1, { kind: "crowd", look: 11, umbrella: false }, at(1.5, 6));
    crowd.spawn(2, { kind: "crowd", look: 12, umbrella: false }, at(-7.5, 0.5));
    for (let i = 0; i < 3; i++) crowd.update(0.016);
    const { crowdNeonAt, crowdNeonHue } = drawn(crowd.meshOrNull!.material as ShaderMaterial, crowd.meshOrNull!);
    const [pink, green] = [0, 4].map((k) => ({ at: crowdNeonAt!.slice(k, k + 2), aside: crowdNeonAt![k + 2]!, hue: crowdNeonHue!.slice(k, k + 3) }));
    expect([pink!.at, green!.at]).toEqual([[-7.5, 0.5], [1.5, 6]]);
    expect([Math.sign(pink!.aside), Math.sign(green!.aside)]).toEqual([-1, 1]);
    expect(pink!.hue[0]!).toBeGreaterThan(2 * pink!.hue[1]!);
    expect(green!.hue[1]!).toBeGreaterThan(2 * green!.hue[0]!);
  });

  it("is none in a house and none by day, and on its roof there is", () => {
    const { scene, materials } = city();
    const map = new MapCity({ scene, materials, shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    map.pace = "whole";
    map.spawn(1, { kind: "building", outline: [{ x: 5, z: -6 }, { x: 25, z: -6 }, { x: 25, z: 0 }, { x: 15.5, z: 0 }, { x: 15.5, z: 6 }, { x: 5, z: 6 }], height: 8, levels: 2, use: "residential", look: 3 }, { x: 0, y: 0, z: 0 });
    map.flush();
    // A field with light everywhere: the house alone says who has it.
    materials.neon.field!.lightAt = () => [0, 0, 0, 1];
    const s = (x: number, y: number, z: number) => materials.neon.figures!.follow({}, { x, y, z }, 0.016).s;
    // Its walls, not the box round them: the yard in its corner is the street.
    expect([s(20, 0, 3), s(20, 0, -3)]).toEqual([1, 0]);
    expect([s(0, 0, 0), s(15, 0, 0), s(5.2, 0, 0), s(4.8, 0, 0), s(15, 0, 6.2)]).toEqual([1, 0, 0, 1, 1]);
    // A house is as high as 60 cm over its eaves here.
    expect([s(15, 8.5, 0), s(15, 8.7, 0)]).toEqual([0, 1]);
    materials.neon.night = 0;
    expect(s(0, 0, 0)).toBe(0);
  });
});
