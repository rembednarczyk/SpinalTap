import { describe, expect, it, vi } from "vitest";
import { type FenceGl, GpuPacer } from "../src/renderer/gpu-pacer";
import type { Stage } from "../src/renderer/stage";
import { sceneStartPrep } from "../src/renderer/start-prep";
import { KEEPS_UP_MS, KEPT_UP_FRAMES } from "../src/renderer/third-frame";

/** Fences the test finishes by hand, as the GPU would. */
const fakeGl = () => {
  const fences: { done: boolean; deleted: boolean }[] = [];
  const context = { lost: false, nullStatus: false };
  const gl: FenceGl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    SYNC_STATUS: 2,
    SIGNALED: 3,
    fenceSync: () => {
      const f = { done: false, deleted: false };
      fences.push(f);
      return f as unknown as WebGLSync;
    },
    // A lost context answers null for every fence (WebGL spec).
    getSyncParameter: (sync) => (context.nullStatus ? null : (sync as unknown as { done: boolean }).done ? 3 : 4),
    deleteSync: (sync) => {
      (sync as unknown as { deleted: boolean }).deleted = true;
    },
    isContextLost: () => context.lost,
  };
  return { gl, fences, context };
};

describe("the warm-up under the loading screen", () => {
  it("draws no more than two frames ahead of the GPU, however fast its last ones were", async () => {
    const { gl, fences } = fakeGl();
    const pacer = new GpuPacer(gl, undefined, () => 0);
    for (let i = 0; i < KEPT_UP_FRAMES; i++) {
      pacer.drawn();
      fences[i]!.done = true;
      expect(pacer.canDraw).toBe(true);
    }
    let drawn = 0;
    const scene = { render: () => drawn++, whenReadyAsync: async () => {}, isReady: () => false };
    const prep = sceneStartPrep({ stage: { scene, pacer } as unknown as Stage, modelFiles: async () => [], cityKit: async () => {}, cityWaiting: () => 0 });
    void prep.run(() => {});
    const turns = async (count: number) => {
      for (let i = 0; i < count; i++) {
        prep.tick();
        for (let k = 0; k < 10; k++) await Promise.resolve();
      }
    };
    await turns(20);
    expect(drawn).toBe(2);
    fences[KEPT_UP_FRAMES]!.done = true;
    await turns(5);
    expect(drawn).toBe(3);
    prep.cancel();
  });
});

