import { describe, expect, it } from "vitest";
import { heightUnderNmpt, siteUnderNmpt } from "./height-nmpt";

describe("height-under-nmpt (G-1548)", () => {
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

describe("site-under-nmpt (G-1587)", () => {
  // A building site of 20 x 20 m at LoD1's 7 m on its foot at y -19; the PUWG frame is the world's here.
  const site = { id: "w1", x: 100, z: 50, y: -19, outline: [-10, -10, 10, -10, 10, 10, -10, 10], height: 7, source: "lod1" };
  const same = (p: { x: number; z: number }) => ({ e: p.x, n: p.z });
  const isSite = (id: string) => id === "w1";
  // The finished block's roof at y `roof` over three fifths of the outline, the ground at y -19 north of it.
  const block = (roof: number) => (_e: number, n: number) => (n < 52 ? roof : -19);
  const flat = (y: number) => () => y;

  it("finds a site at its LoD1 height whose surface median stands over 6 m above its top", () => {
    expect(siteUnderNmpt([site], isSite, same, flat(-1))).toEqual([{ at: "100,50", what: "w1: top y -12.0, NMPT median y -1.0" }]);
    expect(siteUnderNmpt([site], isSite, same, block(-1))).toEqual([{ at: "100,50", what: "w1: top y -12.0, NMPT median y -1.0" }]);
  });

  it("finds none within 6 m, at the median not the highest cells, off LoD1, not a site or without the surface", () => {
    expect(siteUnderNmpt([site], isSite, same, flat(-6))).toEqual([]);
    // A crane over a fifth of the outline: the median stays on the walls.
    expect(siteUnderNmpt([site], isSite, same, (e, n) => (e >= 106 ? 40 : -12))).toEqual([]);
    expect(siteUnderNmpt([{ ...site, source: "levels" }], isSite, same, flat(-1))).toEqual([]);
    expect(siteUnderNmpt([{ ...site, id: "w2" }], isSite, same, flat(-1))).toEqual([]);
    expect(siteUnderNmpt([site], isSite, same, () => Number.NaN)).toEqual([]);
  });
});
