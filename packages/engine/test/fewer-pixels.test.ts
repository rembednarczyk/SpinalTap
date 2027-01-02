import { afterEach, describe, expect, it, vi } from "vitest";
import { type Engine, FreeCamera, type PostProcess, Vector3 } from "../src/babylon";
import { GameplayPost } from "../src/effects/gameplay-post";
import { type FewerPixels, UPSCALE_FRAGMENT, inkStep } from "../src/npr/fewer-pixels";
import { Grading } from "../src/npr/grading";
import { type RenderQuality, qualityTier } from "../src/npr/quality";
import { SpeedLines } from "../src/npr/speed-lines";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { captureFrame } from "../src/renderer/frame-capture";
import { Stage, type StageOptions } from "../src/renderer/stage";
import { type FakePage, fakePage } from "./fixtures/fake-webgl";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";

/** The picture with fewer pixels than the canvas (ADR-0079 K2, `?piksele=`): its sizes, its passes and its last one's program. */

const made: Stage[] = [];
const stageOn = (page: FakePage, quality: RenderQuality, pixels?: FewerPixels): Stage => {
  const stage = new Stage(page.canvas, { reference: false, quality, ...(pixels ? { pixels } : {}) });
  made.push(stage);
  return stage;
};
afterEach(() => {
  for (const stage of made.splice(0)) stage.dispose();
  vi.unstubAllGlobals();
});

const up = (share: number): FewerPixels => ({ share, way: "upscale" });
const plain = (share: number): FewerPixels => ({ share, way: "plain" });
type Size = readonly [number, number];
const sizes = (page: FakePage, engine: Engine) => ({ canvas: [page.canvas.width, page.canvas.height], picture: [engine.getRenderWidth(), engine.getRenderHeight()] });
/** Width, height and pixel ratio of a window, and today's canvas on it. */
const PHONE = [900, 405, 2.6] as const;

