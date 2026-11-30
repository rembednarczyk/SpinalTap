import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO } from "../src/paths.ts";
import { generatorSources } from "./city.ts";

/**
 * The city cache's key follows the files of `packages/` the generator imports (30.11): an edit of the
 * engine or of the simulation's game code leaves the cached city as it is, and the next shared test
 * run does not rebuild it first (112 s under load).
 */
describe("the city cache's key (generator sources)", () => {
  const files = generatorSources();

  it("takes the package files the generator imports, and none of the engine's", () => {
    expect(files).toContain("packages/core/src/index.ts");
    expect(files).toContain("packages/sim/src/content/lublin/furniture.ts");
    expect(files.filter((f) => f.startsWith("packages/engine/"))).toEqual([]);
    expect(files).not.toContain("packages/sim/src/content/street-props.ts");
    expect(files.length).toBeLessThan(400);
  });

  it("leaves the walk no file hidden behind a non-literal dynamic import", () => {
    const hidden = files.filter((f) => /import\(\s*[^"'\s)]/.test(readFileSync(join(REPO, f), "utf8")));
    expect(hidden).toEqual([]);
  });
});
