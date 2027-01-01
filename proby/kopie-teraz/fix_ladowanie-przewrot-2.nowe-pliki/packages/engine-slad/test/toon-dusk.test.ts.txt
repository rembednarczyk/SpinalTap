import { REMEMBRANCE_PLACES } from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { ShaderMaterial } from "../src/babylon";
import { DISTRICT_PALETTES } from "../src/npr/district-palette";
import { DUSK } from "../src/npr/dusk-look";
import type { LightingRig } from "../src/npr/lighting";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonDusk } from "../src/npr/toon-dusk";
import type { ScreenFx } from "../src/renderer/screen-fx";
import type { Atmosphere } from "../src/renderer/atmosphere";
import { nullRenderer } from "./fixtures/null-renderer";

/** The dusk's uniform (ADR-0143 P1b) from the hour, the roof over the eye and the settings to the materials, without a browser. */

interface Vec4 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}
const held = (dusk: ToonDusk): Vec4 => {
  let v: Vec4 | null = null;
  dusk.apply({ setVector4: (_: string, to: Vec4) => (v = to) } as unknown as ShaderMaterial);
  return v ?? { x: -1, y: -1, z: -1, w: -1 };
};

describe("the dusk's uniform", () => {
  it("is the night's by night, the day's by day, and none under a roof", () => {
    const dusk = new ToonDusk(true);
    const v = held(dusk);
    dusk.setLook(0, 0);
    expect([v.x, v.y]).toEqual([1, 0]);
    dusk.setLook(0.25, 0);
    expect([v.x, v.y]).toEqual([0.75, 0.25]);
    dusk.setLook(0.25, 0.5);
    expect([v.x, v.y]).toEqual([0.375, 0.125]);
    dusk.setLook(1, 1);
    expect([v.x, v.y]).toEqual([0, 0]);
  });

  it("runs the failing lamps' clock, still where it is calm and with reduced flashes", () => {
    const dusk = new ToonDusk(true);
    const v = held(dusk);
    const eye = { x: 3, y: 1.6, z: 4 };
    dusk.update(0, eye);
    expect(v.z).toBe(0);
    dusk.calmAt = (x, z) => (x === 3 && z === 4 ? 0 : 1);
    dusk.update(0.5, eye);
    expect([v.z, v.w]).toEqual([1, 0.5]);
    dusk.calmAt = () => 0.75;
    dusk.update(0.5, eye);
    expect([v.z, v.w]).toEqual([0.25, 1]);
    dusk.setReduceFlashes(true);
    dusk.update(0.5, eye);
    expect(v.z).toBe(0);
  });

  it("lets go of a room as the roof comes over the eye, and says when the light has to be laid again", () => {
    const dusk = new ToonDusk(true);
    const v = held(dusk);
    dusk.setLook(0.25, 0);
    let roof = 0;
    dusk.roofOver = () => roof;
    const step = () => dusk.update(0.1, { x: 0, y: 1.6, z: 0 });
    expect(step()).toBe(false);
    roof = 0.5;
    expect(step()).toBe(true);
    expect([v.x, v.y]).toEqual([0.375, 0.125]);
    expect(step()).toBe(false);
    roof = 1;
    step();
    dusk.setLook(0, 0);
    expect([v.x, v.y]).toEqual([0, 0]);
    roof = 0;
    step();
    expect([v.x, v.y]).toEqual([1, 0]);
  });

  it("is on no material without the look", () => {
    const dusk = new ToonDusk(false);
    dusk.setLook(0, 0);
    expect(held(dusk).x).toBe(-1);
    expect(dusk.night).toBe(0);
  });
});

