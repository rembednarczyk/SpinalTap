import { describe, expect, it } from "vitest";
import { FACE, LIFT, RIM_LIGHT, washed } from "../src/renderer/mapcity/facade2077/crown-parts";
import { STONE, frontColors } from "../src/renderer/mapcity/facade2077/family";
import { type Block, shaded } from "../src/renderer/mapcity/facade2077/front";
import { hexColor } from "../src/renderer/mesh-sink";
import { type FrontCase, clinicCell } from "./facade2077-fixture";
import { faces, find, front, luma, near } from "./facade2077-mesh";

/** The colours of the crowns of the fronts of 2077 (ADR-0143, P3a-2): what tells a piece apart from the night sky and from the white of the day. */

type Face = ReturnType<typeof faces>[number];
const lit = (f: Face): boolean => f.color[3] === 0;
/** The eave over the ground floor, which the blocks are measured from. */
const eaveOf = (c: FrontCase): number => c.f.eave - c.f.b.base;
/** The faces of `list` within a block, a centimetre round it. */
const within = (c: FrontCase, list: readonly Face[], b: Pick<Block, "u0" | "u1" | "y0" | "y1">): Face[] => {
  const eave = eaveOf(c);
  return list.filter((f) => f.corners.every((p) => p.u > b.u0 - 0.01 && p.u < b.u1 + 0.01 && p.y > b.y0 - eave - 0.01 && p.y < b.y1 - eave + 0.01));
};
const areaOf = (list: readonly Face[]): number =>
  list.reduce((sum, { corners: [p, q, r] }) => {
    const [a, b] = [[q!.u - p!.u, q!.y - p!.y, q!.out - p!.out], [r!.u - p!.u, r!.y - p!.y, r!.out - p!.out]] as const;
    return sum + Math.hypot(a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!) / 2;
  }, 0);
const same = (a: readonly number[], b: readonly number[]): boolean => a.every((x, i) => Math.abs(x - b[i]!) < 1e-6);

/** The length of an edge of a face where it is no diagonal shared with the pair's other triangle. */
const edge = (f: Face, p: number, q: number, pair: readonly Face[]): number => {
  const key = (a: { readonly u: number; readonly y: number }) => `${a.u.toFixed(4)},${a.y.toFixed(4)}`;
  const [a, b] = [f.corners[p]!, f.corners[q]!];
  const other = pair.find((x) => x !== f)!.corners.map(key);
  return other.includes(key(a)) && other.includes(key(b)) ? 0 : Math.hypot(a.u - b.u, a.y - b.y);
};

