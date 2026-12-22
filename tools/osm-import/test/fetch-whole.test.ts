import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { FETCH_MANIFEST, sha256Of } from "../src/fetch-manifest.ts";
import { REPO } from "../src/paths.ts";

/**
 * `osm:fetch` itself, over a copy of its code in a throwaway repository and a network that answers from the test (G-1907):
 * a preloaded module replaces `fetch` and runs the pauses without waiting. Each edition of the data (`EDITION`) moves the
 * names of the places and the height of the ground, so a file says which download it came from.
 */
const NETWORK = `
const edition = process.env.EDITION, drops = process.env.DROPS.split(",");
const wait = setTimeout;
globalThis.setTimeout = (f, ms, ...a) => wait(f, 0, ...a);
let n = 0;
globalThis.fetch = async (url) => {
  n++;
  if (drops.includes(String(n)) || (drops.includes("on") && n >= Number(drops[0]))) throw new TypeError("fetch failed", { cause: Object.assign(new Error("other side closed"), { code: "UND_ERR_SOCKET" }) });
  const u = new URL(url);
  if (u.hostname === "api.openstreetmap.org") {
    const [lon, lat] = u.searchParams.get("bbox").split(",").map(Number);
    const id = Math.round(lon * 1e5) * 1e7 + Math.round(lat * 1e5);
    return new Response('<osm><node id="' + id + '" lat="' + (lat + 0.001) + '" lon="' + (lon + 0.001) + '"><tag k="amenity" v="bench"/><tag k="amenity" v="cafe"/><tag k="name" v="edition ' + edition + '"/></node></osm>');
  }
  const [e, north] = u.searchParams.getAll("SUBSET").map((s) => Number(/\\((\\d+)/.exec(s)[1]));
  return new Response("ncols 1\\nnrows 1\\nxllcorner " + e + "\\nyllcorner " + north + "\\ncellsize 1\\n" + (170 + Number(edition)) + "\\n");
};
`;

const root = mkdtempSync(join(tmpdir(), "osm-fetch-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
for (const d of ["tools/osm-import/src", "tools/orto/src", "tools/gugik/src", "packages/core/src"]) cpSync(join(REPO, d), join(root, d), { recursive: true });
writeFileSync(join(root, "package.json"), '{ "type": "module" }');
writeFileSync(join(root, "network.mjs"), NETWORK);

/** A run over the network of an edition; `drops`: the requests that lose their connection (`5,on`: every one from the fifth). */
const osmFetch = (edition: number, drops: string, ...args: string[]) =>
  spawnSync("node", ["--import", join(root, "network.mjs"), join(root, "tools/osm-import/src/fetch.ts"), ...args], { cwd: root, encoding: "utf8", env: { ...process.env, EDITION: String(edition), DROPS: drops } });

/** The committed files (no cache) with their bytes. */
const data = (): Record<string, string> =>
  Object.fromEntries(
    readdirSync(join(root, "data"), { recursive: true, encoding: "utf8" })
      .filter((f) => !f.startsWith("osm/cache") && statSync(join(root, "data", f)).isFile())
      .sort()
      .map((f) => [f, readFileSync(join(root, "data", f), "base64")]),
  );
/** The editions the districts' extracts came from. */
const editions = (): string[] => {
  const extracts = readdirSync(join(root, "data/osm")).filter((f) => f.endsWith(".json"));
  expect(extracts.length).toBeGreaterThan(5);
  return [...new Set(extracts.flatMap((f) => [...readFileSync(join(root, "data/osm", f), "utf8").matchAll(/edition \d+/g)].map((m) => m[0])))];
};

describe("pnpm osm:fetch cut short (G-1907, G-1916)", () => {
  it("leaves every district, its terrain and the manifest as they were, and the next run finishes from the cached tiles", () => {
    const whole = osmFetch(1, "", "--refresh");
    expect(whole.status, whole.stderr).toBe(0);
    const before = data();
    expect(Object.keys(before)).toEqual(expect.arrayContaining(["osm/krakowskie.json", "osm/points/furniture.json", "osm/sources/tiles.json", "terrain/krakowskie.bin"]));
    expect(editions()).toEqual(["edition 1"]);

    // From an empty cache, as a checkout in CI. The connection goes for good in the third district: two are down, their terrain too.
    rmSync(join(root, "data/osm/cache"), { recursive: true });
    const cut = osmFetch(2, "15,on", "--refresh");
    expect(cut.status).not.toBe(0);
    expect(cut.stderr).toContain("other side closed");
    expect(cut.stdout).toMatch(/^nmt stare-miasto: \d+×/m);
    expect(data()).toEqual(before);

    // The rest from the network, the first two districts from the cache: all of one edition, with no tile unknown to the manifest.
    const rest = osmFetch(2, "");
    expect(rest.status, rest.stderr).toBe(0);
    expect(rest.stdout).not.toContain("osm krakowskie tile");
    expect(rest.stderr).not.toContain("tiles.json");
    expect(editions()).toEqual(["edition 2"]);
    const manifest = JSON.parse(readFileSync(join(root, FETCH_MANIFEST), "utf8")) as { tiles: Record<string, { sha256: string }> };
    const cache = join(root, "data/osm/cache");
    for (const [name, t] of Object.entries(manifest.tiles)) expect(t.sha256, name).toBe(sha256Of(readFileSync(join(cache, name))));
    expect(readdirSync(cache).filter((f) => !(f in manifest.tiles))).toEqual([]);
  });

  it("goes on after a connection dropped once, as if it had not", () => {
    const r = osmFetch(3, "2,7", "--refresh");
    expect(r.status, r.stderr).toBe(0);
    expect(editions()).toEqual(["edition 3"]);
    expect(existsSync(join(root, "data/osm/cache/staged"))).toBe(false);
  });
});
