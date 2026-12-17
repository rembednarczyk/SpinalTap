import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { DATED_MANIFESTS, restoreDateOnly } from "../../map-refresh/src/files.ts";
import { FETCH_MANIFEST, FetchManifest, sha256Of } from "../src/fetch-manifest.ts";

const bytes = (s: string) => new TextEncoder().encode(s);
const OSM = "osm-22.55620_51.24559_22.56150_51.24788.osm";
const NMT = "nmt-748000-381500-748500-382000.asc";

describe("raw tiles manifest of osm:fetch (ADR-0114 E3a)", () => {
  it("records a downloaded tile and checks a cached one against it", () => {
    const m = new FetchManifest(null);
    m.record(OSM, "https://api.openstreetmap.org/api/0.6/map?bbox=1", bytes("<osm/>"), "2026-12-13");
    expect(m.recorded).toBe(true);
    expect(m.get(OSM)).toEqual({ url: "https://api.openstreetmap.org/api/0.6/map?bbox=1", fetched: "2026-12-13", bytes: 6, sha256: sha256Of(bytes("<osm/>")) });
    expect(m.check(OSM, bytes("<osm/>"))).toBeNull();
    const other = m.check(OSM, bytes("<osm>"));
    expect(other).toContain(sha256Of(bytes("<osm>")));
    expect(other).toContain(sha256Of(bytes("<osm/>")));
    expect(m.check(NMT, bytes("ncols 1"))).toContain("not in data/osm/sources/tiles.json");
  });

  it("reads back what it wrote, with tiles sorted whatever the order of downloads", () => {
    const a = new FetchManifest(null);
    a.record(OSM, "u1", bytes("a"), "2026-12-13");
    a.record(NMT, "u2", bytes("b"), "2026-12-13");
    const b = new FetchManifest(null);
    b.record(NMT, "u2", bytes("b"), "2026-12-13");
    b.record(OSM, "u1", bytes("a"), "2026-12-13");
    expect(a.text()).toBe(b.text());
    const read = new FetchManifest(a.text());
    expect(read.recorded).toBe(false);
    expect(read.get(NMT)).toEqual(a.get(NMT));
    expect(read.check(OSM, bytes("a"))).toBeNull();
  });

  it("gets its old text back in map-refresh when the same tiles were fetched again", () => {
    expect(DATED_MANIFESTS).toContain(FETCH_MANIFEST);
    const root = mkdtempSync(join(tmpdir(), "fetch-manifest-"));
    try {
      const file = join(root, FETCH_MANIFEST);
      mkdirSync(dirname(file), { recursive: true });
      const old = new FetchManifest(null);
      old.record(OSM, "u1", bytes("a"), "2026-12-07");
      const same = new FetchManifest(old.text());
      same.record(OSM, "u1", bytes("a"), "2026-12-14");
      writeFileSync(file, same.text());
      expect(restoreDateOnly(root, new Map([[FETCH_MANIFEST, old.text()]]))).toEqual([FETCH_MANIFEST]);
      expect(readFileSync(file, "utf8")).toBe(old.text());
      const changed = new FetchManifest(old.text());
      changed.record(OSM, "u1", bytes("b"), "2026-12-14");
      writeFileSync(file, changed.text());
      expect(restoreDateOnly(root, new Map([[FETCH_MANIFEST, old.text()]]))).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