describe("the colours of the crowns of 2077 (ADR-0143, P3a-2)", () => {
  it("draw Neon Koi's gables on the phone with a line a hand wide: under 8 cm it is lost from fifty metres, over 18 it is a sign", () => {
    const c = find("w66330644");
    const line = faces(c, near(c, true).sink).filter((f) => lit(f) && f.toward > 0.9 && f.corners.every((p) => Math.abs(p.out - FACE - LIFT) < 0.003));
    // Nine stretches to a gable, two triangles to each, one after the other.
    expect(line).toHaveLength(2 * 9 * 2);
    for (let i = 0; i < line.length; i += 2) {
      const pair = line.slice(i, i + 2);
      const long = Math.max(...pair.flatMap((f) => [[0, 1], [1, 2], [2, 0]].map(([p, q]) => edge(f, p!, q!, pair))));
      expect(areaOf(pair) / long, `stretch ${i / 2}`).toBeGreaterThanOrEqual(0.08);
      expect(areaOf(pair) / long, `stretch ${i / 2}`).toBeLessThanOrEqual(0.18);
    }
  });

  it("keep the sides of Neon Koi's gables in the pink of their faces, in its shade, and leave the wave's own in stucco", () => {
    for (const [id, bold] of [["w66330644", true], ["w67499278", false]] as const) {
      const c = find(id);
      const { stucco, glow } = frontColors(c.f, c.d);
      // From the roof's edge to the gable's face, turned along the wall or up: the shoulders' spikes stand farther back.
      const sides = faces(c, near(c).sink).filter((f) => Math.abs(f.toward) < 0.01 && Math.max(...f.corners.map((p) => p.y)) > 1.2 && Math.max(...f.corners.map((p) => p.out)) > FACE - 0.005 && Math.min(...f.corners.map((p) => p.out)) < -0.29);
      expect(sides.length, id).toBeGreaterThan(20);
      for (const f of sides) expect(same(f.color, bold ? shaded(washed(hexColor(c.f.style.plaster), glow)) : stucco), id).toBe(true);
    }
  });

  it("keep the hotel's vases light on the night sky: ivory over, warm under a band of light, and a cold rim on the balustrade", () => {
    const c = find("w66330638");
    const { blocks, sink } = near(c);
    const all = faces(c, sink);
    const { glow } = frontColors(c.f, c.d);
    const parts = blocks.filter((b) => b.part === "vase");
    const middle = front(c.f).length / 2;
    for (const own of [parts.filter((b) => b.u1 < middle), parts.filter((b) => b.u0 > middle)]) {
      const vase = within(c, all, { u0: Math.min(...own.map((b) => b.u0)), u1: Math.max(...own.map((b) => b.u1)), y0: Math.min(...own.map((b) => b.y0)), y1: Math.max(...own.map((b) => b.y1)) });
      const belly = own.reduce((a, b) => (b.y1 - b.y0 > a.y1 - a.y0 ? b : a));
      const under = within(c, vase, belly).filter((f) => !lit(f));
      const over = vase.filter((f) => !lit(f) && f.up > 0.2);
      expect(under).toHaveLength(12);
      expect(over.length).toBeGreaterThan(5);
      for (const f of over) expect(luma(f.color)).toBeGreaterThan(0.8);
      // Warmer than the ivory over it, and about as light.
      for (const f of under) {
        expect(f.color[0]! / f.color[2]!).toBeGreaterThan(1.3 * (over[0]!.color[0]! / over[0]!.color[2]!));
        expect(luma(f.color) / luma(over[0]!.color)).toBeGreaterThan(0.85);
      }
      const band = vase.filter((f) => lit(f) && same(f.color, glow));
      expect(areaOf(band)).toBeGreaterThan(0.1);
      expect(areaOf(band)).toBeLessThan(0.3);
    }
    const rails = blocks.filter((b) => b.part === "crown-rail");
    const rail = rails.reduce((a, b) => (b.y1 > a.y1 ? b : a));
    const rim = within(c, all, rail).filter((f) => same(f.color, RIM_LIGHT));
    expect(areaOf(rim) / (rail.u1 - rail.u0)).toBeGreaterThan(0.03);
    expect(areaOf(rim) / (rail.u1 - rail.u0)).toBeLessThan(0.07);
  });

  it("frame the clinic's cross in a thread of its light, and hang its net on a dark plate", () => {
    const c = find("w67499277");
    const { blocks, sink } = near(c);
    const all = faces(c, sink);
    const { glow } = frontColors(c.f, c.d);
    const board = blocks.filter((b) => b.part === "cross" && !b.lit).reduce((a, b) => ((b.u1 - b.u0) * (b.y1 - b.y0) > (a.u1 - a.u0) * (a.y1 - a.y0) ? b : a));
    const sides = blocks.filter((b) => b.part === "rim" && b.u0 > board.u0 - 0.01 && b.u1 < board.u1 + 0.01 && b.y0 > board.y0 - 0.01 && b.y1 < board.y1 + 0.01 && b.from > board.from);
    expect(sides).toHaveLength(4);
    for (const b of sides) {
      expect(Math.min(b.u1 - b.u0, b.y1 - b.y0)).toBeGreaterThan(0.02);
      expect(Math.min(b.u1 - b.u0, b.y1 - b.y0)).toBeLessThan(0.05);
      expect(Math.max(b.u1 - b.u0, b.y1 - b.y0)).toBeGreaterThan(0.9 * (board.u1 - board.u0));
      expect(within(c, all, b).some((f) => same(f.color, glow))).toBe(true);
    }
    const net = blocks.find((b) => b.part === "crown-net")!;
    const plate = within(c, all, net).filter((f) => !lit(f) && f.toward > 0.9 && f.corners.every((p) => Math.abs(p.out - net.from) < 0.002));
    expect(areaOf(plate)).toBeCloseTo((net.u1 - net.u0) * (net.y1 - net.y0), 2);
    for (const f of plate) expect(luma(f.color)).toBeLessThan(0.15 * luma(glow));
  });

  it("press the ribs of the ramen's sheets darker than the sheet, and light its turbines from under", () => {
    const c = find("w67499276");
    const { blocks, sink } = near(c);
    const all = faces(c, sink);
    const ribs = blocks.filter((b) => b.part === "roof-sheet" && Math.abs(b.u1 - b.u0 - 0.1) < 1e-6 && b.to - b.from < 0.02);
    expect(ribs.length).toBeGreaterThanOrEqual(4);
    for (const rib of ribs) {
      const sheet = blocks.find((b) => b.part === "roof-sheet" && b.from < 0.03 && b.u0 < rib.u0 && b.u1 > rib.u1)!;
      const tone = (b: Block): number => luma(within(c, all, b).find((f) => f.toward > 0.9 && f.corners.every((p) => Math.abs(p.out - b.to) < 0.002))!.color);
      expect(tone(rib) / tone(sheet)).toBeGreaterThan(0.4);
      expect(tone(rib) / tone(sheet)).toBeLessThan(0.75);
    }
    // The flare over each neck: two of its vanes, towards the street; a dim light and no lamp.
    const flares = blocks.filter((b) => b.part === "turbine" && Math.abs(b.y1 - b.y0 - 0.24) < 1e-6);
    expect(flares).toHaveLength(3);
    for (const b of flares) {
      const own = within(c, all, b).filter((f) => lit(f) && f.up < -0.1);
      expect(own).toHaveLength(4);
      for (const f of own) {
        expect(f.toward).toBeGreaterThan(0.2);
        expect(luma(f.color)).toBeGreaterThan(0.4);
        expect(luma(f.color)).toBeLessThan(0.55);
      }
    }
  });

  it("light the pharmacy's dried flowers, and the string round each bundle lighter than they are", () => {
    const c = find("w66330642");
    const { blocks, sink } = near(c);
    const all = faces(c, sink);
    const herbs = blocks.filter((b) => b.part === "herbs");
    const ties = herbs.filter((b) => b.lit);
    const bundles = herbs.filter((b) => !b.lit);
    expect(bundles.length).toBeGreaterThanOrEqual(6);
    expect(ties).toHaveLength(bundles.length);
    for (const b of bundles) {
      const inside = within(c, all, b).filter((f) => lit(f) && f.toward > 0.9);
      const tie = ties.find((t) => t.u0 > b.u0 && t.u1 < b.u1 && t.y0 > b.y0 && t.y1 < b.y1)!;
      const string = within(c, inside, tie);
      const heads = inside.filter((f) => !string.includes(f));
      // Four heads of two triangles.
      expect(heads.length).toBeGreaterThanOrEqual(8);
      expect(string).toHaveLength(2);
      expect(luma(string[0]!.color)).toBeGreaterThan(1.2 * Math.max(...heads.map((f) => luma(f.color))));
      expect(tie.y1 - tie.y0).toBeGreaterThanOrEqual(0.05);
      expect(tie.y1 - tie.y0).toBeLessThanOrEqual(0.12);
    }
  });

  it("have the shop windows' frames and the slab over the ground floor in the tone of stone, for the day burns stucco white", () => {
    for (const c of clinicCell().fronts.filter((x) => x.d.family !== "capsule")) {
      const { blocks, sink } = near(c);
      const all = faces(c, sink);
      const { stucco } = frontColors(c.f, c.d);
      const slab = blocks.filter((b) => b.part === "ledge").reduce((a, b) => (b.to > a.to ? b : a));
      const frames = blocks.filter((x) => x.part === "shop-frame");
      expect(frames.length, c.d.id).toBeGreaterThan(0);
      for (const b of [...frames, slab]) {
        // Its own face, over the ledge's end where the slab goes round a corner.
        const [own] = all.filter((f) => f.toward > 0.9 && f.corners.every((p) => Math.abs(p.out - b.to) < 0.002 && p.u > b.u0 - 0.4 && p.u < b.u1 + 0.4 && p.y > b.y0 - eaveOf(c) - 0.01 && p.y < b.y1 - eaveOf(c) + 0.01));
        expect(luma(own!.color) / luma(stucco), `${c.d.id} ${b.part}`).toBeCloseTo(STONE, 2);
      }
    }
  });
});
