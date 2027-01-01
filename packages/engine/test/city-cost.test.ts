import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { describe, expect, it, vi } from "vitest";
import { MeshClass, RenderTargetTexture, VertexBuffer } from "../src/babylon";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { GpuPacer, type Stage } from "../src/renderer/stage";
import { CITY_PARTS, CityCost, type CityPart } from "../src/renderer/trial";
import { nullRenderer } from "./fixtures/null-renderer";

/** The cost trial's switches (ADR-0079 E3b, `?koszt=`): each takes its part out of the frame and puts it back as it was. */

const world = () => {
  const renderer = nullRenderer({}, { quality: "high" });
  const { stage } = renderer as unknown as { stage: Stage };
  // One buffer, as in the browser: the fixture makes a new one at every call.
  const buffer = new RenderTargetTexture("gbuffer", 16, stage.scene);
  // As Babylon's own buffer: a rate of 0 asks every mesh whether it is ready, and one of the city's never is.
  buffer.customIsReadyFunction = (_mesh, rate) => rate !== 0;
  buffer.renderList = [new MeshClass("unready", stage.scene)];
  (renderer.lineArt!.geometryBuffer as unknown as { getGBuffer: () => unknown }).getGBuffer = () => buffer;
  // A null engine has one scaling: the switch's is kept here.
  let scaling = 1;
  Object.assign(stage.engine, { getHardwareScalingLevel: () => scaling, setHardwareScalingLevel: (to: number) => void (scaling = to), resize: () => {} });
  // Nor has it multisampling: the pass the scene renders into has two samples here, as on a phone.
  stage.engine.getCaps().maxMSAASamples = 4;
  renderer.rig.camera._postProcesses.find((p) => p !== null)!.samples = 2;
  // The fixture's stage has a stand-in for it.
  Object.assign(stage, { pacer: new GpuPacer(null) });
  const reads: number[][] = [];
  stage.engine.readPixels = (...of) => (reads.push(of as number[]), Promise.resolve(new Uint8Array(4)));
  const mesh = (name: string) => new MeshClass(name, stage.scene);
  const meshes = ["props-3:4", "props-far-3:4", "props-halo", "map-far-1:2", "map-skyline", "map-skyline-lights", "map-near-1:2", "map-ground-1:2", "propsy"].map(mesh);
  // One triangle behind the camera.
  const behind = renderer.rig.camera.globalPosition.subtract(renderer.rig.camera.getForwardRay().direction.scale(300));
  meshes[0]!.setVerticesData(VertexBuffer.PositionKind, [0, 0, 0, 1, 0, 0, 0, 1, 0].map((v, i) => v + [behind.x, behind.y, behind.z][i % 3]!));
  meshes[0]!.setIndices([0, 1, 2], 3);
  stage.scene.setTransformMatrix(renderer.rig.camera.getViewMatrix(true), renderer.rig.camera.getProjectionMatrix(true));
  const hiddenAlready = mesh("props-9:9");
  hiddenAlready.isVisible = false;
  const uniform = (m: ShaderMaterial, kind: "_floats" | "_vectors3", name: string) => (m as unknown as Record<string, Record<string, unknown>>)[kind]![name];
  const ground = renderer.materials.get("mapGround");
  renderer.materials.wet.setLampStreaks([1, 2, 3, 4], [1, 1, 1, 1]);
  /** What of the frame each switch touches. */
  const seen = () => ({
    targets: [renderer.shadow.texture, renderer.shadow.movingTexture].map((t) => stage.scene.customRenderTargets.indexOf(t)),
    shadow: (uniform(ground, "_vectors3", "shadowParams") as { z: number }).z,
    buffer: [1, 2, 3, 4].map(() => {
      if (!buffer._shouldRender()) return false;
      buffer.render();
      return true;
    }).slice(1),
    outline: stage.scene.getOutlineRenderer().enabled,
    chain: renderer.rig.camera._postProcesses.map((p) => p && `${p.name}×${p.samples}`),
    glow: stage.glow.isEnabled,
    wet: [uniform(ground, "_floats", "envStrength"), uniform(ground, "_floats", "streakCount")],
    mist: renderer.materials.neon.misty,
    shown: stage.scene.meshes.filter((m) => meshes.includes(m as MeshClass) && m.isVisible).map((m) => m.name),
    furniture: meshes[0]!.getIndices(),
    scaling: stage.engine.getHardwareScalingLevel(),
    inFlight: stage.pacer.maxInFlight,
    weighsThird: stage.pacer.weighsThird,
    read: (reads.splice(0), stage.scene.onAfterRenderObservable.notifyObservers(stage.scene), reads.splice(0)),
  });
  return { renderer, stage, mesh, hiddenAlready, seen, cost: new CityCost({ stage, renderer: renderer as BabylonRenderer }) };
};
type Seen = ReturnType<ReturnType<typeof world>["seen"]>;

const drawn = (s: Seen) => s.chain.filter((p) => p !== null);

