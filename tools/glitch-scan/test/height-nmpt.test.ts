import { describe, expect, it } from "vitest";
import { heightUnderNmpt } from "./height-nmpt";

describe("default-height-under-nmpt (G-1548)", () => {
  // A 20 x 20 m block, its top 15 m (13 m of walls, 2 m of roof); the PUWG frame is the world's here.
  const block = { id: "w1", x: 100, z: 50, outline: [-10, -10, 10, -10, 10, 10, -10, 10], height: 13, roof: 2, source: "default" };
  const same = (p: { x: number; z: number }) => ({ e: p.x, n: p.z });
  const flat = (h: number) => (e: number, n: number) => (Math.abs(e - 100) < 10 && Math.abs(n - 50) < 10 ? h : 0);

  it("finds a block from 200 m² whose surface p90 stands over 6 m above its top, whatever the source of its height", () => {
    expect(heightUnderNmpt([block], same, flat(30))).toEqual([{ at: "100,50", what: "w1 default: top 15.0 m, NMPT p90 30.0 m (400 m²)" }]);
    expect(heightUnderNmpt([{ ...block, source: "levels" }, { ...block, id: "w2", source: "lod1" }], same, flat(30))).toHaveLength(2);
  });

  it("finds none within 6 m, under 200 m², lifted onto another or without the surface", () => {
    expect(heightUnderNmpt([block], same, flat(21))).toEqual([]);
    expect(heightUnderNmpt([{ ...block, outline: [-7, -7, 7, -7, 7, 7, -7, 7] }], same, flat(30))).toEqual([]);
    expect(heightUnderNmpt([{ ...block, soffit: 13 }], same, flat(30))).toEqual([]);
    expect(heightUnderNmpt([block], same, () => Number.NaN)).toEqual([]);
  });

  it("takes the 90th percentile, not the highest cell: a tenth of the outline high is a chimney, three twentieths a tower", () => {
    const strip = (cols: number) => (e: number, n: number) => (e < 90 + cols ? 40 : flat(10)(e, n));
    expect(heightUnderNmpt([block], same, strip(2))).toEqual([]);
    expect(heightUnderNmpt([block], same, strip(3))).toEqual([{ at: "100,50", what: "w1 default: top 15.0 m, NMPT p90 40.0 m (400 m²)" }]);
  });
});
