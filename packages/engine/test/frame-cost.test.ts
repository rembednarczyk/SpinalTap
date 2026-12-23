import { describe, expect, it } from "vitest";
import { FrameCost, type FrameCostDeps, type FrameRecord } from "../src/perf/frame-cost";
import { GlWatch, NAMES_KEPT, type WatchedGl } from "../src/perf/gl-watch";
import { GpuTimer, MAX_QUERIES, type TimerGl } from "../src/perf/gpu-timer";

/** Where a frame's time goes (ADR-0079 E3b, `?koszt=`), on a clock and a graphics card of the test's own. */

const observable = () => {
  const runs: (() => void)[] = [];
  return { add: (run: () => void) => runs.push(run), run: () => runs.forEach((r) => r()) };
};

/** A context that only answers; `queries` that are ready come out in order. */
const card = (extension = true) => {
  const state = { disjoint: false, ready: true, made: 0, open: 0, deleted: 0, ns: 5e6 };
  const gl = {
    QUERY_RESULT: 1, QUERY_RESULT_AVAILABLE: 2,
    getExtension: () => (extension ? { TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 } : null),
    getParameter: () => state.disjoint,
    createQuery: () => ({ id: state.made++ }),
    deleteQuery: () => void state.deleted++,
    beginQuery: () => void state.open++,
    endQuery: () => void state.open--,
    getQueryParameter: (_q: unknown, name: number) => (name === 2 ? state.ready : state.ns),
    shaderSource: () => {}, linkProgram: () => {}, createBuffer: () => "buffer", createTexture: () => "texture", bufferData: () => {},
  };
  return { gl: gl as unknown as WatchedGl & TimerGl, state };
};

describe("the work asked of the graphics card", () => {
  it("counts it from one take to the next, with the names of the first programs, and lets every call through", () => {
    const { gl } = card();
    const watch = new GlWatch(gl);
    const program = (name: string) => {
      gl.shaderSource({} as WebGLShader, `#version 300 es\n#define SHADER_NAME vertex:${name}\n`);
      gl.shaderSource({} as WebGLShader, `#version 300 es\n#define SHADER_NAME fragment:${name}\n`);
      gl.linkProgram({} as WebGLProgram);
    };
    for (const name of ["facade", "facade", "ground", "sky", "rain"]) program(name);
    expect(gl.createBuffer()).toBe("buffer");
    gl.bufferData(1, new Float32Array(10), 2);
    gl.bufferData(1, 60, 2);
    gl.createTexture();
    const work = watch.take();
    expect(work).toEqual({ programs: 5, names: ["facade", "ground", "sky"], buffers: 1, bufferBytes: 100, textures: 1 });
    expect(work.names.length).toBe(NAMES_KEPT);
    expect(watch.take()).toEqual({ programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 });
  });
});

describe("the graphics card's time", () => {
  const timer = (extension = true) => {
    const c = card(extension);
    const times: number[] = [];
    const t = new GpuTimer(c.gl, (ms) => times.push(ms));
    const frame = () => (t.begin(), t.end());
    return { ...c, times, t, frame };
  };

  it("comes in ms once the card has answered", () => {
    const { t, times, state, frame } = timer();
    state.ready = false;
    frame();
    t.poll();
    expect(times).toEqual([]);
    state.ready = true;
    t.poll();
    expect([times, state.deleted]).toEqual([[5], 1]);
  });

  it("is thrown away after a disjoint clock", () => {
    const { t, times, state, frame } = timer();
    frame();
    state.disjoint = true;
    t.poll();
    expect([times, state.deleted]).toEqual([[], 1]);
  });

  it("asks no more than a few at once of a card that never answers", () => {
    const { state, frame } = timer();
    state.ready = false;
    for (let i = 0; i < MAX_QUERIES * 3; i++) frame();
    expect([state.made, state.open]).toEqual([8, 0]);
  });

  it("asks nothing where the browser does not give it", () => {
    const { t, state, frame } = timer(false);
    frame();
    t.poll();
    expect([t.available, state.made, new GpuTimer(null, () => {}).available]).toEqual([false, 0, false]);
  });
});

describe("a frame's cost", () => {
  const loop = (gl: FrameCostDeps["gl"] = null) => {
    let now = 0;
    const [begin, end, before, after] = [observable(), observable(), observable(), observable()];
    const frames: FrameRecord[] = [];
    const cost = new FrameCost({
      engine: { onBeginFrameObservable: begin, onEndFrameObservable: end } as unknown as FrameCostDeps["engine"],
      scene: { onBeforeRenderObservable: before, onAfterRenderObservable: after } as unknown as FrameCostDeps["scene"],
      gl, clock: () => now, onFrame: (f) => frames.push(f), onGpu: () => {},
    });
    /** One turn of the page `at`: a step of 2 ms, 1 ms (and `more`) of the rest and, when it draws, 4 ms of drawing. */
    const turn = (at: number, draws = true, more = 0) => {
      now = at;
      begin.run();
      cost.step(() => (now += 2));
      now += 1 + more;
      if (draws) {
        before.run();
        now += 4;
        after.run();
      }
      end.run();
    };
    return { frames, turn, cost };
  };

  it("splits the processor's time into the steps, the drawing and the rest", () => {
    const { frames, turn } = loop();
    turn(0);
    expect(frames).toEqual([]);
    turn(30);
    expect(frames).toMatchObject([{ at: 37, ms: 30, cpu: 7, step: 2, draw: 4 }]);
  });

  it("counts the turns that drew nothing to the frame after them", () => {
    const { frames, turn } = loop();
    turn(0);
    turn(16, false);
    turn(32);
    expect(frames).toMatchObject([{ ms: 32, cpu: 10, turn: 7, step: 4, draw: 4 }]);
  });

  it("tells the longest turn of each frame anew", () => {
    const { frames, turn } = loop();
    turn(0);
    turn(16, false, 9);
    turn(32, false);
    expect(frames).toEqual([]);
    turn(48);
    turn(64);
    expect(frames.map((f) => [f.cpu, f.turn])).toEqual([[22, 12], [7, 7]]);
  });

  it("counts no frame for the time the page was out of sight", () => {
    const { frames, turn, cost } = loop();
    turn(0);
    turn(30);
    cost.skip();
    turn(60_000);
    turn(60_030);
    expect(frames.map((f) => f.ms)).toEqual([30, 30]);
  });

  it("carries the graphics card's work of that time", () => {
    const { gl } = card();
    const { frames, turn } = loop(gl);
    turn(0);
    gl.createTexture();
    turn(30);
    turn(60);
    expect(frames.map((f) => f.textures)).toEqual([1, 0]);
  });
});