describe("the cost trial's switches", () => {
  const w = world();
  const whole = w.seen();
  const without = (...parts: CityPart[]): Seen => {
    w.cost.only(parts);
    return w.seen();
  };
  /** What changed against the whole frame. */
  const changed = (s: Seen) => (Object.keys(whole) as (keyof Seen)[]).filter((k) => JSON.stringify(s[k]) !== JSON.stringify(whole[k]));

  it("starts from a frame with every part in it", () => {
    expect(whole).toMatchObject({ shadow: 0.9, buffer: [true, true, true], outline: true, glow: true, wet: [1.6, 1] });
    expect(Math.min(...whole.targets)).toBeGreaterThanOrEqual(0);
    expect(drawn(whole).length).toBeGreaterThan(4);
  });

  it("draws neither shadow map and looks nothing up in them", () => {
    const s = without("shadow");
    expect([s.targets, s.shadow, changed(s)]).toEqual([[-1, -1], 0, ["targets", "shadow"]]);
  });

  it("follows the shadow's square while it is out", () => {
    without("shadow");
    const next = w.renderer.shadow.update({ x: 40, y: 0, z: 9 })!;
    w.renderer.materials.setShadowMatrix(next);
    w.cost.only([]);
    const now = w.renderer.materials.setShadow(null)!;
    w.renderer.materials.setShadow(now);
    expect([now.matrix, now.strength]).toEqual([next, 0.9]);
  });

  it("stops the geometry buffer and takes the line art with its shade off the camera; the next pass takes the multisampling", () => {
    const s = without("ink");
    expect([s.buffer, changed(s)]).toEqual([[false, false, false], ["buffer", "chain"]]);
    expect(drawn(s).some((p) => p!.startsWith("line-art") || p!.startsWith("contact"))).toBe(false);
    expect(drawn(s).length).toBeGreaterThan(2);
    const samples = (of: Seen) => drawn(of).map((p) => p!.split("×")[1]);
    expect([samples(whole).indexOf("2"), samples(s).indexOf("2")]).toEqual([0, 0]);
  });

  it("stops the geometry buffer alone, with every pass that reads it left on", () => {
    const s = without("still");
    expect([s.buffer, changed(s)]).toEqual([[false, false, false], ["buffer"]]);
  });

  it("leaves of the full-screen passes only the line art's", () => {
    const s = without("post");
    expect([s.glow, changed(s)]).toEqual([false, ["chain", "glow"]]);
    expect(drawn(s).at(-1)).toMatch(/^line-art/);
    expect(drawn(s)).toEqual(drawn(whole).slice(0, drawn(s).length));
  });

  it("takes every pass off with the ink and the effects both out", () => {
    expect(drawn(without("post", "ink"))).toEqual([]);
  });

  it("switches the outlines, the wet street's mirrors and half of the pixels", () => {
    expect(changed(without("outline"))).toEqual(["outline"]);
    const wet = without("wet");
    expect([wet.wet, changed(wet)]).toEqual([[0, 0], ["wet"]]);
    // Lamps fed meanwhile stay out of it.
    w.renderer.materials.wet.setLampStreaks([1, 2, 3, 4], [1, 1, 1, 1]);
    expect(w.seen().wet).toEqual([0, 0]);
    expect(without("resolution").scaling ** 2).toBeCloseTo(whole.scaling ** 2 * 2);
  });

  it("takes the mist of the neons' light out, and nothing else", () => {
    const s = without("mist");
    expect([whole.mist, s.mist, changed(s)]).toEqual([true, false, ["mist"]]);
  });

  it("lets two frames in flight in place of three, and reads one pixel after every frame", () => {
    const two = without("two");
    expect([whole.inFlight, two.inFlight, changed(two)]).toEqual([3, 2, ["inFlight"]]);
    expect([whole.read, without("read").read, changed(without("read"))]).toEqual([[], [[0, 0, 1, 1]], ["read"]]);
  });

  it("hides the furniture or the far city alone, also what is built meanwhile, and shows again only what it hid", async () => {
    const furniture = without("furniture");
    expect(furniture.shown).toEqual(["map-far-1:2", "map-skyline", "map-skyline-lights", "map-near-1:2", "map-ground-1:2", "propsy"]);
    const late = w.mesh("props-7:7");
    // Babylon tells of a new mesh a turn later.
    await vi.waitFor(() => expect(late.isVisible).toBe(false));
    expect(without("far").shown).toEqual(["props-3:4", "props-far-3:4", "props-halo", "map-near-1:2", "map-ground-1:2", "propsy"]);
    expect([late.isVisible, w.hiddenAlready.isVisible]).toEqual([true, false]);
    w.cost.only([]);
    const after = w.mesh("props-8:8");
    await new Promise((done) => setTimeout(done, 5));
    expect(after.isVisible).toBe(true);
  });

  it.each([...CITY_PARTS.map((p) => [p]), [...CITY_PARTS]])("puts the frame back as it was: %s", (...parts) => {
    expect(changed(without(...(parts as CityPart[]))).length).toBeGreaterThan(0);
    expect(without()).toEqual(whole);
  });
});
