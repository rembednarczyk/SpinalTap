p='packages/engine/test/fewer-pixels.test.ts'
s=open(p).read()
i=s.index('  it("is today\'s canvas on every window'); j=s.index('  /** The same steps on a window')
s=s[:i]+'''  it("is today's canvas on every window, to the pixel", () => {
    for (const ratio of [1, 1.25, 1.5, 2, 2.625, 3]) {
      const page = fakePage(640, 411, ratio);
      const { engine } = stageOn(page, "high", up(0.7));
      for (let w = 641; w < 1000; w += 7) {
        page.size(w, 411);
        expect(sizes(page, engine).canvas, `${w} @${ratio}`).toEqual([w, 411].map((side) => Math.floor(side * ratio)));
      }
    }
  });

'''+s[j:]
i=s.index("    // A change that leaves the canvas as it is"); j=s.index("  });\n});\n",i)
s=s[:i]+'''    // Each of the four sides alone; the canvas's are 1.085 of the picture's.
    for (const [w, h] of [[829.1, 414.1], [829.9, 414.1], [829.9, 414.9], [828.99, 414.9], [829.1, 414.1], [829.1, 413.99]] as const) expect(engine.setSize(w, h), `${w}x${h}`).toBe(true);
    expect(engine.setSize(829.12, 413.99)).toBe(false);
'''+s[j:]
i=s.index('const TODAY = {')
s=s[:i]+'''
describe("the passes of a frame", () => {
  /** What the grade draws on main, in the order of its passes, with the glow's four before it. */
  const BLOOM = ["highlights", "horizontal blur", "vertical blur", "bloomMerge"];
  const TODAY = { low: ["speed-lines", "Grain", "fxaa"], medium: ["speed-lines", "Grain", "fxaa"], high: ["speed-lines", ...BLOOM, "sharpen", "Grain", "fxaa"] };
  const FEWER = { low: ["speed-lines", "fxaa", "fewer-pixels"], medium: ["speed-lines", "fxaa", "fewer-pixels"], high: ["speed-lines", ...BLOOM, "fxaa", "fewer-pixels"] };

  it.each([["low", 8, 8], ["medium", 8, 8], ["high", 13, 12]] as const)("on %s: today's %i without the parameter and as the slider has it, %i with the picture drawn up", async (quality, today, fewer) => {
    for (const pixels of [undefined, plain(0.85)]) {
      const g = game(quality, pixels);
      expect(g.names()).toEqual(TODAY[quality]);
      const drawn = await g.frame();
      expect(drawn).toHaveLength(today);
      expect(drawn.at(-1)).toBe(`0,0,${g.page.canvas.width},${g.page.canvas.height}`);
    }
    const g = game(quality, up(0.85));
    const drawn = await g.frame();
    expect(g.names()).toEqual(FEWER[quality]);
    expect(drawn).toHaveLength(fewer);
    // The last one alone has the whole canvas; the ones before it, no more than the picture.
    const whole = `0,0,${g.page.canvas.width},${g.page.canvas.height}`;
    const [w, h] = sizes(g.page, g.stage.engine).picture;
    expect(w!).toBeLessThan(g.page.canvas.width);
    expect(drawn.indexOf(whole)).toBe(fewer - 1);
    expect(drawn.at(-2)).toBe(`0,0,${w},${h}`);
    for (const at of drawn.slice(0, -1)) expect(Number(at.split(",")[2]), at).toBeLessThanOrEqual(w!);
  });

  it("makes no program of its own without the parameter", async () => {
    const made = async (pixels?: FewerPixels) => {
      const g = game("low", pixels);
      const sources: string[] = [];
      vi.spyOn(g.stage.engine, "createEffect").mockImplementation(((real) => function (this: Engine, ...args: Parameters<Engine["createEffect"]>) {
        const effect = real.apply(this, args);
        sources.push(JSON.stringify(args[0]));
        return effect;
      })(g.stage.engine.createEffect) as Engine["createEffect"]);
      const late = game("low", pixels);
      await late.frame();
      return [g.names(), late.names()].flat().includes("fewer-pixels");
    };
    expect([await made(), await made(plain(0.85)), await made(up(1))]).toEqual([false, false, true]);
  });

  it("keeps its place behind whatever comes on later, and is put there once", () => {
    const g = game("high", up(0.85));
    const shown = { time: 0, aberration: 0, glitch: 0, scan: 1, heat: 0, heatMix: 0, hurt: 0, blur: 0, wake: 0, reduce: 0 };
    g.post.update(shown, true);
    expect(g.names().slice(-2)).toEqual(["fewer-pixels", "gameplay-fx"]);
    g.scene.render();
    expect(g.names().slice(-2)).toEqual(["gameplay-fx", "fewer-pixels"]);
    const chain = [...g.camera._postProcesses];
    g.scene.render();
    expect(g.camera._postProcesses).toEqual(chain);
    // Off again: the empty slots behind it are not another pass.
    g.post.update({ ...shown, scan: 0 }, true);
    g.grading.setBloom(false);
    g.scene.render();
    expect(g.names()).toEqual(["speed-lines", "fxaa", "fewer-pixels"]);
    g.camera._postProcesses.push(null as never);
    const length = g.camera._postProcesses.length;
    g.scene.render();
    expect(g.camera._postProcesses).toHaveLength(length);
    // The aberration of a glitch goes in front of it.
    g.grading.glitch();
    g.grading.update(0.1);
    g.scene.render();
    expect(g.names()).toEqual(["speed-lines", "ChromaticAberration", "fxaa", "fewer-pixels"]);
  });

  it("tells the last one the picture's size and the film's grain as it is now", async () => {
    const g = game("low", up(0.85));
    await g.frame();
    const random = vi.spyOn(Math, "random").mockReturnValue(0.25);
    g.grading.update(0);
    const calm = told(g.pass());
    expect(calm).toEqual({ source: [1244, 560], amount: 2, grainAmount: g.grading.pipeline.grain.intensity, grainSeed: 1.25 });
    expect(calm["grainAmount"]).toBeGreaterThan(0);
    g.grading.glitch();
    g.grading.update(0.1);
    expect(told(g.pass())["grainAmount"]).toBeGreaterThan(calm["grainAmount"] as number);
    // A turned phone: the next frame reads the picture's new size and fills the new canvas.
    random.mockRestore();
    g.page.size(405, 900);
    const drawn = await g.frame();
    expect(drawn.at(-1)).toBe("0,0,607,1350");
    expect(told(g.pass())["source"]).toEqual([560, 1244]);
  });

  it("draws the same frame after the browser took the context away and gave it back", async () => {
    const g = game("low", up(0.85));
    const before = await g.frame();
    await g.page.loseContext();
    expect(sizes(g.page, g.stage.engine)).toEqual({ canvas: [1350, 607], picture: [1244, 560] });
    expect(await g.frame()).toEqual(before);
    g.page.size(733, 401);
    expect(sizes(g.page, g.stage.engine)).toEqual({ canvas: [1099, 601], picture: [1013, 554] });
  });
});

describe("what is drawn or read past the passes", () => {
  it("the character menu has the whole canvas, and the game its picture after it, also where the menu failed", () => {
    const page = fakePage(...PHONE);
    const stage = stageOn(page, "low", up(0.85));
    const size = (): Size => [stage.engine.getRenderWidth(), stage.engine.getRenderHeight()];
    const seen: Size[] = [];
    stage.wholeCanvas(() => void seen.push(size()));
    expect(() => stage.wholeCanvas(() => {
      throw new Error("no menu");
    })).toThrow("no menu");
    seen.push(size());
    expect(seen).toEqual([[1350, 607], [1244, 560]]);
  });

  it("the character menu is drawn as ever where the canvas is the picture", () => {
    for (const pixels of [undefined, plain(0.85)]) {
      const stage = stageOn(fakePage(...PHONE), "low", pixels);
      expect(stage.larger).toBeNull();
      const draw = vi.fn();
      stage.wholeCanvas(draw);
      expect(draw).toHaveBeenCalledOnce();
    }
  });

  it("a capture takes the canvas, which has today's size", () => {
    const page = fakePage(...PHONE);
    const stage = stageOn(page, "low", up(0.7));
    Object.assign(page.canvas, { toDataURL: () => `${page.canvas.width}x${page.canvas.height}` });
    expect(captureFrame(stage)).toBe("1350x607");
  });
});

describe("the ink's step", () => {
  it("is today's without the parameter and with the slider's way", () => {
    for (const pixels of [undefined, plain(0.7), up(1)]) {
      const step = inkStep(1, pixels);
      expect([500, 719, 720, 721, 1080].map(step)).toEqual([1, 1, 1, 721 / 720, 1.5]);
    }
    expect(inkStep(1.5)(1080)).toBe(2.25);
  });

  it("keeps the line round the figures in a smaller picture of more than 720 lines, and there alone", () => {
    const step = inkStep(1, up(0.7));
    const sides = Math.sqrt(0.7);
    expect(step(721 * sides)).toBe(1.05);
    expect(step(719 * sides)).toBe(1);
    expect(step(720 * 1.04)).toBe(1.05);
    expect(step(720 * 1.06)).toBeCloseTo(1.06, 9);
    // A thicker line goes by its own.
    expect(inkStep(1.2, up(0.7))(601 * sides)).toBe(1.05);
    expect(inkStep(1.2, up(0.7))(599 * sides)).toBe(1);
  });

  it("reaches the line art and the last pass through the whole renderer", () => {
    const canvas = { canvasSize: { width: 999, height: 555 } };
    const of = (pixels?: FewerPixels) => {
      const renderer = nullRenderer({}, pixels ? { pixels } : {}, canvas);
      const seen: Record<string, number[]> = {};
      renderer.lineArt!.postProcess.onApply(new Proxy({}, { get: (_, key) => (name: string, ...v: number[]) => void (String(key) === "setFloat4" && (seen[name] = v)) }) as never);
      const { camera } = renderer.rig;
      const last = camera._postProcesses.find((p) => p?.name === "fewer-pixels");
      const viewport = vi.spyOn(camera.getEngine(), "setViewport");
      if (last) told(last);
      const at = viewport.mock.calls.map(([, ...size]) => size);
      renderer.dispose();
      return { step: seen["lineParams"]![0], at };
    };
    // The null engine's picture has 256 lines: with 0.05 of the pixels, one of 1145 in full.
    expect(of()).toEqual({ step: 1, at: [] });
    expect(of(up(0.05))).toEqual({ step: 1.05, at: [[999, 555]] });
    expect(of(plain(0.05))).toEqual({ step: 1, at: [] });
  });
});

/** The last pass's program on the CPU (`glsl-functions.ts`), over a small picture drawn up here; whole numbers are floats there. */
type Rgb = readonly [number, number, number];
type Paint = (x: number, y: number) => Rgb;
let reads: string[] = [];
const upscale = (() => {
  let paint: Paint = () => [0, 0, 0];
  const text = UPSCALE_FRAGMENT.replace("ivec2 last;", "vec2 last = vec2(0.0);").replace(/\\bivec2 (?=\\w)/g, "vec2 ");
  const program = glslProgram(text, [], {
    ivec2: (...v: Value[]) => (v.length === 1 && Array.isArray(v[0]) ? v[0] : v.length === 1 ? [v[0], v[0]] : v).map((x) => Math.trunc(x as number)),
    texelFetch: (_, at) => (reads.push((at as number[]).join()), [...paint(...(at as [number, number])), 1]),
  });
  return (picture: Paint, source: Size, at: Size, { amount = 2, grain = 0, seed = 1 } = {}): number[] => {
    paint = picture;
    reads = [];
    return program.call("main", [], { textureSampler: 0, vUV: [...at], source: [...source], amount, grainAmount: grain, grainSeed: seed, gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as number[];
  };
})();
const grey = (v: number): Rgb => [v, v, v];
/** The middle of pixel `x`, `y` of a canvas. */
const mid = ([w, h]: Size, x: number, y: number): Size => [(x + 0.5) / w, (y + 0.5) / h];
const SMALL: Size = [17, 11];
const WHOLE: Size = [20, 13];

describe("the program that draws the picture up", () => {
  it("TRY", async () => {
    const noisy: Paint = (x, y) => [((x * 7 + y * 13) % 11) / 11, ((x * 5 + y * 3) % 7) / 7, ((x * 3 + y * 11) % 13) / 13];
    const out = [[4, 5], [9, 3], [0, 0], [19, 12], [12, 7]].map(([x, y]) => upscale(noisy, SMALL, mid(WHOLE, x!, y!)));
    (await import("node:fs")).writeFileSync("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/piksele-try.txt", JSON.stringify([out, reads]));
    void grey;
  });
});
'''
s=s.replace('import { type Engine, FreeCamera, type GeometryBufferRenderer, type PostProcess, Scene, Vector3 } from','import { type Engine, FreeCamera, type PostProcess, Vector3 } from')
s=s.replace('import { LineArt } from "../src/npr/line-art";\n','')
s=s.replace('import { type FakePage, fakePage } from "./fixtures/fake-webgl";\n','import { type FakePage, fakePage } from "./fixtures/fake-webgl";\nimport { nullRenderer } from "./fixtures/null-renderer";\n')
open(p,'w').write(s)
p='packages/engine/test/fixtures/null-renderer.ts'
s=open(p).read()
s=s.replace('stageOptions: Partial<StageOptions> = {}): Bab','stageOptions: Partial<StageOptions> = {}, larger: Pick<LargerCanvas, "canvasSize"> | null = null): Bab')
s=s.replace('options: { quality: "medium", ...stageOptions }, pacer','options: { quality: "medium", ...stageOptions }, larger, pacer')
s=s.replace('import type { Stage,','import type { LargerCanvas } from "../../src/renderer/canvas-size";\nimport type { Stage,')
open(p,'w').write(s)