describe("the sizes of the canvas and of the picture", () => {
  it.each([
    ["low on a phone", "low", PHONE, [1350, 607], [1244, 560], [1129, 508]],
    ["low on an odd window", "low", [901, 407, 3], [1351, 610], [1246, 562], [1130, 510]],
    ["low on a plain screen", "low", [1280, 720, 1], [1280, 720], [1180, 663], [1070, 602]],
    ["medium", "medium", [1366, 768, 1.25], [1707, 960], [1574, 885], [1428, 803]],
    ["high", "high", [1601, 901, 1], [1601, 901], [1476, 830], [1339, 753]],
  ] as const)("%s: today's canvas without the parameter and with it, 0.85 and 0.7 of its pixels in the picture", (_, quality, [w, h, ratio], today, most, fewer) => {
    const size = (pixels?: FewerPixels) => {
      const page = fakePage(w, h, ratio);
      return sizes(page, stageOn(page, quality, pixels).engine);
    };
    expect(size()).toEqual({ canvas: today, picture: today });
    expect(size(up(1))).toEqual({ canvas: today, picture: today });
    expect(size(up(0.85))).toEqual({ canvas: today, picture: most });
    expect(size(up(0.7))).toEqual({ canvas: today, picture: fewer });
    // `zwykle`: the canvas is as small as the picture, and the browser stretches it.
    expect(size(plain(1))).toEqual({ canvas: today, picture: today });
    expect(size(plain(0.85))).toEqual({ canvas: most, picture: most });
    expect(size(plain(0.7))).toEqual({ canvas: fewer, picture: fewer });
    for (const [share, [pw, ph]] of [[0.85, most], [0.7, fewer]] as const) expect((pw * ph) / (today[0] * today[1])).toBeCloseTo(share, 2);
  });

  it("is today's canvas on every window, to the pixel", () => {
    for (const ratio of [1, 1.25, 1.5, 2, 2.625, 3]) {
      const page = fakePage(640, 411, ratio);
      const { engine } = stageOn(page, "high", up(0.7));
      for (let w = 641; w < 1000; w += 7) {
        page.size(w, 411);
        expect(sizes(page, engine).canvas, `${w} @${ratio}`).toEqual([w, 411].map((side) => Math.floor(side * ratio)));
      }
    }
  });

  /** The same steps on a window with the parameter and without it: the canvas is the same after each of them. */
  const beside = (quality: RenderQuality, pixels: FewerPixels, steps: readonly (readonly [string, (page: FakePage, stage: Stage) => void, Size])[]) => {
    const seen = [undefined, pixels].map((asked) => {
      const page = fakePage(...PHONE);
      const stage = stageOn(page, quality, asked);
      return steps.map(([name, step]) => (step(page, stage), [name, sizes(page, stage.engine)] as const));
    });
    steps.forEach(([name, , picture], i) => {
      expect(seen[1]![i]![1].canvas, name).toEqual(seen[0]![i]![1].canvas);
      expect(seen[1]![i]![1].picture, name).toEqual(picture);
    });
  };

  it("follows a turned phone, a dragged window and the player's slider", () => {
    beside("low", up(0.85), [
      ["turned", (page) => page.size(405, 900), [560, 1244]],
      ["turned back", (page) => page.size(900, 405), [1244, 560]],
      ["an odd window", (page) => page.size(733, 401), [1013, 554]],
      ["the slider at half", (_, stage) => stage.setRenderResolution(0.5), [506, 277]],
      ["dragged with the slider down", (page) => page.size(900, 405), [622, 280]],
      ["the slider at 0.8", (_, stage) => stage.setRenderResolution(0.8), [995, 448]],
      ["the slider at 0.8 again", (_, stage) => stage.setRenderResolution(0.8), [995, 448]],
      ["all of it again", (_, stage) => stage.setRenderResolution(1), [1244, 560]],
    ]);
  });

  it("keeps today's canvas on a page zoomed while it runs", () => {
    beside("high", up(0.7), [
      ["zoomed out", (page) => page.size(1800, 810, 1.3), [1957, 881]],
      ["a plain screen", (page) => page.size(1800, 810, 1), [1505, 677]],
    ]);
  });

  it("tells those that follow the size of every change, the picture's alone too", () => {
    const page = fakePage(...PHONE);
    const { engine } = stageOn(page, "low", up(0.85));
    const told: number[] = [];
    engine.onResizeObservable.add(() => void told.push(engine.getRenderWidth()));
    engine.resize();
    expect(told).toEqual([]);
    engine.resize(true);
    page.size(900, 300);
    page.size(600, 300);
    expect(told).toEqual([1244, 1244, 829]);
    // Each of the four sides alone; the canvas's are 1.085 of the picture's.
    for (const [w, h] of [[829.1, 414.1], [829.9, 414.1], [829.9, 414.9], [828.99, 414.9], [829.1, 414.1], [829.1, 413.99], [828.99, 413.99]] as const) expect(engine.setSize(w, h), `${w}x${h}`).toBe(true);
    expect(engine.setSize(828.98, 413.99)).toBe(false);
  });
});

