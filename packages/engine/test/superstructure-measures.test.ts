import { describe, expect, it } from "vitest";
import { superEnvelope } from "../src/renderer/mapcity/superstructure";
import { type SuperType, rgb, superColors } from "../src/renderer/mapcity/superstructure/colors";
import { lamplit } from "../src/renderer/mapcity/superstructure/glow";
import type { SuperFrame } from "../src/renderer/mapcity/superstructure/frame";
import { akwedukt } from "../src/renderer/mapcity/superstructure/types/akwedukt";
import { wodociag } from "../src/renderer/mapcity/superstructure/types/wodociag";
import { EXTREMES, built, extent, extreme, houses } from "./superstructure-kinds";

/**
 * The measures the superstructures of 2077 were designed with (ADR-0143, P3b), read back from what is drawn on their
 * houses: where the pieces that make each type stand, from the front's left end, over the roof and out of the wall's face.
 */

/** Part, its triangles, then from–to across, up and out (m); `from`: its corners over that height alone. */
type Measure = readonly [part: string, triangles: number, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, from?: number];

const MEASURES: Readonly<Record<string, readonly Measure[]>> = {
  "w67499280 nawis": [
    ["footing", 6, 3.92, 15.09, 0, 1, -12.6, -3], ["wall", 48, 0.5, 18.52, 1, 11.6, -12.6, 0.88], ["strut", 32, 0.53, 18.48, -0.11, 9.04, -3.99, 0.91], ["side strut", 48, 0.66, 18.35, -0.06, 8.99, -11.76, -4.44],
    ["stairwell", 6, 12.67, 13.27, 1.5, 8.3, -2.96, -0.37], ["top floor", 16, 0.47, 18.55, 9.41, 11.15, -12, 0.91], ["ad board", 12, 6.71, 12.31, 5.73, 8.63, 0.12, 0.28],
  ],
  "w67499274 golebnik": [["leg", 32, 1.22, 6.04, -0.06, 1.61, -6.31, -1.49], ["deck", 10, 1.26, 6, 1.55, 1.75, -6.27, -1.53], ["wall", 8, 1.88, 5.38, 1.75, 4.2, -5.65, -2.15], ["roof", 8, 1.48, 5.78, 4.2, 4.9, -6.05, -1.75], ["lantern", 12, 3.16, 4.1, 4.98, 5.7, -4.3, -3.43], ["ladder", 28, 0.68, 1.14, 0, 2.65, -4.5, -4.45]],
  "w67499276 warsztat": [["post", 96, 0.55, 7.06, 0, 0.4, -8.32, -1.43], ["wall", 10, 0.55, 7.06, 0.65, 3.3, -8.5, -1.4], ["hall", 6, 0.69, 6.92, 1, 3, -1.36, -1.36], ["saw roof", 18, 0.5, 7.11, 3.3, 5.25, -8.5, -1.15], ["crane", 8, 6.68, 6.92, 2.95, 3.25, -7.5, 0.9]],
  "w67499277 arkada": [
    ["post", 72, 1.43, 7.87, 0, 0.75, -7.52, -1.28], ["deck", 20, 1.2, 8.1, 0.75, 3.91, -7.7, -0.2], ["deck", 20, 1.55, 7.75, 3.71, 3.91, -7.7, -0.5, 1.5], ["wall", 10, 1.55, 7.75, 0.95, 3.75, -7.7, -1.25],
    ["pipes", 44, 6.7, 7.45, 0.05, 1.25, -1.2, -0.75], ["conservatory", 104, 1.62, 7.68, 3.98, 8.75, -6.63, -1.12], ["gable glass", 16, 1.62, 7.68, 4.06, 8.31, -6.22, -1.53], ["shell", 30, 1.65, 7.65, 3.91, 8.73, -6.6, -1.15],
  ],
  "w67499278 jarzmo": [
    ["yoke post", 32, 0.27, 10.45, 0, 17.98, -10.25, -1], ["yoke girder", 40, 0.41, 10.31, 15.56, 17.98, -10.25, 0.93], ["rod", 80, 1.34, 9.38, 3.95, 15.8, -9.32, 0.52], ["wall", 48, 1.57, 9.15, 4.13, 14.85, -9.75, 0.8],
    ["louvres", 30, 1.57, 6.82, 10.1, 11.85, 0.83, 0.85], ["lamp hood", 14, 3.44, 3.94, 3.54, 3.88, -0.75, -0.25], ["lamp", 8, 3.52, 3.86, 3.44, 3.54, -0.67, -0.33],
  ],
  "w66330644 akwedukt": [
    ["pier", 64, 1.72, 19.58, 0, 7.2, -11, -3], ["arch", 144, 2.72, 18.58, 4.42, 7.2, -11, -3], ["council hall", 32, 2.77, 18.53, 0.35, 6.85, -4.56, -4.56], ["wall", 18, 1.72, 19.58, 7.2, 15.75, -11, -3], ["blind arch", 14, 1.69, 19.61, 8.2, 12.9, -8.45, -5.55],
    ["council lantern", 32, 8.1, 13.2, 8.05, 13.15, -3, 0.83], ["saddle", 16, 9.2, 12.1, 7.92, 8.34, -3, 0.68],
  ],
  "w66330638 kapsuly": [
    ["footing", 6, 0.2, 8.55, 0, 0.8, -34, -1.25], ["shelf", 40, 0.15, 8.6, 0.64, 8.8, -34, -0.83], ["shelf", 40, 2.98, 8.6, 8.64, 8.8, -3.1, -0.83, 8.5], ["frame", 16, 0.15, 2.98, 8.64, 8.8, -3.08, -0.83],
    ["girder", 16, 0.66, 2.53, 3.11, 3.33, -1.85, 0.3], ["capsule", 374, 0.34, 8.41, 0.85, 8.51, -16.43, 0.42], ["capsules", 32, 0.48, 8.27, 1.09, 8.27, -0.9, 0.45],
  ],
  "w67498760 wodociag": [["post", 96, 1.38, 16.47, 0, 2.7, -4.85, -1.13], ["deck", 12, 0.45, 17.4, 2.92, 3.1, -5.73, 0.93], ["great tank", 156, 0.7, 11.46, 3.1, 11.98, -5.47, -0.52]],
  "r1156579 arkada": [["post", 96, 1.42, 10.9, 0, 0.75, -8.82, -1.28], ["deck", 10, 1.19, 11.13, 0.75, 0.95, -9, -0.6], ["wall", 10, 1.54, 10.78, 0.95, 3.95, -9, -1.25], ["gallery", 10, 1.68, 9.1, 1.07, 3.59, -1.22, -1.22]],
};

