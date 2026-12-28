import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { Effect } from "../src/babylon";
import { dropLateCompiles } from "../src/renderer/effect-sources";

/**
 * A lost WebGL context comes back only for the effects that hold their shader's source (G-2126). The null engine
 * plays WebGL 2 here: the programs are kept by name on a context, as in the browser, and nothing is compiled.
 */
const SOURCE = { vertexSource: "void main(void) { gl_Position = vec4(0.0); }", fragmentSource: "void main(void) { gl_FragColor = vec4(1.0); }" };

const webgl = () => {
  const engine = new NullEngine();
  const programs: string[] = [];
  const context = { getExtension: () => null, deleteProgram: () => {} };
  Object.assign(engine, {
    _gl: context,
    _shaderPlatformName: "WEBGL2",
    createPipelineContext: () => ({ context, program: {}, isAsync: false, isReady: true, setEngine: () => {}, _fillEffectInformation: () => {}, dispose: () => {} }),
    _preparePipelineContextAsync: (_: unknown, vertex: string, ...rest: unknown[]) => {
      programs.push(vertex);
      (rest[8] as () => void)();
    },
    _executeWhenRenderingStateIsCompiled: (_: unknown, then: () => void) => then(),
    bindSamplers: () => {},
  });
  const load = (file: Promise<void>): Effect =>
    engine.createEffect(SOURCE, { attributes: [], uniformsNames: [], uniformBuffersNames: [], samplers: [], defines: "", fallbacks: null, onCompiled: null, onError: null, extraInitializationsAsync: () => file } as never, engine);
  return { engine, programs, load };
};

const settled = () => new Promise((done) => setTimeout(done, 0));

describe("the shaders' sources (G-2126)", () => {
  const made: NullEngine[] = [];
  afterAll(() => made.forEach((e) => e.dispose()));

  it.each([
    ["given up before its file came", true, 1],
    ["given up after it compiled", false, 2],
  ])("the next effect of the name of one %s has its own source", async (_, early, compiled) => {
    dropLateCompiles();
    const { engine, programs, load } = webgl();
    made.push(engine);
    let arrive = () => {};
    const first = load(new Promise((done) => (arrive = done)));
    if (early) first.dispose();
    arrive();
    await settled();
    if (!early) first.dispose();
    const next = load(Promise.resolve());
    await settled();
    expect(next).not.toBe(first);
    expect(next.isReady()).toBe(true);
    expect(next._vertexSourceCode).toContain("gl_Position");
    expect(programs).toHaveLength(compiled);
  });

  it("the game's stage guards them before its engine is made", async () => {
    const guard = vi.fn();
    vi.resetModules();
    vi.doMock("../src/renderer/effect-sources", () => ({ dropLateCompiles: guard }));
    try {
      const { Stage } = await import("../src/renderer/stage");
      // No WebGL in Node: the engine is as far as it gets.
      expect(() => new Stage({ getContext: () => null, addEventListener: () => {} } as unknown as HTMLCanvasElement, { quality: "medium" } as never)).toThrow();
      expect(guard).toHaveBeenCalledOnce();
    } finally {
      vi.doUnmock("../src/renderer/effect-sources");
      vi.resetModules();
    }
  });
});
