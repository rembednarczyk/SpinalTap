import { describe, expect, it } from "vitest";
import type { Steps } from "../src/renderer/drones/plan-steps";
import { FrameWork } from "../src/renderer/frame-work";

/** The work of the files that come in, over the frames in play (ADR-0142 C4). */

/** Work on a clock of its own: `n` steps of a millisecond each, then `name`. */
const scene = () => {
  let ms = 0;
  const work = new FrameWork(() => ms);
  const log: string[] = [];
  function* steps(name: string, n: number): Steps<string> {
    for (let i = 1; i <= n; i++) {
      ms++;
      log.push(`${name}${i}`);
      if (i < n) yield;
    }
    return name;
  }
  return { work, log, steps };
};

describe("the work of files over the frames", () => {
  it("is done at once till a frame gives it a slice: the loading screen, a game stepped by hand, a scene with no frames", async () => {
    const { work, log, steps } = scene();
    const first = work.do(steps("a", 3));
    expect(log).toHaveLength(3);
    expect(await first).toBe("a");
    work.run(Infinity);
    void work.do(steps("b", 2));
    expect(log).toHaveLength(5);
  });

  it("takes a slice of each frame in play, one file after another, and is ready only once all of it is done", async () => {
    const { work, log, steps } = scene();
    work.run(4);
    const done: string[] = [];
    const all = [work.do(steps("a", 6)), work.do(steps("b", 3))].map((p) => p.then((name) => done.push(name)));
    expect(log).toEqual([]);
    work.run(4);
    await Promise.resolve();
    expect([log.length, done]).toEqual([4, []]);
    work.run(4);
    await all[0];
    expect([log.slice(4), done]).toEqual([["a5", "a6", "b1", "b2"], ["a"]]);
    work.run(4);
    await all[1];
    expect([log.length, done]).toEqual([9, ["a", "b"]]);
  });

  it("does a step a frame at least, and all that is left once the slice has no end", async () => {
    const { work, log, steps } = scene();
    work.run(1);
    const a = work.do(steps("a", 5));
    work.run(0);
    expect(log).toEqual(["a1"]);
    work.run(Infinity);
    expect(log).toHaveLength(5);
    expect(await a).toBe("a");
  });

  it("fails the file whose work fails, and goes on with the next", async () => {
    const { work, steps } = scene();
    work.run(4);
    // eslint-disable-next-line require-yield
    const bad = work.do((function* (): Steps<string> { throw new Error("no head"); })());
    const good = work.do(steps("b", 1));
    const caught = bad.catch((e: Error) => e.message);
    work.run(4);
    expect([await caught, await good]).toEqual(["no head", "b"]);
  });
});
