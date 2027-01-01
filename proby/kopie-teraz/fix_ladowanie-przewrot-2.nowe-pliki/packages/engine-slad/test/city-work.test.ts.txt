import { afterEach, describe, expect, it } from "vitest";
import { RenderTargetTexture } from "../src/babylon";
import { type WorkPart, WorkSplit } from "../src/perf/frame-work";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { SpringBones } from "../src/renderer/spring-bones";
import { GpuPacer, type Stage } from "../src/renderer/stage";
import { countCityWork } from "../src/renderer/trial";
import { nullRenderer } from "./fixtures/null-renderer";

/** The renderer's parts of the processor's time (ADR-0079 E3b, `?koszt=`): the calls that carry their names, and none before the trial asks. */

const { render } = RenderTargetTexture.prototype;
const { update } = SpringBones.prototype;
afterEach(() => {
  RenderTargetTexture.prototype.render = render;
  SpringBones.prototype.update = update;
});

const world = () => {
  const renderer = nullRenderer({}, { quality: "high" }) as unknown as BabylonRenderer;
  const { stage } = renderer as unknown as { stage: Stage };
  // The fixture's stage has a stand-in for it.
  Object.assign(stage, { pacer: new GpuPacer(null) });
  const buffer = new RenderTargetTexture("gbuffer", 16, stage.scene);
  (renderer.lineArt!.geometryBuffer as unknown as { getGBuffer: () => unknown }).getGBuffer = () => buffer;
  return { renderer, stage, buffer };
};

/** A clock on which every reading is 1 ms after the one before: a part that ran has some time. */
const splitOf = () => {
  let now = 0;
  return new WorkSplit(() => now++);
};

describe("the renderer's parts", () => {
  it("are named at the calls that do them", () => {
    const { renderer, stage, buffer } = world();
    const split = splitOf();
    countCityWork(split, { stage, renderer });
    /** The part `run` counted to, besides what is around it. */
    const partsOf = (run: () => unknown): WorkPart[] => {
      split.begin();
      run();
      split.end();
      return (Object.entries(split.take()) as [WorkPart, number][]).flatMap(([part, ms]) => (ms > 0 && part !== "other" ? [part] : []));
    };
    const other = new RenderTargetTexture("probe", 16, stage.scene);
    const target = (texture: RenderTargetTexture) => partsOf(() => texture.render());
    const springs = Object.create(SpringBones.prototype) as SpringBones;
    expect({
      characters: partsOf(() => renderer["characters"].update(0)),
      crowd: partsOf(() => renderer["crowd"].update(0)),
      drones: partsOf(() => renderer["drones"].update(0, false, Infinity)),
      dronesShown: partsOf(() => renderer["drones"].show(null)),
      vehicles: partsOf(() => renderer.vehicles.update(0)),
      // Without a model its step throws, after its time began.
      springs: partsOf(() => expect(() => springs.update(0.01)).toThrow()),
      canDraw: partsOf(() => expect(stage.pacer.canDraw).toBe(true)),
      drawn: partsOf(() => stage.pacer.drawn()),
      statics: target(renderer.shadow.texture),
      moving: target(renderer.shadow.movingTexture),
      buffer: target(buffer),
      probe: target(other),
      glow: target(stage.glow["_mainTexture"]),
      compose: partsOf(() => stage.glow.render()),
      passes: partsOf(() => stage.scene.postProcessManager._finalizeFrame()),
    }).toEqual({
      characters: ["poses"], crowd: ["poses"], drones: ["drones"], dronesShown: ["drones"], vehicles: ["cars"], springs: ["springs"], canDraw: ["ask"], drawn: ["ask"],
      statics: ["shadow"], moving: ["shadow"], buffer: ["buffer"], probe: [], glow: ["effects"], compose: ["effects"], passes: ["effects"],
    });
  });

  it("tell of every frame the pacer held back, and of no other", () => {
    const { renderer, stage } = world();
    let signaled = false;
    const gl = { fenceSync: () => ({}), getSyncParameter: () => (signaled ? 3 : 4), SIGNALED: 3, deleteSync: () => {}, isContextLost: () => false };
    Object.assign(stage, { pacer: new GpuPacer(gl as unknown as ConstructorParameters<typeof GpuPacer>[0]) });
    let refused = 0;
    const split = splitOf();
    countCityWork(split, { stage, renderer, refused: () => refused++ });
    const seen: [boolean, number][] = [];
    const ask = () => seen.push([stage.pacer.canDraw, refused]);
    split.begin();
    ask();
    stage.pacer.drawn();
    stage.pacer.drawn();
    ask();
    signaled = true;
    ask();
    expect(seen).toEqual([[true, 0], [false, 1], [true, 1]]);
  });

  it("are not counted in a game without the trial: its calls are the classes' own", () => {
    const { renderer, stage } = world();
    const own = [renderer["characters"], renderer["crowd"], renderer["drones"], renderer.vehicles, stage.pacer, stage.scene.postProcessManager].flatMap((o) => ["update", "canDraw", "drawn", "_finalizeFrame"].filter((name) => Object.hasOwn(o, name)));
    expect([own, RenderTargetTexture.prototype.render === render, SpringBones.prototype.update === update]).toEqual([[], true, true]);
  });
});