describe("the dusk in the renderer", () => {
  const made = (look: boolean) => {
    const r = nullRenderer(look ? { look: { ...TODAY_LOOK, dusk: true } } : {}) as unknown as { materials: { dusk: ToonDusk; currentRig: LightingRig; get(p: "facade"): ShaderMaterial }; fx: ScreenFx; atmosphere: Atmosphere };
    return { ...r, r: r.materials, fx: r.fx, sky: r.atmosphere.skyMesh!.material as ShaderMaterial };
  };

  it("goes from the hour to the city and the sky", () => {
    const { r, fx, sky } = made(true);
    const floats = (sky as unknown as { _floats: Record<string, number> })._floats;
    expect(sky.options.defines).toContain(DUSK);
    expect(r.get("facade").options.defines).toContain(DUSK);
    expect((r.get("facade") as unknown as { _vectors4: Record<string, Vec4> })._vectors4["duskNow"]).toBe(held(r.dusk));
    fx.play({ kind: "time-of-day", daylight: 0.25 } as Parameters<ScreenFx["play"]>[0]);
    expect([r.dusk.night, r.dusk.day]).toEqual([0.75, 0.25]);
    expect(floats["duskNow"]).toBe(0.75);
  });

  it("leaves the metro car and the rooms alone", () => {
    const { r, fx } = made(true);
    expect(r.dusk.night).toBe(1);
    fx.setIndoor(true);
    expect(r.dusk.night).toBe(0);
    fx.setIndoor(false);
    expect(r.dusk.night).toBe(1);
    fx.indoorFade.set(true, "room");
    fx.update(0.175);
    expect(r.dusk.night).toBeCloseTo(0.5, 6);
    fx.update(1);
    expect(r.dusk.night).toBe(0);
  });

  it("leaves the clinic alone, which stands in the city's light, and comes back out of doors", () => {
    const { r, fx } = made(true);
    const { camera } = (fx as unknown as { deps: { camera: { camera: { position: object } } } }).deps;
    const at = (x: number, y: number, z: number) => {
      Object.assign(camera.camera.position, { x, y, z });
      for (let i = 0; i < 5; i++) fx.update(0.1);
      return r.dusk.night;
    };
    expect(at(321, 1.6, -80)).toBe(1);
    expect(at(321, 1.6, -67)).toBe(0);
    expect(at(321, 1.6, -80)).toBe(1);
  });

  it("gives the clinic the day's haze of today as the eye steps in, and the street its darker one again", () => {
    const { r, fx } = made(true);
    const { camera } = (fx as unknown as { deps: { camera: { camera: { position: object } } } }).deps;
    const today = made(false);
    today.fx.play({ kind: "time-of-day", daylight: 1 } as Parameters<ScreenFx["play"]>[0]);
    fx.play({ kind: "time-of-day", daylight: 1 } as Parameters<ScreenFx["play"]>[0]);
    const fog = (z: number) => {
      Object.assign(camera.camera.position, { x: 321, y: 1.6, z });
      for (let i = 0; i < 5; i++) fx.update(0.1);
      return r.currentRig.fogColor;
    };
    const [street, clinic] = [fog(-80), fog(-67)];
    expect(clinic).toBe(today.r.currentRig.fogColor);
    expect(clinic).not.toBe(street);
    expect(fog(-80)).toBe(street);
  });

  it("burns every lamp still with reduced flashes", () => {
    const { r, fx } = made(true);
    fx.update(0.1);
    fx.setReduceFlashes(true);
    fx.update(0.1);
    expect(held(r.dusk).z).toBe(0);
  });

  it("burns them still by a place of remembrance and unevenly far from one", () => {
    const { r, fx } = made(true);
    const { camera } = (fx as unknown as { deps: { camera: { camera: { position: object } } } }).deps;
    const at = (x: number, z: number) => {
      Object.assign(camera.camera.position, { x, z });
      fx.update(0.1);
      return held(r.dusk).z;
    };
    const place = REMEMBRANCE_PLACES[0]!;
    expect(at((place.x0 + place.x1) / 2, (place.z0 + place.z1) / 2)).toBe(0);
    expect(at(1e5, 1e5)).toBe(1);
  });

  it("puts nothing of it in the player's game", () => {
    const { r, sky } = made(false);
    expect(sky.options.defines).not.toContain(DUSK);
    expect(sky.options.uniforms).not.toContain("duskNow");
    expect(r.get("facade").options.defines).not.toContain(DUSK);
    expect(r.dusk.on).toBe(false);
  });

  it("knows two neon colours for every district", () => {
    for (const [name, p] of Object.entries(DISTRICT_PALETTES)) {
      expect(p.neon[0], name).toMatch(/^#[0-9a-f]{6}$/);
      expect(p.neon[1], name).not.toBe(p.neon[0]);
    }
  });
});
