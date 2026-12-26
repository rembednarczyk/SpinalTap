import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CITY_PROP_FILES, cityPropUrls } from "../src/city-prop-files";

/** One list of the props' files for the game and the Lublin preview (god object hunt 22.12, H8). */

const city = new URL("../public/city/", import.meta.url);

describe("the city's props files", () => {
  it("lists every props file of public/city once, so a new one is not forgotten", () => {
    const props = readdirSync(city).filter((f) => f.endsWith("-props.glb"));
    const listed: readonly string[] = CITY_PROP_FILES;
    expect(listed.filter((f) => !f.startsWith("vehicles/")).sort()).toEqual(props.sort());
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("points at the files next to the page, in the list's order", () => {
    const urls = cityPropUrls("https://example.com/gra/index.html");
    expect(urls[0]).toBe("https://example.com/gra/city/city-props.glb");
    expect(urls.map((u) => u.replace("https://example.com/gra/city/", ""))).toEqual([...CITY_PROP_FILES]);
  });

  it.each(["main.tsx", "game-renderer.ts", "lublin-preview/preview-main.ts"])("%s names no props file of its own", (f) => {
    expect(readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8")).not.toMatch(/(?:-props|\/veh-[a-z-]+)\.glb["'`]/);
  });
});
