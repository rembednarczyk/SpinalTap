// Lublin's map tiles in before a module of the city loads (ADR-0114 E1a).
import "../src/tiles-install.ts";
import { describe, expect, it } from "vitest";
import { crossingBands, inCrossingBand } from "../../../packages/sim/src/content/lublin/crossing-bands.ts";
import { loadBdotBusStops } from "../../gugik/src/extracts.ts";
import type { Pt } from "../src/geometry.ts";
import { loadDistricts } from "../src/props-osm.ts";
import { Site } from "../src/props-site.ts";
import { SIGN_REACH, kerbSpot, mapStops, signSpot, withStopSigns } from "../src/props-stop-signs.ts";
import { CITY_TABLES } from "../src/tile-tables.ts";

const chunks = CITY_TABLES.chunks;
const site = new Site(chunks);
const bands = crossingBands(chunks);

describe("stop signs by the kerb (BDOT10k stage 2)", () => {
  const stops = mapStops(loadDistricts(), loadBdotBusStops(), chunks);
  const signs = Object.values(CITY_TABLES.props).flatMap((kinds) => {
    const rows = kinds["bus-stop"] ?? [];
    return Array.from({ length: rows.length / 5 }, (_, k) => ({ x: rows[5 * k]!, z: rows[5 * k + 2]! }));
  });
  const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.z - b.z) < r;

  it("give every stop of the map exactly one sign within reach", () => {
    // 33 before Chopina, whose Krakowskie Przedmieście 02 and 04 (chopina-0-0) are the 34th and 35th; Narutowicza's
    // Zesłańców Sybiru 02, Mościckiego 02 and Okopowa 03 (narutowicza-0-0, ADR-0114, 20.12) the 36th to 38th; the 4 of
    // Zamojska's and Al. Unii's cells (20.12) the 39th to 42nd.
    expect(stops.length).toBe(42);
    const wrong = stops.flatMap((s) => {
      const n = signs.filter((g) => near(g, s.at, SIGN_REACH)).length;
      return n === 1 ? [] : [`${s.id} ${s.name}: ${n}`];
    });
    expect(wrong).toEqual([]);
  });

  it("stand the added signs on the pavement by the kerb, out of the zebras' mouths and the walls", () => {
    // The plan's signs stand on their OSM nodes; the others are the rule's.
    const added = signs.filter((g) => !stops.some((s) => s.id.startsWith("n") && near(g, s.at, 0.2)));
    // Krakowskie Przedmieście 02 and 04 of Chopina with the 15 before (Prusa 02 of czechowka-0-2 among them), and
    // Narutowicza's three (20.12), and the 4 of Zamojska's and Al. Unii's cells (20.12).
    expect(added.length).toBe(24);
    expect(added.filter((g) => !signSpot(site, bands, g))).toEqual([]);
    expect(signs.filter((g) => site.surfaceAt(g) === "road" || site.surfaceAt(g) === "building" || bands.some((b) => inCrossingBand(b, g)))).toEqual([]);
  });

  it("find a spot by the kerb for a post drawn at the back of a wide pavement, 6.2 m in", () => {
    // Prusa 02: its kerb moved 0.4 m off with G-1546's carriageway, out of the 6 m the rule looked within.
    const at = kerbSpot(site, bands, { x: 265.6, z: 767.4 });
    expect(at && Math.hypot(at.x - 265.6, at.z - 767.4)).toBeGreaterThan(6);
    expect(at && Math.hypot(at.x - 265.6, at.z - 767.4)).toBeLessThan(SIGN_REACH);
  });

  it("add a sign by the kerb only for a stop with none, at the nearest spot to its post", () => {
    const plan = { items: [{ id: "a", kind: "bus-stop", position: { x: 233.9, z: -164.2 } }] };
    const two = [
      { id: "n1", name: "Plac Wolności 01", at: { x: 233.9, z: -164.2 } },
      { id: "n2", name: "Plac Wolności 02", at: { x: 240.9, z: -180 } },
    ];
    const out = withStopSigns(plan, chunks, two);
    expect(out.added.map((a) => a.stop.id)).toEqual(["n2"]);
    const at = out.added[0]!.at;
    expect([signSpot(site, bands, at), Math.hypot(at.x - 240.9, at.z + 180) < SIGN_REACH]).toEqual([true, true]);
  });
});
