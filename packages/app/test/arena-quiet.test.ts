import { describe, expect, it } from "vitest";
import { countFetches, untilQuiet } from "../src/arena/quiet";

/** The arena waits for its figures' files (ADR-0144): a jacket that came in at 0.9 s was in some of the pictures of the strip. */

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("the requests on their way", () => {
  it("count until the answer has been read to its end, and the page gets the answer whole", async () => {
    let end = () => {};
    const body = new ReadableStream<Uint8Array>({
      start: (c) => {
        c.enqueue(new Uint8Array([1, 2]));
        end = () => c.close();
      },
    });
    const on = { fetch: (async () => new Response(body)) as typeof fetch };
    const open = countFetches(on);
    const asked = on.fetch("model.glb");
    expect(open()).toBe(1);
    const answer = await asked;
    await tick();
    expect(open()).toBe(1);
    end();
    expect(new Uint8Array(await answer.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
    await tick();
    expect(open()).toBe(0);
  });
  it("one that fails is over, and fails for the page too", async () => {
    const on = { fetch: (() => Promise.reject(new Error("no network"))) as typeof fetch };
    const open = countFetches(on);
    await expect(on.fetch("model.glb")).rejects.toThrow("no network");
    expect(open()).toBe(0);
  });
});

it("ends after three quiet frames in a row, a gap of two between a file and its mesh not taken for the end", async () => {
  const run = async (busy: string): Promise<number> => {
    let frames = 0;
    await untilQuiet(() => busy[frames - 1] === "x", async () => void frames++);
    return frames;
  };
  expect(await run("")).toBe(3);
  expect(await run("xx")).toBe(5);
  expect(await run("x..x")).toBe(7);
  expect(await run("x...x")).toBe(4);
});
