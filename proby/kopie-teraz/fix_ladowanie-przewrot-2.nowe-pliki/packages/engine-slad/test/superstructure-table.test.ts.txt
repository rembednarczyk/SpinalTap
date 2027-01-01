import { describe, expect, it } from "vitest";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import { designOf, isFront, lookOfId } from "../src/renderer/mapcity/facade2077/assigned";
import { isLandmarkFrame } from "../src/renderer/mapcity/landmarks";
import { RANGE, fits, superColorsOf, superDesignOf, superDesigns } from "../src/renderer/mapcity/superstructure/assigned";
import { type SuperType, rgb } from "../src/renderer/mapcity/superstructure/colors";
import { superFront, superSite } from "../src/renderer/mapcity/superstructure/frame";
import { buildingsOfCity, clinicCell } from "./facade2077-fixture";
import { houses } from "./superstructure-kinds";

/** The table of the superstructures of 2077 (ADR-0143, P3b): the nine tenements round the clinic, a type each. */

interface P {
  readonly x: number;
  readonly z: number;
}
const toEdge = (p: P, a: P, b: P): number => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
};
const apart = (a: readonly P[], b: readonly P[]): number => Math.min(...[[a, b], [b, a]].flatMap(([p, q]) => p!.flatMap((x) => q!.map((e, i) => toEdge(x, e, q![(i + 1) % q!.length]!)))));

describe("the table of the superstructures of 2077 (ADR-0143, P3b)", () => {
  it("finds its nine houses in the city, each with a front of 2077, a rise its type is made for and a reason", () => {
    expect(superDesigns()).toHaveLength(9);
    const looks = buildingsOfCity().map((b) => b.look);
    for (const { d, f } of houses()) {
      expect(looks.filter((l) => l === lookOfId(d.id)), d.id).toHaveLength(1);
      expect(superDesignOf(f), d.id).toBe(d);
      expect(designOf(f), d.id).not.toBeNull();
      expect(d.why.length, d.id).toBeGreaterThan(20);
      const n = f.b.rise! / 3;
      expect(Math.abs(n - Math.round(n)), d.id).toBeLessThan(1e-9);
      expect(fits(d.type, n, superFront(f)!.length, d.depth), d.id).toBe(true);
    }
    expect(new Set(houses().map(({ d }) => d.type)).size).toBe(8);
    expect(clinicCell().frames.filter((f) => superDesignOf(f))).toHaveLength(9);
  });

  it("puts no type and no accent next to itself", () => {
    const all = houses();
    let touching = 0;
    for (const a of all) for (const b of all) {
      if (a === b || apart(a.f.b.ring, b.f.b.ring) > 0.6) continue;
      touching++;
      expect(a.d.type, `${a.d.id} ${b.d.id}`).not.toBe(b.d.type);
      expect(superColorsOf(a.f, a.d).accent, `${a.d.id} ${b.d.id}`).not.toEqual(superColorsOf(b.f, b.d).accent);
    }
    // The north side's five in a row, each pair both ways.
    expect(touching).toBe(8);
  });

  it("stands five metres and more from any landmark", () => {
    const old = clinicCell().frames.filter(isLandmarkFrame);
    for (const { d, f } of houses()) for (const l of old) expect(apart(f.b.ring, l.b.ring), d.id).toBeGreaterThan(5);
  });

  it("gives a heart to seven houses and leaves two quiet", () => {
    const hearts = houses().map(({ d, f }) => d.heart(f.b.rise!));
    expect(hearts.filter((h) => h !== null).length).toBeGreaterThanOrEqual(5);
    expect(hearts.filter((h) => h === null).length).toBeGreaterThanOrEqual(2);
    expect(Object.fromEntries(houses().map(({ d, f }, i) => [`${d.id} ${f.b.rise}`, hearts[i]]))).toEqual({
      "w67499280 12": "top floor", "w67499274 6": "pigeon gallery", "w67499276 6": "hall", "w67499277 9": "conservatory", "w67499278 18": null,
      "w66330644 18": "council hall", "w66330638 9": "capsules", "w67498760 12": null, "r1156579 6": "gallery",
    });
  });

  it("takes a type at the ends of its range and not a step past them", () => {
    const at: Readonly<Record<SuperType, readonly [number, number, number, number]>> = { arkada: [2, 3, 6, 6], golebnik: [2, 3, 5, 5], warsztat: [2, 3, 5, 5], kapsuly: [2, 6, 5, 4], nawis: [4, 6, 11, 8], jarzmo: [4, 8, 8.5, 7], akwedukt: [6, 8, 13, 8], wodociag: [3, 8, 4.6, 4.6] };
    expect(Object.keys(RANGE).sort()).toEqual(Object.keys(at).sort());
    for (const [type, [n0, n1, w, d]] of Object.entries(at) as [SuperType, readonly [number, number, number, number]][]) {
      for (const [n, wide, deep, ok] of [[n0, w, d, true], [n1, w, d, true], [n0 - 1, w, d, false], [n1 + 1, w, d, false], [n0, w - 0.05, d, false], [n0, w, d - 0.05, false]] as const) expect(fits(type, n, wide, deep), `${type} ${n} ${wide} ${deep}`).toBe(ok);
    }
  });

  it("leaves a house alone that is off the table, or has outgrown its type", () => {
    const { d, f } = houses()[0]!;
    const like = (b: Partial<FacadeFrame["b"]>): FacadeFrame => ({ ...f, b: { ...f.b, ...b } });
    expect(superDesignOf(like({}))).toBe(d);
    expect(superDesignOf(like({ look: f.b.look ^ 1 }))).toBeNull();
    expect(superDesignOf(like({ rise: 9 }))).toBeNull();
    expect(superDesignOf(like({ rise: 21 }))).toBeNull();
    expect(superDesignOf(like({ rise: undefined }))).toBeNull();
    expect(superSite({ ...f, walls: [] })).toBeNull();
  });

  it("stands on the longest front, level with the roof, in walls darker than their plaster", () => {
    for (const { d, f } of houses()) {
      const site = superSite(f)!;
      const fronts = f.walls.filter((w) => isFront(f, w));
      expect(site.length, d.id).toBe(Math.max(...fronts.map((w) => w.length)));
      expect(site.roof, d.id).toBe(f.top);
      expect(site.along.x * site.out.x + site.along.z * site.out.z, d.id).toBeCloseTo(0, 6);
      const m = superColorsOf(f, d);
      expect(Math.max(...m.skin), d.id).toBeLessThan(0.62);
      expect(m.accent, d.id).toEqual(rgb(designOf(f)!.accent));
    }
  });
});
