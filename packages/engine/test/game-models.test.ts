import { describe, expect, it } from "vitest";
import { characterUrl } from "./body-geometry";
import { readModelFile, serveModels } from "./game-models";

const bytesOf = async (url: string): Promise<Uint8Array> => new Uint8Array(await (await fetch(url)).arrayBuffer());

describe("the models served from disk to `fetch` (#2201)", () => {
  it.each(["seki.vrm", "ganger.vrm"])("%s: the same bytes by its name and from a `data:` address", async (file) => {
    const url = characterUrl(file);
    expect(url).toMatch(/^data:/);
    serveModels();
    const disk = Array.from(readModelFile(file).subarray(0, 64));
    const [named, data] = [await bytesOf(file), await bytesOf(url)];
    expect(named.byteLength).toBeGreaterThan(1000);
    expect(data.byteLength).toBe(named.byteLength);
    expect(Array.from(named.subarray(0, 64))).toEqual(disk);
    expect(data.every((x, i) => x === named[i])).toBe(true);
  });
});