/** The camera's passes as the renderer puts them on: the ink where the quality has it, the speed lines, the grade, the gameplay's. */
const game = (quality: RenderQuality, pixels?: FewerPixels, window: readonly [number, number, number] = PHONE) => {
  const page = fakePage(...window);
  const stage = stageOn(page, quality, pixels);
  const { scene } = stage;
  const camera = new FreeCamera("eye", new Vector3(0, 2, -5), scene);
  const tier = qualityTier(quality);
  new SpeedLines(scene, camera);
  const grading = new Grading(scene, camera, { reference: false, sharpen: tier.sharpen, bloom: tier.bloom, ...(pixels ? { pixels: { ...pixels, canvas: stage.larger } } : {}) });
  const post = new GameplayPost(scene, camera);
  const names = () => camera._postProcesses.filter((p): p is PostProcess => p !== null).map((p) => p.name);
  const pass = () => camera._postProcesses.find((p) => p?.name === "fewer-pixels")!;
  /** The programs are there a turn after they are first asked for. */
  const frame = async () => {
    scene.render();
    await new Promise((done) => setTimeout(done, 20));
    page.calls.length = 0;
    scene.render();
    const drawn: string[] = [];
    let at = "";
    for (const { name, args } of page.calls) {
      if (name === "viewport") at = args.join();
      if (name.startsWith("draw") && name !== "drawBuffers") drawn.push(at);
    }
    return drawn;
  };
  return { page, stage, scene, camera, grading, post, names, pass, frame };
};
/** What the last pass is told for its program. */
const told = (pass: PostProcess): Record<string, number | number[]> => {
  const seen: Record<string, number | number[]> = {};
  pass.onApplyObservable.notifyObservers({ setFloat: (name: string, v: number) => void (seen[name] = v), setFloat2: (name: string, x: number, y: number) => void (seen[name] = [x, y]) } as never);
  return seen;
};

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

  it("compiles today's programs without the parameter and with the slider's way, its own only for a picture drawn up", async () => {
    const programs = async (pixels?: FewerPixels) => {
      const g = game("high", pixels);
      g.scene.render();
      await new Promise((done) => setTimeout(done, 20));
      return g.page.calls.filter((c) => c.name === "shaderSource").map((c) => c.args[1] as string);
    };
    const today = await programs();
    expect(today.length).toBeGreaterThan(10);
    expect(today.some((text) => text.includes("grainSeed"))).toBe(false);
    expect(await programs(plain(1))).toEqual(today);
    // The bloom's blur goes by the picture's size, so its text differs; the programs are the same.
    const name = (text: string) => /SHADER_NAME .*/.exec(text)?.[0];
    expect((await programs(plain(0.85))).map(name)).toEqual(today.map(name));
    expect((await programs(up(0.85))).filter((text) => text.includes("grainSeed"))).toHaveLength(1);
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
    g.post.update(shown, false);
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
      renderer.lineArt!.postProcess.onApplyObservable.notifyObservers(new Proxy({}, { get: (_, key) => (name: string, ...v: number[]) => void (String(key) === "setFloat4" && (seen[name] = v)) }) as never);
      const { camera } = renderer.rig;
      const last = camera._postProcesses.find((p) => p?.name === "fewer-pixels");
      const viewport = vi.spyOn(camera.getEngine(), "setViewport");
      if (last) told(last);
      const at = viewport.mock.calls.map(([, ...size]) => size);
      return { step: seen["lineParams"]![0], at };
    };
    // The null engine's picture has 256 lines: with 0.05 of the pixels, one of 1145 in full.
    expect(of()).toEqual({ step: 1, at: [] });
    expect(of(up(0.05))).toEqual({ step: 1.05, at: [[999, 555]] });
    expect(of(plain(0.05))).toEqual({ step: 1, at: [] });
  });

  it("leaves the film's grain of today's and of the painted look, the ink without the shade on medium and the still without grain", () => {
    const of = (look: RendererOptions["look"], options: Partial<StageOptions> = {}) => {
      const { camera } = nullRenderer(look ? { look } : {}, options).rig;
      const passes = camera._postProcesses.filter((p): p is PostProcess => p !== null);
      const last = passes.find((p) => p.name === "fewer-pixels");
      const grain = passes.find((p) => p.name === "Grain") as (PostProcess & { intensity: number }) | undefined;
      return { grain: last ? told(last)["grainAmount"] : (grain?.intensity ?? null), shade: passes.some((p) => p.name.startsWith("contact")) };
    };
    const painted = { ink: false, rooms: false, towers: false, facades: false, dusk: false, paint: true, neons: false, wet: false, figures: false };
    for (const options of [{}, { pixels: up(0.85) }]) {
      expect(of(undefined, options)).toEqual({ grain: 6, shade: false });
      expect(of(painted, options)).toEqual({ grain: 3, shade: false });
    }
    expect(of(undefined, { reference: true })).toEqual({ grain: null, shade: false });
  });
});

