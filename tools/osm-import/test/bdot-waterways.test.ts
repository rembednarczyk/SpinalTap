import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type BdotWatercourse, loadWatercourses } from "../../gugik/src/extracts.ts";
import { bdotWaterway, STRAY, WIDE } from "../src/bdot-waterways.ts";
import { type Line } from "../src/features.ts";
import { lineLength } from "../src/geometry.ts";
import { geoToWorld } from "../src/project.ts";

const OSM_DIR = join(import.meta.dirname, "../../../data/osm");

/** BDOT10k etap 3: a small watercourse OSM drew off its channel takes BDOT10k's course. */

// A ditch along z, 1.5 m wide in BDOT10k, from z = 0 to z = 100.
const ditch: BdotWatercourse = { id: "ditch", kind: "rów melioracyjny", width: 1.5, line: [{ x: 0, z: 0 }, { x: 0, z: 100 }] };
const way = (dx: number, tags: Record<string, string> = {}): Line => ({
  id: "w1",
  osmId: 1,
  tags: { waterway: "stream", ...tags },
  line: [{ x: dx, z: 90 }, { x: dx, z: 10 }],
});

describe("BDOT10k's course for a small watercourse (BDOT10k etap 3)", () => {
  it("moves a stream drawn 6 m off the ditch onto it, its own direction and span, with BDOT10k's width", () => {
    const moved = bdotWaterway(way(6), [ditch]);
    expect(moved.line).toEqual([{ x: 0, z: 90 }, { x: 0, z: 10 }]);
    expect(moved.tags.width).toBe("1.5");
  });

  it("keeps a stream within STRAY of BDOT10k's line, one farther than ALONG, a river and a culvert", () => {
    expect(bdotWaterway(way(STRAY - 0.5), [ditch]).line[0]!.x).toBe(STRAY - 0.5);
    expect(bdotWaterway(way(13), [ditch]).line[0]!.x).toBe(13);
    expect(bdotWaterway(way(6, { waterway: "river" }), [ditch]).line[0]!.x).toBe(6);
    expect(bdotWaterway(way(6, { tunnel: "culvert" }), [ditch]).line[0]!.x).toBe(6);
  });

  it("keeps a way beside a river or a channel wider than WIDE, and one crossing a ditch", () => {
    const river: BdotWatercourse = { ...ditch, id: "river", kind: "rzeka", width: 13 };
    const wide: BdotWatercourse = { ...ditch, id: "wide", kind: "strumień, potok lub struga", width: WIDE + 1 };
    expect(bdotWaterway(way(6, { waterway: "drain" }), [river]).line[0]!.x).toBe(6);
    expect(bdotWaterway(way(6), [wide]).line[0]!.x).toBe(6);
    // 16 m across the ditch, 8 m off at its ends (mean 4 m): BDOT10k's slice is 3 m of it.
    const across: Line = { ...way(0), line: [{ x: -8, z: 50 }, { x: 8, z: 53 }] };
    expect(bdotWaterway(across, [ditch]).line).toEqual(across.line);
  });

  it("keeps the drain at the Bystrzyca in Nabrzeże (w815441384) however it is turned", () => {
    const d = JSON.parse(readFileSync(join(OSM_DIR, "nabrzeze.json"), "utf8")) as { nodes: number[][]; ways: [number, number[], Record<string, string>?][] };
    const nodes = new Map(d.nodes.map((n) => [n[0]!, geoToWorld(n[1]!, n[2]!)]));
    const [id, refs, tags = {}] = d.ways.find((w) => w[0] === 815441384)!;
    const line = refs.map((r) => nodes.get(r)!);
    const c = { x: line.reduce((a, p) => a + p.x, 0) / line.length, z: line.reduce((a, p) => a + p.z, 0) / line.length };
    const courses = loadWatercourses();
    for (const deg of [0, 20, 45, 70]) {
      const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      const turned = line.map((p) => ({ x: c.x + (p.x - c.x) * cos - (p.z - c.z) * sin, z: c.z + (p.x - c.x) * sin + (p.z - c.z) * cos }));
      const l: Line = { id: `w${id}`, osmId: id, tags, line: turned };
      expect(bdotWaterway(l, courses), `obrót ${deg}°`).toBe(l);
    }
  });

  it("keeps OSM's own width", () => {
    expect(bdotWaterway(way(6, { width: "2" }), [ditch]).tags.width).toBe("2");
  });

  it("moves only Nabrzeże's ditch of the map's watercourses onto BDOT10k's; the Czechówka keeps OSM's course", () => {
    const courses = loadWatercourses();
    const moved: string[] = [];
    for (const file of readdirSync(OSM_DIR).filter((f) => f.endsWith(".json"))) {
      const d = JSON.parse(readFileSync(join(OSM_DIR, file), "utf8")) as { nodes: number[][]; ways: [number, number[], Record<string, string>?][] };
      const nodes = new Map(d.nodes.map((n) => [n[0]!, geoToWorld(n[1]!, n[2]!)]));
      for (const [id, refs, tags = {}] of d.ways) {
        if (tags.waterway === undefined) continue;
        const l: Line = { id: `w${id}`, osmId: id, tags, line: refs.map((r) => nodes.get(r)!) };
        const m = bdotWaterway(l, courses);
        if (m !== l) moved.push(`${l.id} ${m.tags.width} ${Math.round(lineLength(m.line))}`);
      }
    }
    expect(moved).toEqual(["w995914397 1.5 116"]);
  });
});
