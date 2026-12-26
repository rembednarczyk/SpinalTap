import { describe, expect, it } from "vitest";
import { FrameCost, type FrameCostDeps, type FrameRecord } from "../src/perf/frame-cost";
import { DRAW_PARTS, REST_PARTS, type WorkPart, workOf } from "../src/perf/frame-work";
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
    /** What the page does after a turn: the HUD's components. */
    const late = { ms: 0 };
    const cost = new FrameCost({
      engine: { onBeginFrameObservable: begin, onEndFrameObservable: end } as unknown as FrameCostDeps["engine"],
      scene: { onBeforeRenderObservable: before, onAfterRenderObservable: after } as unknown as FrameCostDeps["scene"],
      gl, clock: () => now, beat: () => Math.floor(now / 16) * 16, after: (run) => ((now += late.ms), run()), onFrame: (f) => frames.push(f), onGpu: () => {},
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
    /** A turn at `at` whose every moment is known: what runs in it, each in its own time. */
    const work = (at: number, inFrame: () => void, inDrawing: () => void) => {
      now = at;
      begin.run();
      inFrame();
      before.run();
      inDrawing();
      after.run();
      end.run();
    };
    const spend = (ms: number) => void (now += ms);
    return { frames, turn, cost, late, work, spend };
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

  it("tells what those turns took, how often the pacer held the frame back, and how many beats of the screen it stood", () => {
    const { frames, turn, cost } = loop();
    turn(0);
    turn(18, false);
    cost.refuse();
    turn(32, false, 1);
    cost.refuse();
    turn(50);
    turn(64);
    expect(frames.map((f) => [f.cpu, f.idle, f.refused, f.gap])).toEqual([[14, 7, 2, 48], [7, 0, 0, 16]]);
  });

  it("tells the longest turn since the frame before began, its own among them: this one's makes the next one late", () => {
    const { frames, turn } = loop();
    turn(0, true, 1);
    turn(16, false, 9);
    turn(32, false);
    expect(frames).toEqual([]);
    turn(48, true, 20);
    turn(80);
    turn(96);
    expect(frames.map((f) => [f.cpu, f.turn, f.gap])).toEqual([[42, 12, 48], [7, 27, 32], [7, 7, 16]]);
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

  describe("by part", () => {
    /** A game whose parts take known times, each named for the split. */
    const game = (spend: (ms: number) => void) => ({
      springs: () => spend(0.7),
      poses() {
        spend(1.1);
        this.springs();
        this.springs();
        spend(0.2);
      },
      get done() {
        spend(0.3);
        return true;
      },
      shadow: () => spend(3.5),
      broken() {
        spend(0.4);
        throw new Error("half way");
      },
    });
    const watched = () => {
      const l = loop();
      const g = game(l.spend);
      const parts: readonly [keyof typeof g, WorkPart][] = [["springs", "springs"], ["poses", "poses"], ["done", "ask"], ["shadow", "shadow"], ["broken", "cars"]];
      for (const [name, part] of parts) l.cost.split.watch(g, name, () => part);
      l.work(0, () => {}, () => {});
      return { ...l, g };
    };

    it("gives each its own time, without what ran inside it, and all of them make the processor's", () => {
      const { frames, work, spend, late, cost, g } = watched();
      late.ms = 0.9;
      work(30, () => (cost.step(() => spend(2.3)), g.poses(), spend(0.6), expect(g.done).toBe(true)), () => (spend(1.5), g.shadow(), spend(2.5)));
      work(60, () => {}, () => {});
      const [{ work: of, cpu, step, draw }, { turn }] = frames as [FrameRecord, FrameRecord];
      const rounded = Object.fromEntries(Object.entries(of).map(([part, ms]) => [part, Math.round(ms * 1000) / 1000]));
      expect(rounded).toEqual({ step: 2.3, shadow: 3.5, buffer: 0, image: 4, effects: 0, poses: 1.3, springs: 1.4, drones: 0, cars: 0, tiles: 0, hud: 0.9, ask: 0.3, other: 0.6 });
      // From the turn's start to the HUD's end, on the clock: 14.3 ms.
      expect([cpu, turn].map((ms) => Math.abs(ms - 14.3) < 0.001)).toEqual([true, true]);
      expect(Math.abs(step + draw + workOf(of, REST_PARTS) - cpu)).toBeLessThan(0.001);
      expect([step, draw]).toEqual([of.step, workOf(of, DRAW_PARTS)]);
    });

    it("leaves a step whole, whatever of the parts runs in it", () => {
      const { frames, work, cost, g } = watched();
      work(30, () => cost.step(() => g.poses()), () => {});
      expect([frames[0]!.step.toFixed(1), frames[0]!.work.poses, frames[0]!.work.springs]).toEqual(["2.7", 0, 0]);
    });

    it("counts nothing outside a turn, nor a part that says it is none", () => {
      const { frames, work, cost, g, spend } = watched();
      g.poses();
      expect(g.done).toBe(true);
      const other = { run: () => spend(1) };
      cost.split.watch(other, "run", () => null);
      work(30, () => other.run(), () => {});
      expect([frames[0]!.cpu, frames[0]!.work.other, frames[0]!.work.poses]).toEqual([1, 1, 0]);
    });

    it("goes on after a call that throws, and after a turn that broke off", () => {
      const { frames, work, spend, g } = watched();
      work(30, () => (expect(() => g.broken()).toThrow("half way"), spend(1)), () => {});
      expect([frames[0]!.work.cars.toFixed(1), frames[0]!.work.other.toFixed(1)]).toEqual(["0.4", "1.0"]);
      expect(() => work(60, () => { throw new Error("no end"); }, () => {})).toThrow("no end");
      work(90, () => spend(1), () => {});
      expect(frames[1]!.cpu).toBe(1);
    });

    it("tells of a name that is not there", () => {
      const { cost } = loop();
      expect(() => cost.split.watch({} as { gone: () => void }, "gone", () => "cars")).toThrow("gone");
    });
  });
});
