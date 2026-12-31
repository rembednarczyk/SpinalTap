import type { Weather } from "@seki/core";
import { Observable } from "@babylonjs/core/Misc/observable";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type GeometryBufferRenderer, GeometryBufferUniforms, type SubMesh, Scene, ShaderStore, type Vector3 } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { LEAF_WIND } from "../src/npr/leaf-wind";
import { LeafWind, leafWindInDepth } from "../src/npr/leaf-wind-clock";
import { ToonMaterials } from "../src/npr/toon-material";
import { TileLod } from "../src/renderer/mapcity/detail-tiles";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import { nullRenderer } from "./fixtures/null-renderer";

/** The wind and the tiles' fade in the game's own frame (ADR-0143 P3g-2): who tells them the time, the rain and the ink's buffer. */
const RAIN: Weather = { id: "storm", rain: 1, wetness: 0.2, cloud: 1, fog: 0, smog: 0 };
type Parts = { materials: ToonMaterials; loading: { stepped: boolean }; lineArt: { geometryBuffer: GeometryBufferRenderer } | null };
const made = () => {
  const renderer = nullRenderer({ look: { ...TODAY_LOOK, ink: true, dusk: true, neons: true } });
  const parts = renderer as unknown as Parts;
  const swing = (): number => Math.hypot(parts.materials.wind.value.x, parts.materials.wind.value.y);
  return { renderer, parts, swing };
};

describe("the wind in the renderer's frame", () => {
  it("blows by the figures' clock, harder in the rain, and not at all in a game stepped by hand", () => {
    const { renderer, parts, swing } = made();
    renderer.frame(0.1, 0);
    expect(swing()).toBe(0);
    renderer.frame(0.1, 0.1);
    expect(swing()).toBeCloseTo(LEAF_WIND.swing[0], 3);
    renderer.setWeather(RAIN);
    for (let i = 0; i < 50; i++) parts.materials.wind.update(0.1);
    expect(swing()).toBeCloseTo(LEAF_WIND.swing[1], 3);
    parts.loading.stepped = true;
    renderer.frame(0.1, 0.1);
    expect(parts.materials.wind.value.asArray()).toEqual([0, 0, 0]);
  });

  it("is told to the ink's buffer, to each of its programs once it is ready, as it is bound", () => {
    const { parts } = made();
    const standIn = parts.lineArt!.geometryBuffer;
    expect(Object.hasOwn(standIn, "isReady") && standIn.isReady.toString()).toContain("onBindObservable");
    const effect = { onBindObservable: new Observable<unknown>() };
    let ready = false;
    const buffer = { isReady: () => ready } as unknown as GeometryBufferRenderer;
    const wind = new LeafWind(new Map());
    delete ShaderStore.ShadersStore["geometryVertexShader"];
    leafWindInDepth(buffer, wind);
    // The programs are built from the store and know no uniform that the list has not.
    expect(GeometryBufferUniforms).toContain("wind");
    expect(ShaderStore.ShadersStore["geometryVertexShader"]).toContain("leafWind(");
    const part = { effect } as unknown as SubMesh;
    expect(buffer.isReady(part, false)).toBe(false);
    expect(effect.onBindObservable.hasObservers()).toBe(false);
    ready = true;
    for (let i = 0; i < 3; i++) expect(buffer.isReady(part, false)).toBe(true);
    wind.update(0.1);
    const got: [string, Vector3][] = [];
    effect.onBindObservable.notifyObservers({ setVector3: (name: string, v: Vector3) => got.push([name, v.clone()]) });
    expect(got.map(([name, v]) => [name, v.asArray()])).toEqual([["wind", wind.value.asArray()]]);
  });
});

describe("the tiles' fade in the street's update", () => {
  afterEach(() => vi.restoreAllMocks());

  it("has the frame's seconds in play alone: none stepped by hand nor behind the loading screen", () => {
    const show = vi.spyOn(TileLod.prototype, "show");
    const scene = new Scene(new NullEngine());
    let ms = 0;
    const props = new StreetProps({ scene, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, dusk: true }), quality: "low", now: () => (ms += 8) });
    props.spawn(1, [{ prop: "tree", x: 10, y: 0, z: 10, yaw: 0, variant: 0 }], { x: 0, y: 0, z: 0 });
    props.flush();
    const eye = { x: 20, y: 2, z: 20 };
    props.update(eye, "whole");
    const told = (pace: "play" | "whole" | "hold"): unknown => (show.mockClear(), props.update(eye, pace), show.mock.calls.at(-1)?.[1]);
    expect(told("whole")).toBe(0);
    expect(told("hold")).toBe(0);
    expect(told("play")).toBeGreaterThan(0);
    scene.getEngine().dispose();
  });
});