/** The last pass's program on the CPU (`glsl-functions.ts`), over a small picture drawn up here; whole numbers are floats there. */
type Rgb = readonly [number, number, number];
type Paint = (x: number, y: number) => Rgb;
let reads: string[] = [];
const upscale = (() => {
  let paint: Paint = () => [0, 0, 0];
  const text = UPSCALE_FRAGMENT.replace("ivec2 last;", "vec2 last = vec2(0.0);").replace(/\bivec2 (?=\w)/g, "vec2 ");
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

/** What the browser would draw there: the mean of the four pixels around, by their distance. */
const stretched = (picture: Paint, [w, h]: Size, [u, v]: Size): number[] => {
  const [x, y] = [u * w - 0.5, v * h - 0.5];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const of = (dx: number, dy: number) => picture(Math.min(Math.max(i + dx, 0), w - 1), Math.min(Math.max(j + dy, 0), h - 1));
  return [0, 1, 2].map((c) => (of(0, 0)[c]! * (i + 1 - x) + of(1, 0)[c]! * (x - i)) * (j + 1 - y) + (of(0, 1)[c]! * (i + 1 - x) + of(1, 1)[c]! * (x - i)) * (y - j));
};
const everywhere = ([w, h]: Size): Size[] => Array.from({ length: w * h }, (_, n) => [n % w, Math.floor(n / w)] as const);

describe("the program that draws the picture up", () => {
  const noisy: Paint = (x, y) => [0.2 + ((x * 7 + y * 13) % 11) / 30, 0.3 + ((x * 5 + y * 3) % 7) / 20, 0.4 + ((x * 3 + y * 11) % 13) / 40];

  it("draws what was accepted on the pictures, number by number", () => {
    // At a quarter of its sharpening, where few of them stop at the limits, and as it is set.
    const drawn = (amount: number) => [[4, 5], [9, 3], [0, 0], [12, 7], [7, 9]].map(([x, y]) => upscale(noisy, SMALL, mid(WHOLE, x!, y!), { amount }).slice(0, 3).map((v) => Number(v.toFixed(4))));
    expect(drawn(0.5)).toEqual([[0.4354, 0.624, 0.4065], [0.4126, 0.4557, 0.5111], [0.2, 0.3, 0.4], [0.3259, 0.57, 0.5328], [0.2027, 0.5076, 0.4555]]);
    expect(drawn(2)).toEqual([[0.516, 0.624, 0.3563], [0.4733, 0.4648, 0.4862], [0.2, 0.3, 0.4], [0.2768, 0.57, 0.5251], [0.1833, 0.57, 0.3888]]);
  });

  it("draws a picture lying on its side or seen in a mirror the same way round", () => {
    for (const [x, y] of everywhere(WHOLE)) {
      const [u, v] = mid(WHOLE, x, y);
      // Right on a pixel's middle the four around it are those to its right and below, in the mirror too.
      if (y === 6) continue;
      const own = upscale(noisy, SMALL, [u, v]);
      const [w, h] = SMALL;
      for (const other of [upscale((i, j) => noisy(w - 1 - i, j), SMALL, [1 - u, v]), upscale((i, j) => noisy(i, h - 1 - j), SMALL, [u, 1 - v]), upscale((i, j) => noisy(j, i), [h, w], [v, u])])
        own.forEach((c, k) => expect(other[k], `${x}, ${y}`).toBeCloseTo(c, 9));
    }
  });

  it("reads four pixels and no more where the four around are all but one, twelve from an edge on, never past the picture", () => {
    for (const c of [0, 1, 2]) {
      const step = (by: number): Paint => (x, y) => [0, 1, 2].map((k) => 0.5 + (k === c && (x + y) % 2 === 1 ? by / 255 : 0)) as unknown as Rgb;
      for (const by of [4.9, -4.9]) {
        const at = mid(WHOLE, 7, 4);
        const drawn = upscale(step(by), SMALL, at);
        expect(reads).toHaveLength(4);
        stretched(step(by), SMALL, at).forEach((v, k) => expect(drawn[k]).toBeCloseTo(v, 9));
      }
      for (const by of [5.1, -5.1]) {
        upscale(step(by), SMALL, mid(WHOLE, 7, 4));
        expect(reads).toHaveLength(12);
        expect(new Set(reads).size).toBe(12);
      }
    }
    const seen = new Set<string>();
    for (const [x, y] of everywhere(WHOLE)) {
      upscale(noisy, SMALL, mid(WHOLE, x, y));
      for (const at of reads) seen.add(at);
    }
    expect([...seen].sort()).toEqual(everywhere(SMALL).map((at) => at.join()).sort());
  });

  it("goes past the pixels around by a quarter of their contrast into the dark and 8% into the light, no further however hard it sharpens", () => {
    const edge: Paint = (x) => grey(x < 8 ? 0.4 : 0.6);
    const line: Paint = (x) => grey(x === 8 ? 0.3 : 0.5);
    for (const [picture, low, high] of [[edge, 0.4, 0.6], [line, 0.3, 0.5]] as const) {
      const [dark, light] = [low - 0.25 * (high - low), high + 0.08 * (high - low)];
      const row = (amount: number) => Array.from({ length: 200 }, (_, x) => upscale(picture, SMALL, [(x + 0.5) / 200, 0.5], { amount })[0]!);
      const hard = row(50);
      expect([Math.min(...hard), Math.max(...hard)].map((v) => Number(v.toFixed(6)))).toEqual([dark, light].map((v) => Number(v.toFixed(6))));
      // As it is set, the sharpening shows on both sides and stays within them.
      const set = row(2);
      expect(Math.min(...set)).toBeLessThan(low);
      expect(Math.max(...set)).toBeGreaterThan(high);
      expect(Math.min(...set)).toBeGreaterThanOrEqual(dark - 1e-9);
      expect(Math.max(...set)).toBeLessThanOrEqual(light + 1e-9);
    }
    // Black stays black.
    for (const x of [7, 8, 9]) expect(upscale((i) => grey(i < 8 ? 0 : 1), SMALL, mid(WHOLE, x, 5), { amount: 50 })[0]).toBeGreaterThanOrEqual(0);
  });

  it("draws a slanted edge closer to the whole picture's than the browser does", () => {
    const [small, whole]: Size[] = [[34, 34], [40, 40]];
    for (const slope of [0.2, 0.5, -0.35, 3]) {
      /** How much of a pixel `side` wide lies under the edge. */
      const covered = (side: number, x: number, y: number) => everywhere([8, 8]).filter(([i, j]) => (y + (j + 0.5) / 8) / side - 0.5 > slope * ((x + (i + 0.5) / 8) / side - 0.5)).length / 64;
      const picture: Paint = (x, y) => grey(0.2 + 0.6 * covered(small![0], x, y));
      let [own, browser] = [0, 0];
      for (const [x, y] of everywhere(whole!)) {
        const want = 0.2 + 0.6 * covered(whole![0], x, y);
        own += (upscale(picture, small!, mid(whole!, x, y), { amount: 0 })[0]! - want) ** 2;
        browser += (stretched(picture, small!, mid(whole!, x, y))[0]! - want) ** 2;
      }
      expect(own / browser, `slope ${slope}`).toBeLessThan(0.9);
    }
  });

  it("lays the film's grain on the canvas: most in the middle tones, none on black and white, as much as it is told", () => {
    const spread = (v: number, grain: number) => {
      const row = Array.from({ length: 60 }, (_, x) => upscale(() => grey(v), SMALL, [(x + 0.5) / 60, 0.3], { grain, seed: 1.5 })[0]! - v);
      return [Math.min(...row), Math.max(...row)] as const;
    };
    expect(spread(0.5, 0)).toEqual([0, 0]);
    const [least, most] = spread(0.5, 12);
    for (const [v, to] of [[-least, 12 / 255], [most, 12 / 255]] as const) {
      expect(v).toBeLessThanOrEqual(to + 1e-9);
      expect(v).toBeGreaterThan(to * 0.9);
    }
    const [darker] = spread(0.2, 12);
    expect(darker / least).toBeCloseTo((1 - Math.cos(0.4 * Math.PI)) / 2, 2);
    expect(Math.max(...spread(0, 12).map(Math.abs), ...spread(1, 12).map(Math.abs))).toBeLessThan(1e-9);
    // Another frame, other dust.
    const at = mid(WHOLE, 7, 4);
    expect(upscale(() => grey(0.5), SMALL, at, { grain: 12, seed: 1.2 })[0]).not.toBeCloseTo(upscale(() => grey(0.5), SMALL, at, { grain: 12, seed: 1.7 })[0]!, 4);
  });
});
