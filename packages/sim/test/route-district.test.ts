import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { Pt } from "../src/content/lublin/road-chains";
import { pointAt } from "../src/content/traffic-lane";
import { keptDistrict } from "../src/content/traffic-rows";
import { patrolBeats } from "../src/world/police-patrol";

/** The district of the first chunk of the map holding (x, z). */
const districtOn = (x: number, z: number): string | null =>
  MAP_CHUNKS.find((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ)?.district ?? null;

const lane = (points: Pt[]) => ({ points, length: points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0) });

describe("a lane's district for the patrols' beats (G-1428)", () => {
  // Two districts split at z = 0: "a" south of it, "b" north.
  const at = (_x: number, z: number) => (z <= 0 ? "a" : "b");

  it("keeps its first street's district when it turns round in it, none when it turns round in the next one", () => {
    // Cicha after Niecała: 80 m along the edge in "a", 70 m north into "b" to its dead end, and back the same way.
    const out: Pt[] = [[0, -10], [-80, -10], [-80, 60]];
    expect(keptDistrict("a", lane([...out, ...out.slice(0, -1).reverse()]), at)).toBeNull();
    // Kapucyńska: out and back within "a".
    const own: Pt[] = [[0, -10], [0, -100]];
    expect(keptDistrict("a", lane([...own, [0, -10]]), at)).toBe("a");
  });

  it("keeps none for a lane that runs on mostly into the next district, and none with none", () => {
    expect(keptDistrict("a", lane([[0, -50], [0, 200]]), at)).toBeNull();
    expect(keptDistrict("a", lane([[0, -200], [0, 50]]), at)).toBe("a");
    expect(keptDistrict(null, lane([[0, -200], [0, -50]]), at)).toBeNull();
  });

  it("puts every beat on the map halfway along its lane in its district; Krakowskie's stay as before Niecała", () => {
    for (const b of patrolBeats()) {
      const r = TRAFFIC_ROUTES[b.route]!;
      const half = pointAt(r.points, r.length / 2);
      expect([r.id, districtOn(half.x, half.z)]).toEqual([r.id, b.district]);
    }
    // The map of 17.12: Niecała's import ran Cicha and Niecała on into it as dead ends' loops of 314 and 568 m, longer
    // than Krakowskie's own beats; they turn round in Niecała, so the beats stay the ring of Bajkowskiego and Kapucyńska.
    const krakowskie = patrolBeats().filter((b) => b.district === "shinsekai-7");
    expect(krakowskie.map((b) => TRAFFIC_ROUTES[b.route]!.street)).toEqual(["Wacława Bajkowskiego", "Kapucyńska"]);
  });
});