describe("the measures of the superstructures of 2077 (ADR-0143, P3b)", () => {
  it("are the design's, to five centimetres", () => {
    expect(houses().map(({ d }) => `${d.id} ${d.type}`).sort()).toEqual(Object.keys(MEASURES).sort());
    for (const h of houses()) {
      const drawn = built(h, "full");
      for (const [part, triangles, ...at] of MEASURES[`${h.d.id} ${h.d.type}`]!) {
        const name = `${h.d.id} ${part}`;
        expect(drawn.ledger.count.get(part), name).toBe(triangles);
        extent(drawn, part, at[6]).forEach((x, i) => expect(Math.abs(x - at[i]!), `${name} ${i}: ${x.toFixed(2)}`).toBeLessThan(0.05));
      }
    }
  });

  /** A part's corners below a height. */
  const cornersOf = (h: ReturnType<typeof built>, part: string, under: number) => h.ledger.corners.filter((c) => c.part === part && c.p[1] < under).map((c) => c.p);

  it("stand four struts under the overhang, the inner two 0.42 of the outer ones' way from its middle", () => {
    const us = cornersOf(built(houses().find(({ d }) => d.type === "nawis")!, "full"), "strut", 0.5).map((p) => p[0]).sort((a, b) => a - b);
    const groups = us.reduce<number[][]>((all, u) => (all.length && u - all.at(-1)!.at(-1)! < 0.5 ? all.at(-1)!.push(u) : all.push([u]), all), []);
    const at = groups.map((g) => (g[0]! + g.at(-1)!) / 2);
    expect(at).toHaveLength(4);
    expect((at[2]! - at[1]!) / (at[3]! - at[0]!)).toBeCloseTo(0.42, 2);
  });

  it("let a tank grow no higher than 7.4 m, on legs as high as it takes, and no wider than 4.9", () => {
    const wide = (front: number): number => {
      const draw = (fr: SuperFrame): void => wodociag.draw(fr, superColors("wodociag", "#d7b289", "#ff7a2f", "#ffbe6a"), { rise: 9, bay: 2.9, depth: 8 });
      const us = cornersOf(extreme({ name: "tank", rise: 9, front, deep: 8, draw }, "full"), "great tank", 2.75).map((p) => p[0]);
      return Math.max(...us) - Math.min(...us);
    };
    expect(wide(6)).toBeCloseTo(4.4, 2);
    expect(wide(7)).toBeCloseTo(4.9, 2);
    const tank = (front: number, storeys: number) => extent(extreme(EXTREMES.find((e) => e.name.startsWith("wodociag") && e.front === front && e.rise === storeys * 3)!, "full"), "great tank");
    const [, , foot] = tank(5.6, 8);
    expect(24 - 1.5 - foot!).toBeCloseTo(7.4, 2);
    const [, , low] = tank(4.8, 3);
    expect(low).toBeCloseTo(2.7, 2);
  });

  it("draw the sky's line seven centimetres wide on an edge and five off a tank, and an ad eight off its board", () => {
    const of = (type: SuperType) => houses().find(({ d }) => d.type === type)!;
    // The line up the overhang's left edge stands on its own over the struts' feet.
    const edge = built(of("nawis"), "full").ledger.lit.filter((f) => f.part === "rim" && f.tri.every((p) => p[1] > 8.9) && Math.max(...f.tri.map((p) => p[0])) < 1);
    const us = edge.flatMap((f) => f.tri.map((p) => p[0]));
    expect(Math.max(...us) - Math.min(...us)).toBeCloseTo(0.07, 3);
    const water = built(of("wodociag"), "full");
    // The shell round a tank's body: 9 cm off it for its hoops, and the line past them.
    const [body, shell] = [Math.min(...cornersOf(water, "great tank", 3.11).map((p) => p[0])), Math.min(...water.ledger.corners.filter((c) => c.part === "rim" && c.p[1] > 3.12 && c.p[1] < 3.2).map((c) => c.p[0]))];
    expect(body - shell).toBeCloseTo(0.09 + 0.05, 3);
    const boards: Partial<Record<SuperType, number>> = {};
    for (const type of ["nawis", "jarzmo", "arkada"] as const) {
      const h = houses().find(({ d, f }) => d.type === type && superEnvelope(f)?.adWall)!;
      const { corners } = superEnvelope(h.f)!.adWall!;
      const board = extent(built(h, "full"), "ad board");
      boards[type] = type === "jarzmo" ? Math.abs(corners[0]![0] - board[0]!) : corners[0]![2] - board[5]!;
    }
    for (const [type, off] of Object.entries(boards)) expect(off, type).toBeCloseTo(0.08, 3);
  });

  it("close the conservatory's two gables with glass turned out to the roofs next door", () => {
    const { faces } = built(houses().find(({ d }) => d.id === "w67499277")!, "full").ledger;
    /** The area of a part's faces in an upright plane across the house, turned right (+) or left. */
    const turned = (part: string, s: number): number => faces.filter((f) => f.part === part && Math.max(...f.tri.map((p) => p[0])) - Math.min(...f.tri.map((p) => p[0])) < 1e-6).reduce((sum, { tri: [a, b, c] }) => {
      const area = ((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])) / 2;
      // On the right end what faces right, on the left end what faces left.
      return (a[0] > 4.65 ? s > 0 && area > 0 : s < 0 && area < 0) ? sum + Math.abs(area) : sum;
    }, 0);
    for (const s of [-1, 1]) {
      // A front of 5.45 m, upright panes of 2.1 and a vault over them; its own ridge box adds nothing.
      expect(turned("shell", s)).toBeGreaterThan(5.45 * 2.1 + 6);
      expect(turned("gable glass", s)).toBeGreaterThan(7);
      expect(turned("conservatory", s)).toBeGreaterThan(4);
    }
  });

  it("spring an aqueduct's arches as low as their half width, on a wider front no lower than 2.95 m under their crown", () => {
    const foot = (front: number): number => {
      const draw = (fr: SuperFrame): void => akwedukt.draw(fr, superColors("akwedukt", "#d7b289", "#ff7a2f", "#ffbe6a"), { rise: 18, bay: 2.9, depth: 8, span: [0.6, front - 0.6] });
      return extent(extreme({ name: "aqueduct", rise: 18, front, deep: 12, draw }, "full"), "arch")[2]!;
    };
    const crown = 18 * 0.4 - 0.3;
    // Three bays between piers a metre wide: a middle arch of 5.8 m, then one of 7.1.
    expect(crown - foot(21.6)).toBeCloseTo(2.9, 1);
    expect(crown - foot(21.6)).toBeLessThan(2.95);
    expect(crown - foot(25.6)).toBeCloseTo(2.95, 2);
  });

  it("shade a heart's pane down to its floor, never past 0.35 of the way back up to its lamp", () => {
    const pane = lamplit([1, 1, 1], 0, 2, 0.4);
    expect(pane([0, 2, 0])).toEqual([1, 1, 1]);
    // A white lamp by the floor: 0.4 + 0.35 of the 0.6 it lacks, less the red of the floor.
    expect(pane([0, 0, 0])[0]).toBeCloseTo(0.61 * (0.7 + 0.3 * rgb("#a8401c")[0]), 3);
    expect(pane([0, 1, 0])[0]).toBeCloseTo((1 + pane([0, 0, 0])[0]) / 2, 3);
  });

  it("keep half of their plaster's light in the walls", () => {
    // A white plaster under the type's tone, whose weight is in the sketch's table.
    const [r] = superColors("akwedukt", "#ffffff", "#ff3d8b", "#ffcf90").skin;
    expect(r).toBeCloseTo(0.5 * 0.75 + rgb("#7a5a34")[0] * 0.25, 3);
  });
});
