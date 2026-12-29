import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { serve } from "../src/site.ts";

const page = mkdtempSync(join(tmpdir(), "podglad-"));
writeFileSync(join(page, "index.html"), "strona");
afterAll(() => rmSync(page, { recursive: true }));

describe("the preview's server", () => {
  it("gives the game's garments where the game asks for them, and nothing beside its public files (G-2149)", async () => {
    const { url, close } = await serve(page, []);
    const got = async (path: string): Promise<number> => (await fetch(`${url}${path}`)).status;
    expect(await Promise.all(["/", "/garments/backpack.glb", "/garments/ktx2/backpack.glb", "/garments/none.glb", "/weapons/README.md"].map(got))).toEqual([200, 200, 200, 404, 404]);
    close();
  });
});