describe("GPU pacer (G-029)", () => {
  it("draws on while the GPU keeps up", () => {
    const { gl, fences } = fakeGl();
    const pacer = new GpuPacer(gl);
    for (let i = 0; i < 10; i++) {
      expect(pacer.canDraw).toBe(true);
      pacer.drawn();
      // A fast GPU: the frame is done before the next one, or a frame late as Chrome may report it.
      if (i > 0) fences[i - 1]!.done = true;
    }
    expect(fences.slice(0, -2).every((f) => f.deleted)).toBe(true);
  });

  it("holds the next frame while two drawn frames are unfinished, and resumes as one finishes", () => {
    const { gl, fences } = fakeGl();
    const pacer = new GpuPacer(gl);
    pacer.drawn();
    pacer.drawn();
    expect(pacer.canDraw).toBe(false);
    expect(pacer.canDraw).toBe(false);
    fences[0]!.done = true;
    expect(pacer.canDraw).toBe(true);
    expect(fences[0]!.deleted).toBe(true);
    expect(fences[1]!.deleted).toBe(false);
  });

  /** A pacer after `frames` frames, each finished `ms` after its drawing; `fill` tells how many more it lets through at once. */
  const after = (ms: number, frames = KEPT_UP_FRAMES) => {
    const { gl, fences, context } = fakeGl();
    let now = 1000;
    const pacer = new GpuPacer(gl, undefined, () => now);
    const fill = () => {
      let count = 0;
      for (; pacer.canDraw && count < 10; count++) pacer.drawn();
      return count;
    };
    /** The card finishes everything `ms` later. */
    const finish = (later: number) => {
      now += later;
      fences.forEach((f) => (f.done = true));
    };
    for (let i = 0; i < frames; i++) {
      expect(pacer.canDraw).toBe(true);
      pacer.drawn();
      finish(ms);
    }
    return { fences, context, pacer, fill, finish };
  };

  it("lets three frames in flight on a card that keeps up, two on one that does not (ADR-0079 C1)", () => {
    expect(KEEPS_UP_MS).toBe(300);
    expect([0, 100, 299, 300, 301, 1000].map((ms) => after(ms).fill())).toEqual([3, 3, 3, 3, 2, 2]);
  });

  it("lets two until the card has kept up for 60 frames", () => {
    expect(KEPT_UP_FRAMES).toBe(60);
    expect([0, 1, 59, 60, 61].map((frames) => after(50, frames).fill())).toEqual([2, 2, 2, 3, 3]);
  });

  it("times its frames by the page's own clock where it is given none", () => {
    const now = vi.spyOn(performance, "now");
    const lets = (frameMs: number): number => {
      const { gl, fences } = fakeGl();
      const pacer = new GpuPacer(gl);
      for (let i = 0; i < KEPT_UP_FRAMES; i++) {
        now.mockReturnValue(i * 1000);
        pacer.drawn();
        now.mockReturnValue(i * 1000 + frameMs);
        fences[i]!.done = true;
        expect(pacer.canDraw).toBe(true);
      }
      let drawn = 0;
      for (; pacer.canDraw; drawn++) pacer.drawn();
      return drawn;
    };
    try {
      expect(lets(KEEPS_UP_MS)).toBe(3);
      expect(lets(KEEPS_UP_MS + 1)).toBe(2);
    } finally {
      now.mockRestore();
    }
  });

  it("goes back to two at a single late frame, and counts anew", () => {
    const { pacer, fill, finish } = after(50);
    expect(fill()).toBe(3);
    finish(900);
    expect(fill()).toBe(2);
    finish(50);
    for (let i = 0; i < KEPT_UP_FRAMES - 3; i++) {
      expect(pacer.canDraw).toBe(true);
      pacer.drawn();
      finish(50);
    }
    expect(fill()).toBe(2);
    finish(50);
    expect(fill()).toBe(3);
  });

  it("takes the third frame away where the queue is full again whenever the page is ready, and never tells it where only two are measured", () => {
    for (const most of [3, 2]) {
      const { gl, fences } = fakeGl();
      let now = 0;
      const pacer = new GpuPacer(gl, most, () => now);
      let done = 0;
      const full = () => {
        let count = fences.length - done;
        for (; pacer.canDraw && count < 10; count++) pacer.drawn();
        return count;
      };
      const seen = new Set<number>();
      // The card takes 40 ms a frame, the page is always ready before it.
      for (let i = 0; i < 4 * KEPT_UP_FRAMES; i++) {
        seen.add(full());
        now += 40;
        fences[done++]!.done = true;
      }
      expect([...seen]).toEqual(most === 3 ? [2, 3] : [2]);
      expect(full()).toBe(2);
      // As the measurement gives the third back, it is there only if it was not judged by the frames with two.
      pacer.maxInFlight = 3;
      fences.slice(done).forEach((f) => (f.done = true));
      done = fences.length;
      expect(full()).toBe(most === 3 ? 2 : 3);
    }
  });

  it("keeps the third frame on such a card for the measurement, also where it had just gone (`?koszt=`)", () => {
    const { gl, fences } = fakeGl();
    let now = 0;
    const pacer = new GpuPacer(gl, undefined, () => now);
    const most: number[] = [];
    let done = 0;
    for (let i = 0; i < 400; i++) {
      if (i === 200) pacer.weighsThird = false;
      while (pacer.canDraw) pacer.drawn();
      most.push(fences.length - done);
      now += 40;
      fences[done++]!.done = true;
    }
    expect([most[199], new Set(most.slice(200))]).toEqual([2, new Set([3])]);
  });

  it("empties the queue of a page back from the background or from loading a save, and begins again with two", () => {
    const { pacer, fences, fill, finish } = after(50);
    fill();
    // No turn of the page for a minute; the card finished everything meanwhile.
    finish(60_000);
    expect(pacer.canDraw).toBe(true);
    expect(fences.every((f) => f.deleted)).toBe(true);
    expect(fill()).toBe(2);
  });

  it("begins with two again after a context loss and after a reset", () => {
    const lost = after(50);
    expect(lost.pacer.canDraw).toBe(true);
    lost.context.lost = true;
    expect(lost.pacer.canDraw).toBe(true);
    lost.context.lost = false;
    expect(lost.fill()).toBe(2);
    const restored = after(50);
    restored.fill();
    restored.pacer.reset();
    expect(restored.fill()).toBe(2);
  });

  it("lets the loading screen's frames run no more than two ahead on any card", () => {
    const { pacer } = after(0);
    expect(pacer.canDraw).toBe(true);
    const seen = [1, 2].map(() => {
      const may = pacer.canWarmUp;
      pacer.drawn();
      return may;
    });
    expect([...seen, pacer.canWarmUp, pacer.canDraw]).toEqual([true, true, false, true]);
  });

  it("draws again after a context loss: old fences never signal (G-029)", () => {
    const { gl, context } = fakeGl();
    const pacer = new GpuPacer(gl);
    pacer.drawn();
    pacer.drawn();
    context.lost = true;
    context.nullStatus = true;
    expect(pacer.canDraw).toBe(true);
    // Restored: the fences made before the loss are gone, new ones pace as before.
    context.lost = false;
    context.nullStatus = false;
    expect(pacer.canDraw).toBe(true);
    pacer.drawn();
    pacer.drawn();
    expect(pacer.canDraw).toBe(false);
  });

  it("counts a fence whose status reads null as finished", () => {
    const { gl, context } = fakeGl();
    const pacer = new GpuPacer(gl);
    pacer.drawn();
    pacer.drawn();
    context.nullStatus = true;
    expect(pacer.canDraw).toBe(true);
  });

  it("forgets the fences in flight on reset (context lost or restored)", () => {
    const { gl } = fakeGl();
    const pacer = new GpuPacer(gl);
    pacer.drawn();
    pacer.drawn();
    pacer.reset();
    expect(pacer.canDraw).toBe(true);
  });

  it("draws every frame without WebGL2 fences", () => {
    const pacer = new GpuPacer(null);
    for (let i = 0; i < 5; i++) {
      expect(pacer.canDraw).toBe(true);
      pacer.drawn();
    }
  });
});
