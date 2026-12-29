import { describe, expect, it } from "vitest";
import { TRACKS } from "../src/renderer/mapcity/facade2077/inserts";
import { planFarSolids } from "../src/renderer/mapcity/cell-plan";
import { type FacadeFrame, frameWallMeta } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { hashes } from "../src/renderer/mapcity/facade2077/capsule";
import { crownOf } from "../src/renderer/mapcity/facade2077/crown";
import { ARCH, patina } from "../src/renderer/mapcity/facade2077/crown-iron";
import { RIM, RIM_LIGHT, washed } from "../src/renderer/mapcity/facade2077/crown-parts";
import { STONE, frontColors } from "../src/renderer/mapcity/facade2077/family";
import type { Block } from "../src/renderer/mapcity/facade2077/front";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { ARCH_SHARE } from "../src/renderer/mapcity/facade2077/openings";
import { planFarFacade2077 } from "../src/renderer/mapcity/facade2077/plan-far";
import { FLUE_TOP, STORY } from "../src/renderer/mapcity/facade2077/story";
import { openBay } from "../src/renderer/mapcity/facade2077/story-parts";
import { streetVents } from "../src/renderer/steam-vents";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { shaderGlass } from "./facade-glass-mask";
import { type FrontCase, clinicCell } from "./facade2077-fixture";
import { faces, find, front, luma, near } from "./facade2077-mesh";
import { swapped } from "./superstructure-kinds";

/**
 * The crowns of the fronts of 2077 (ADR-0143, P3a-2): the outline that tells the families apart from fifty metres, the
 * room they leave to what comes over the roofs next, and the same outline on the phone and from afar.
 */

const far = (f: FacadeFrame): { readonly blocks: readonly Block[]; readonly sink: MeshSink } => {
  const sink = new MeshSink();
  return { blocks: planFarFacade2077(sink, f), sink };
};
/** What stands over the eave, and its heights over the ground floor. */
const over = (c: FrontCase, blocks: readonly Block[]): Block[] => blocks.filter((b) => b.y0 >= c.f.eave - c.f.b.base - 0.35 && !["cornice", "flue", "bracket", "fin", "glow", "line"].includes(b.part));
const topOf = (c: FrontCase): number => c.f.top - c.f.b.base;
const highest = (blocks: readonly Block[]): number => Math.max(...blocks.map((b) => b.y1));

/** The outline of a mesh against the sky: the highest it stands over the eave at each decimetre along the wall, from its triangles. */
const outline = (c: FrontCase, sink: MeshSink): number[] => {
  const { a, b, length } = front(c.f);
  const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
  const line = new Array<number>(Math.floor(length * 10)).fill(0);
  const at = (i: number) => ({ u: (sink.positions[i * 3]! - a.x) * dx + (sink.positions[i * 3 + 2]! - a.z) * dz, y: sink.positions[i * 3 + 1]! - c.f.eave });
  const off = (i: number) => (sink.positions[i * 3]! - a.x) * -dz + (sink.positions[i * 3 + 2]! - a.z) * dx;
  for (let t = 0; t < sink.indices.length; t += 3) {
    const p = [0, 1, 2].map((k) => sink.indices[t + k]!);
    // Of this front alone, not of a corner house's other one.
    if (p.some((i) => Math.abs(off(i)) > 1.8)) continue;
    const q = p.map(at);
    for (const [m, n] of [[0, 1], [1, 2], [2, 0]] as const) {
      const [s, e] = q[m]!.u < q[n]!.u ? [q[m]!, q[n]!] : [q[n]!, q[m]!];
      for (let k = Math.max(0, Math.ceil(s.u * 10)); k <= e.u * 10 && k < line.length; k++) line[k] = Math.max(line[k]!, e.u - s.u < 1e-9 ? e.y : s.y + ((e.y - s.y) * (k / 10 - s.u)) / (e.u - s.u));
    }
  }
  return line;
};
/** How high each crown stands over its roof (m): in numbers of its own, for the design's are what it checks. */
const HIGH: Readonly<Record<string, readonly [number, number]>> = {
  w67499295: [3.4, 4], w67499280: [1.9, 2.4], w67499283: [1.5, 1.9], w67499274: [1.3, 1.8], w67499276: [1.2, 1.5], w67499277: [0.8, 0.95], w67499278: [2, 2.6],
  w67498732: [1.9, 2.4], w67504364: [1.1, 1.5], w66330642: [2.1, 2.6], w66330644: [3.1, 3.7], w66330638: [2.8, 3.3], w67498760: [2.3, 2.8], r1156579: [0.8, 0.95],
};
/** Whose light is wider than the others': not the clinic's, whose wall has the light of its patron saint (P4). */
const BOLD: ReadonlySet<string> = new Set(["w66330644"]);
const apart = (a: readonly number[], b: readonly number[]): number => a.reduce((s, y, i) => s + Math.abs(y - (b[i] ?? 0)), 0) / a.length;

describe("the crowns of the fronts of 2077 (ADR-0143, P3a-2)", () => {
  it("stand on the roof's edge of every front, a metre over the eave at least and as high as the family asks", () => {
    for (const c of clinicCell().fronts) {
      const own = over(c, near(c).blocks);
      expect(own.length, c.d.id).toBeGreaterThan(3);
      expect(highest(own) - (c.f.eave - c.f.b.base), c.d.id).toBeGreaterThan(0.85);
      const [least, most] = HIGH[c.d.id]!;
      expect(highest(own) - topOf(c), c.d.id).toBeGreaterThanOrEqual(least);
      expect(highest(own) - topOf(c), c.d.id).toBeLessThanOrEqual(most);
      for (const b of own) {
        // On its own wall's edge: before what stands on the roof (P3b's towers), and no balcony of its own.
        if (!["tank", "turbine", "vase"].includes(b.part)) expect(b.from, `${c.d.id} ${b.part}`).toBeGreaterThanOrEqual(-0.45);
        expect(b.to, `${c.d.id} ${b.part}`).toBeLessThanOrEqual(0.5);
        expect(b.u0, `${c.d.id} ${b.part}`).toBeGreaterThan(-0.2);
        expect(b.u1, `${c.d.id} ${b.part}`).toBeLessThan(front(c.f).length + 0.2);
      }
    }
  });

  it("leave the towers over them their room: the decks of the clinic's and r1156579's, the carp of Neon Koi", () => {
    // An arcade's deck comes out over the wall 95 cm over the roof, a water-works' at 2.9 m.
    for (const [id, room] of [["w67499277", 0.95], ["r1156579", 0.95], ["w67498760", 2.9]] as const) {
      const c = find(id);
      const high = highest(over(c, near(c).blocks)) - topOf(c);
      expect(high, id).toBeLessThanOrEqual(room);
      expect(high, id).toBeGreaterThan(room - 0.5);
    }
    // The turbines are a man's half height still: over the sheets round them.
    const plant = find("r1156579");
    const turbines = near(plant).blocks.filter((b) => b.part === "turbine");
    expect(new Set(turbines.map((b) => ((b.u0 + b.u1) / 2).toFixed(2))).size).toBe(3);
    expect(highest(turbines) - topOf(plant)).toBeGreaterThan(0.75);
    const koi = find("w66330644");
    const long = front(koi.f).length;
    const tall = over(koi, near(koi).blocks).filter((b) => b.y1 > topOf(koi) + 0.7);
    const [west, east] = [Math.max(...tall.filter((b) => b.u1 < long / 2).map((b) => b.u1)), Math.min(...tall.filter((b) => b.u0 > long / 2).map((b) => b.u0))];
    // Its body is 6.4 m long and hangs 0.9 m off the middle.
    expect(west).toBeLessThan(long / 2 - 0.9 - 3.2 - 0.5);
    expect(east).toBeGreaterThan(long / 2 - 0.9 + 3.2 + 0.5);
    expect(east - west).toBeGreaterThan(10);
  });

  it("are of a size that reads from the street: before the roof, over the cornice, a gable with its fan, an attic with its ramps", () => {
    const of = (id: string, part: string) => near(find(id)).blocks.filter((b) => b.part === part);
    // Set back on the wall's edge by a forearm, and out before the wall no farther than the cornice under them.
    for (const [id, part] of [["w67504364", "crown-block"], ["w67499278", "gable"], ["w66330644", "gable"]] as const) {
      const own = of(id, part);
      expect(Math.min(...own.map((b) => b.from)), id).toBeLessThanOrEqual(-0.25);
      expect(Math.min(...own.map((b) => b.from)), id).toBeGreaterThanOrEqual(-0.5);
      expect(Math.max(...own.map((b) => b.to)), id).toBeGreaterThanOrEqual(0.2);
      expect(Math.max(...own.map((b) => b.to)), id).toBeLessThanOrEqual(0.5);
    }
    // The ramps run down from the raised middle as steep as a stair's rail.
    const middle = of("w67504364", "crown-block");
    const slab = middle.reduce((a, b) => (b.u1 - b.u0 > a.u1 - a.u0 ? b : a));
    const ramps = middle.filter((b) => b.u1 <= slab.u0 + 0.2 || b.u0 >= slab.u1 - 0.2);
    expect(ramps).toHaveLength(2);
    for (const r of ramps) {
      expect(r.u1 - r.u0).toBeGreaterThanOrEqual(1);
      expect(r.u1 - r.u0).toBeLessThanOrEqual(2);
    }
    // A fan as wide as a door in each gable, and stucco a hand wide round the gable's plaster.
    for (const id of ["w67499278", "w66330644"]) {
      const fans = of(id, "fan");
      expect(fans.length).toBeGreaterThan(0);
      const wide = Math.max(...fans.map((b) => b.u1 - b.u0));
      expect(wide, id).toBeGreaterThanOrEqual(0.7);
      expect(wide, id).toBeLessThanOrEqual(1.3);
    }
    expect(ARCH.light).toBeGreaterThanOrEqual(0.04);
    expect(ARCH.light).toBeLessThanOrEqual(0.1);
    expect(RIM).toBeGreaterThanOrEqual(0.15);
    expect(RIM).toBeLessThanOrEqual(0.35);
  });

  it("burn in the foot of a comb alone, under 30 cm up its slits, all of it over the cornice as seen from the street", () => {
    let slits = 0;
    for (const c of clinicCell().fronts.filter((x) => x.d.family === "comb")) {
      const { blocks } = near(c);
      const embers = blocks.filter((b) => b.part === "ember");
      const curb = Math.max(...blocks.filter((b) => b.part === "crown-curb").map((b) => b.y1));
      expect(embers.length, c.d.id).toBeGreaterThan(3);
      const [low, high] = [Math.min(...embers.map((b) => b.y0)), highest(embers)];
      expect(high - curb).toBeGreaterThanOrEqual(0.22);
      expect(high - curb).toBeLessThanOrEqual(0.3);
      expect(high - low).toBeGreaterThanOrEqual(0.15);
      expect(high - low).toBeLessThanOrEqual(0.25);
      // From ten metres across the street, over the cornice's edge: nothing glows under that line, and no higher than it needs.
      const cornice = blocks.filter((b) => b.part === "cornice").reduce((a, b) => (b.y1 > a.y1 ? b : a));
      const out = embers[0]!.to;
      const seen = cornice.y1 + ((cornice.to - out) * (cornice.y1 - 1.6)) / (10 - cornice.to);
      expect(low, c.d.id).toBeGreaterThan(seen - 0.02);
      expect(low, c.d.id).toBeLessThan(seen + 0.25);
      // Between the fins, not deep behind them: seen aslant along the street too.
      const fins = blocks.filter((b) => b.part === "crown-rib");
      slits += fins.length;
      // The clinic has none left beside its net and its sign.
      if (fins.length === 0) continue;
      for (const e of embers) {
        expect(e.to).toBeLessThan(fins[0]!.to - 0.04);
        expect(e.to).toBeGreaterThan(fins[0]!.to - 0.16);
        for (const r of fins) expect(Math.min(e.u1, r.u1) - Math.max(e.u0, r.u0), "a fin before the embers").toBeLessThan(0.01);
      }
      expect(high - curb).toBeLessThan((highest(fins) - curb) / 2);
      for (const r of fins) {
        expect(r.u1 - r.u0).toBeGreaterThanOrEqual(0.12);
        expect(r.u1 - r.u0).toBeLessThanOrEqual(0.2);
      }
      const gaps = fins.slice(1).map((r, i) => r.u0 - fins[i]!.u1).filter((g) => g > 0);
      // The clinic's net leaves it one row of fins too short to measure.
      if (c.d.id === "w67499277") continue;
      expect(Math.min(...gaps)).toBeGreaterThan(0.35);
      expect(Math.min(...gaps)).toBeLessThan(0.65);
    }
    expect(slits).toBeGreaterThanOrEqual(30);
  });

  it("wear a thin line of light along the top, off its slab by more than a depth buffer mixes up, on the phone too", () => {
    for (const c of clinicCell().fronts) {
      const kind = crownOf(c.d).kind;
      for (const lite of [false, true]) {
        const { blocks, sink } = near(c, lite);
        const lines = blocks.filter((b) => b.part === "line");
        if (kind !== "iron" && c.d.id !== "w67499274") expect(lines.length, `${c.d.id} ${lite}`).toBeGreaterThan(0);
        for (const b of [...lines, ...blocks.filter((x) => ["rim", "ember", "arch-light"].includes(x.part))]) {
          expect(b.to - b.from, b.part).toBeGreaterThanOrEqual(0.01);
          expect(b.to - b.from, b.part).toBeLessThan(0.04);
        }
        for (const b of lines) {
          // Wider on Neon Koi's, which is to be told from fifty metres.
          const [least, most] = BOLD.has(c.d.id) ? [0.08, 0.13] : [0.04, 0.08];
          expect(b.y1 - b.y0, c.d.id).toBeGreaterThanOrEqual(least);
          expect(b.y1 - b.y0, c.d.id).toBeLessThanOrEqual(most);
        }
        if (kind !== "gable" || lite) continue;
        // A gable's tube has no block of its own: the farthest out of its lit corners, before the rim.
        const { a, nx, nz } = front(c.f);
        const outs = Array.from({ length: sink.vertexCount }, (_, i) => i)
          .filter((i) => sink.colors[i * 4 + 3] === 0 && sink.positions[i * 3 + 1]! > c.f.eave + 1.2)
          .map((i) => (sink.positions[i * 3]! - a.x) * nx + (sink.positions[i * 3 + 2]! - a.z) * nz);
        const rim = Math.max(...blocks.filter((b) => b.part === "gable").map((b) => b.to));
        expect(Math.max(...outs) - rim, c.d.id).toBeGreaterThanOrEqual(0.01);
        expect(Math.max(...outs) - rim, c.d.id).toBeLessThan(0.04);
      }
    }
  });

  it("throw no shade on the parapet from a phone's coping: it stands close to the wall", () => {
    const coping = near(find("w67499278"), true).blocks.filter((b) => b.part === "coping");
    expect(coping).toHaveLength(1);
    expect(coping[0]!.to).toBeGreaterThan(0.03);
    expect(coping[0]!.to).toBeLessThan(0.12);
  });

  it("wear the clinic's net over the first two fields of its comb: a star, hearts and a ring by turns, as high as the rail", () => {
    const c = find("w67499277");
    const { blocks, sink } = near(c);
    const nets = blocks.filter((b) => b.part === "crown-net").sort((a, b) => a.u0 - b.u0);
    expect(nets).toHaveLength(6);
    const long = front(c.f).length;
    expect(nets[0]!.u0 / long).toBeLessThan(0.06);
    expect(nets[5]!.u1 / long).toBeGreaterThan(0.62);
    const eave = c.f.eave - c.f.b.base;
    const all = faces(c, sink);
    for (const n of nets) {
      expect(n.y1 - n.y0).toBeGreaterThan(0.8);
      const own = all.filter((f) => f.corners.every((p) => Math.abs(p.out - n.to) < 1e-6 && p.u > n.u0 - 0.03 && p.u < n.u1 + 0.03 && p.y > n.y0 - eave - 0.03 && p.y < n.y1 - eave + 0.03));
      // Its outlines lit, its spokes of metal.
      expect(own.filter((f) => f.color[3] === 0).length).toBeGreaterThan(15);
      expect(own.filter((f) => f.color[3] !== 0).length).toBeGreaterThan(8);
    }
    for (const b of blocks.filter((x) => ["crown-rib", "ember"].includes(x.part))) expect(b.u0 >= nets[5]!.u1, b.part).toBe(true);
  });

  it("draw the gables of Neon Koi wider than the wave's own: the tube, its light on the plaster, a field washed in it", () => {
    const strips = (id: string) => {
      const c = find(id);
      // By twos: a face's two triangles run (0, 1, 2) and (0, 2, 3), so its fourth corner is the second's last.
      const lit = faces(c, near(c).sink).filter((f) => f.color[3] === 0 && f.toward > 0.9 && Math.min(...f.corners.map((p) => p.y)) > 0.9);
      const wide = (list: typeof lit) => Math.max(...list.map((f) => {
        const [p, q, r] = [f.corners[0]!, f.corners[1]!, f.corners[2]!];
        const [a, b, d] = [Math.hypot(p.u - q.u, p.y - q.y), Math.hypot(q.u - r.u, q.y - r.y), Math.hypot(r.u - p.u, r.y - p.y)];
        return Math.min(a, b, d);
      }));
      const glow = luma(frontColors(c.f, c.d).glow);
      const field = faces(c, near(c).sink).filter((f) => f.color[3] === 1 && f.toward > 0.9 && f.corners.some((p) => p.y > 0.9) && f.corners.every((p) => p.out > 0.15 && p.out < 0.2));
      return { tube: wide(lit.filter((f) => luma(f.color) > 0.9 * glow && f.corners[0]!.out > 0.28)), spill: wide(lit.filter((f) => luma(f.color) < 0.6 * glow)), field: Math.max(...field.map((f) => luma(f.color))) / luma(hexColor(c.f.style.plaster)) };
    };
    const [koi, wave] = [strips("w66330644"), strips("w67499278")];
    expect(wave.tube).toBeGreaterThan(0.045);
    expect(wave.tube).toBeLessThan(0.09);
    expect(koi.tube).toBeGreaterThan(1.5 * wave.tube);
    expect(koi.tube).toBeLessThan(0.18);
    expect(koi.spill).toBeGreaterThan(1.2 * wave.spill);
    expect(koi.spill).toBeLessThan(0.3);
    expect(wave.field).toBeCloseTo(1, 2);
    // Lighter than its plaster and pink of its neon, not a lit sign.
    const c = find("w66330644");
    const plaster = hexColor(c.f.style.plaster);
    const wash = washed(plaster, frontColors(c.f, c.d).glow);
    expect(wash[3]).toBe(1);
    expect(luma(wash) / luma(plaster)).toBeGreaterThan(0.95);
    expect(luma(wash) / luma(plaster)).toBeLessThan(1.25);
    expect(wash[2]).toBeGreaterThan(1.05 * plaster[2]);
    expect(koi.field).toBeCloseTo(luma(wash) / luma(plaster), 2);
    // On the phone a line along the gable's edge, where it had but its fans.
    const line = faces(c, near(c, true).sink).filter((f) => f.color[3] === 0 && Math.min(...f.corners.map((p) => p.y)) > 1);
    const fans = near(c, true).blocks.filter((b) => b.part === "fan").length;
    expect(line.length).toBeGreaterThan(fans * 16 + 15);
  });

  it("keep an underside, a comb's posts and the cornice's slab darker than the stucco by them, for the day burns it white", () => {
    for (const c of clinicCell().fronts) {
      const { stucco } = frontColors(c.f, c.d);
      // The round pieces of a cartouche turn the light themselves.
      const { blocks, sink } = near(c);
      const eave = c.f.eave - c.f.b.base;
      const round = (p: { u: number; y: number }) => blocks.some((b) => b.part === "crest" && p.u > b.u0 - 0.05 && p.u < b.u1 + 0.05 && p.y > b.y0 - eave - 0.05 && p.y < b.y1 - eave + 0.05);
      const under = faces(c, sink).filter((f) => f.up < -0.99 && f.color[3] !== 0 && !f.corners.every(round));
      expect(under.length, c.d.id).toBeGreaterThan(5);
      expect(Math.max(...under.map((f) => luma(f.color))), c.d.id).toBeLessThan(0.75);
      const own = under.map((f) => luma(f.color) / luma(stucco));
      expect(own.some((k) => k > 0.4 && k < 0.7), c.d.id).toBe(true);
    }
    expect(STONE).toBeGreaterThanOrEqual(0.7);
    expect(STONE).toBeLessThanOrEqual(0.85);
    const c = find("w67499277");
    const { stucco } = frontColors(c.f, c.d);
    const [post] = near(c).blocks.filter((b) => b.part === "crown-post");
    const shaft = faces(c, near(c).sink).filter((f) => f.toward > 0.9 && f.color[3] === 1 && f.corners.every((p) => p.u > post!.u0 - 0.01 && p.u < post!.u1 + 0.01 && p.y > 0 && p.y < post!.y1 - c.f.eave + c.f.b.base + 0.01 && p.out > post!.to - 0.01));
    expect(shaft).toHaveLength(2);
    expect(luma(shaft[0]!.color) / luma(stucco)).toBeCloseTo(STONE, 2);
    // The cornice's slab, the largest white of the front, as well.
    const slab = near(c).blocks.filter((b) => b.part === "cornice").reduce((a, b) => (b.y1 > a.y1 ? b : a));
    const edge = faces(c, near(c).sink).filter((f) => f.toward > 0.9 && f.color[3] === 1 && f.corners.every((p) => Math.abs(p.out - slab.to) < 0.002 && p.y > -0.4 && p.y < 0.1));
    expect(edge.length).toBeGreaterThan(0);
    for (const f of edge) expect(luma(f.color) / luma(stucco)).toBeCloseTo(STONE, 2);
    // And the field of a hood, ten centimetres back in its moulding, which keeps the stucco's own light.
    const hoods = near(c).blocks.filter((b) => b.part === "hood" && b.from === 0 && b.y1 - b.y0 > 0.2);
    expect(hoods.length).toBeGreaterThan(1);
    for (const h of hoods) {
      const eave = c.f.eave - c.f.b.base;
      const own = faces(c, near(c).sink).filter((f) => f.toward > 0.9 && f.color[3] === 1 && f.corners.every((p) => p.u > h.u0 - 0.01 && p.u < h.u1 + 0.01 && p.y > h.y0 - eave - 0.01 && p.y < h.y1 - eave + 0.01));
      const tone = (out: number) => own.filter((f) => f.corners.every((p) => Math.abs(p.out - out) < 0.002)).map((f) => luma(f.color) / luma(stucco));
      expect(tone(h.to - 0.1).length).toBeGreaterThan(1);
      for (const k of tone(h.to - 0.1)) expect(k).toBeCloseTo(STONE, 2);
      for (const k of tone(h.to)) expect(k).toBeCloseTo(1, 2);
    }
  });

  it("stand spikes on a comb's posts that read as spikes: as tall as the deck over the clinic lets them, taller on the others", () => {
    for (const c of clinicCell().fronts.filter((x) => x.d.family === "comb")) {
      const posts = near(c).blocks.filter((b) => b.part === "crown-post");
      const spike = posts.reduce((a, b) => (b.y1 > a.y1 ? b : a));
      const [least, most] = c.d.id === "w67499277" ? [0.4, 0.55] : [0.6, 0.8];
      expect(spike.y1 - spike.y0, c.d.id).toBeGreaterThan(least);
      expect(spike.y1 - spike.y0, c.d.id).toBeLessThan(most);
    }
  });

  it("have the cold light on their edges lit, and a roof garden's iron lighter than the balconies'", () => {
    expect(RIM_LIGHT[3]).toBe(0);
    const rims = clinicCell().fronts.flatMap((c) => near(c).blocks.filter((b) => b.part === "rim"));
    expect(rims.length).toBeGreaterThan(20);
    for (const b of rims) expect(b.lit).toBe(true);
    const laces = clinicCell().fronts.filter((c) => c.d.family === "lace");
    expect(laces).toHaveLength(3);
    for (const c of laces) {
      const colors = frontColors(c.f, c.d);
      expect(luma(patina(colors)) / luma(colors.metal), c.d.id).toBeGreaterThan(2);
      expect(luma(patina(colors)), c.d.id).toBeLessThan(luma(colors.stucco));
    }
  });

  it("are as wide as they are meant: the wave's gable over half its front, a lace's arches over most of it, the pachinko's balls apart", () => {
    const span = (blocks: readonly Block[], part: string) => {
      const own = blocks.filter((b) => b.part === part);
      return Math.max(...own.map((b) => b.u1)) - Math.min(...own.map((b) => b.u0));
    };
    const gable = span(near(find("w67499278")).blocks, "gable") / front(find("w67499278").f).length;
    expect(gable).toBeGreaterThan(0.45);
    expect(gable).toBeLessThan(0.7);
    // Both houses of the family's own crown: a roof garden, no single arch and no fence from end to end.
    for (const id of ["w67499280", "w67498732"]) {
      const share = span(near(find(id)).blocks, "arcade") / front(find(id).f).length;
      expect(share, id).toBeGreaterThan(0.5);
      expect(share, id).toBeLessThan(0.9);
    }
    const c = find("w67499274");
    const balls = near(c).blocks.filter((b) => b.part === "ball" && b.u1 - b.u0 > 0.9 && b.y1 - b.y0 > 0.9).sort((a, b) => a.u0 - b.u0);
    expect(balls).toHaveLength(3);
    // Half a ball of sky between two at least, tubes and all, and the outer ones clear of the ends.
    for (const [i, b] of balls.slice(1).entries()) {
      expect(b.u0 - balls[i]!.u1).toBeGreaterThan(0.5);
      expect(b.u0 - balls[i]!.u1).toBeLessThan(1.7);
    }
    expect(balls[0]!.u0).toBeGreaterThan(0.2);
    expect(front(c.f).length - balls[2]!.u1).toBeGreaterThan(0.2);
  });

  it("light a fiftieth of the front at most, by the mesh's own lit faces, and edge every gable in neon", () => {
    for (const c of clinicCell().fronts) for (const lite of [false, true]) {
      const { sink: s } = near(c, lite);
      const p = (i: number) => [s.positions[i * 3]!, s.positions[i * 3 + 1]!, s.positions[i * 3 + 2]!] as const;
      let [lit, high] = [0, 0];
      for (let t = 0; t < s.indices.length; t += 3) {
        const [i, j, k] = [s.indices[t]!, s.indices[t + 1]!, s.indices[t + 2]!];
        if (s.colors[i * 4 + 3] !== 0) continue;
        const [a, b, d] = [p(i), p(j), p(k)];
        const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        lit += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
        high = Math.max(high, a[1], b[1], d[1]);
      }
      const area = c.f.walls.filter((w) => isFront(c.f, w)).reduce((sum, w) => sum + w.length * (c.f.eave - c.f.b.base), 0);
      expect(lit / area, `${c.d.id} ${lite}`).toBeLessThanOrEqual(0.02);
      // The phone draws fewer of the lines below: its share alone is the same.
      if (lite) continue;
      const crown = crownOf(c.d);
      // The tube runs along the rim to the tip: within a quarter of a metre of it.
      if (crown.kind === "gable") expect(c.f.eave + Math.max(...crown.gables.map((g) => g.high)) - high, c.d.id).toBeLessThan(0.25);
      // And the light over the eave draws every crown's own line but the plain attic's.
      if (crown.kind !== "attic") expect(high - c.f.eave, c.d.id).toBeGreaterThan(0.2);
    }
  });

  it("tell the families apart by their outline alone, on neighbours above all", () => {
    const line = new Map(clinicCell().fronts.map((c) => [c.d.id, outline(c, far(c.f).sink)] as const));
    const rows = [
      ["w67499295", "w67499280", "w67499283", "w67499274", "w67499276", "w67499277", "w67499278"],
      ["w67504364", "w66330642", "w66330644", "w66330638", "w67498760", "r1156579"],
    ];
    for (const row of rows) for (const [i, id] of row.slice(1).entries()) expect(apart(line.get(row[i]!)!, line.get(id)!), `${row[i]} ${id}`).toBeGreaterThan(0.2);
    // None is a flat line along the roof: it goes up and down by half a metre at least.
    for (const [id, l] of line) {
      const inner = [...l.slice(3, -3)].sort((a, b) => a - b);
      expect(inner[Math.floor(inner.length * 0.98)]! - inner[Math.floor(inner.length * 0.1)]!, id).toBeGreaterThan(0.45);
    }
  });

  it("are the same outline near, on a phone and from afar", () => {
    let vertices = 0;
    for (const c of clinicCell().fronts) {
      const own = far(c.f);
      vertices += own.sink.vertexCount;
      const [high, lite, afar] = [outline(c, near(c).sink), outline(c, near(c, true).sink), outline(c, own.sink)];
      expect(apart(high, afar), c.d.id).toBeLessThan(0.35);
      expect(apart(lite, afar), c.d.id).toBeLessThan(0.05);
      expect(Math.abs(Math.max(...high) - Math.max(...afar)), c.d.id).toBeLessThan(c.d.id === "w67499295" ? 1.2 : 0.35);
    }
    // In the far mesh, where the part is on alone, and within its share.
    expect(vertices).toBeLessThanOrEqual(1500);
    expect(vertices).toBeGreaterThan(1000);
    const plan = (facades: boolean): number => {
      const sink = new MeshSink();
      planFarSolids(sink, clinicCell().frames, facades);
      return sink.vertexCount;
    };
    // Beside the superstructures of 2077 in the same mesh (P3b), whose share is in their own test.
    const crowns = plan(true) - plan(false) - swapped("far");
    expect(crowns).toBeGreaterThan(vertices - 200);
    expect(crowns).toBeLessThanOrEqual(1500);
  });
});

describe("the story buildings' own pieces (ADR-0143, P3a-2)", () => {
  it("keep the clinic's third bay over the ledge for its patron saint (P4): her picture, its light and the windows' frames", () => {
    const c = find("w67499277");
    const { bay } = front(c.f);
    const seen = near(c).blocks.filter((b) => b.u1 > 2 * bay + 0.1 && b.u0 < 3 * bay - 0.35 && b.y1 > c.f.ground + 1.1 * c.f.storey && b.y0 < c.f.ground + 2.8 * c.f.storey);
    expect(seen.length).toBeGreaterThan(4);
    for (const b of seen) expect(["frame", "sill", "mural", "mural-line", "flood"], `${b.part} ${b.y0}`).toContain(b.part);
    expect(seen.filter((b) => b.part === "mural")).toHaveLength(3);
  });

  it("glow lower and thinner on the clinic, whose wall has the light of its patron saint (P4), and as ever from the far plan", () => {
    const c = find("w67499277");
    const tall = (blocks: readonly Block[], part: string) => [...new Set(blocks.filter((b) => b.part === part).map((b) => Number(Math.min(b.y1 - b.y0, b.u1 - b.u0).toFixed(3))))].sort();
    const lite = [...planFacade2077(new MeshSink(), c.f, true, clinicCell().over)!.values()].flat();
    expect([tall(near(c).blocks, "ember"), tall(lite, "ember"), tall(far(c.f).blocks, "ember")]).toEqual([[0.07, 0.08], [0.07], [0.1]]);
    // The thread round its sign; and no embers behind that on a phone, but a stretch on either side.
    expect(tall(near(c).blocks, "rim").filter((h) => h < 0.03)).toEqual([0.022]);
    const [sign] = lite.filter((b) => b.part === "cross").sort((a, b) => b.u1 - b.u0 - (a.u1 - a.u0));
    const embers = lite.filter((b) => b.part === "ember").sort((a, b) => a.u0 - b.u0);
    expect(embers).toHaveLength(2);
    expect([embers[0]!.u1, embers[1]!.u0]).toEqual([expect.closeTo(sign!.u0, 6), expect.closeTo(sign!.u1, 6)]);
    const afar = far(c.f).blocks.filter((b) => b.part === "ember");
    expect(afar.map((b) => [b.u0, b.u1])).toEqual([[expect.any(Number), embers[1]!.u1]]);
    expect(afar[0]!.u0).toBeLessThan(embers[0]!.u0);
    // The light along the rail: in the field of its sign alone, for the net has its own, as on a phone.
    const rails = (blocks: readonly Block[]) => blocks.filter((b) => b.part === "line").map((b) => [b.u0, b.u1].map((u) => Number(u.toFixed(2)))).sort((a, b) => a[0]! - b[0]!);
    expect(rails(near(c).blocks)).toHaveLength(1);
    expect(rails(near(c).blocks)).toEqual(rails(lite));
  });

  it("lead the ramen's flue up before the wall and over its roof", () => {
    const c = find("w67499276");
    const { blocks } = near(c);
    const flue = blocks.filter((b) => b.part === "flue");
    expect(Math.min(...flue.map((b) => b.y0))).toBeGreaterThan(c.f.ground + 0.3);
    // Over the sheets and the turbines, no chimney of a factory; the steam starts at its cowl (`streetVents`).
    expect(highest(flue) - topOf(c)).toBeGreaterThan(2.2);
    expect(highest(flue) - topOf(c)).toBeLessThan(3);
    const w = front(c.f);
    const mid = flue.reduce((a, b) => (b.y1 > a.y1 ? b : a));
    const [u, out] = [(mid.u0 + mid.u1) / 2, (mid.from + mid.to) / 2];
    expect(Math.hypot(w.a.x + ((w.b.x - w.a.x) * u) / w.length + w.nx * out - FLUE_TOP.x, w.a.z + ((w.b.z - w.a.z) * u) / w.length + w.nz * out - FLUE_TOP.z)).toBeLessThan(0.1);
    expect(Math.abs(FLUE_TOP.y - c.f.b.base - highest(flue))).toBeLessThan(0.2);
    expect(streetVents(true).length - streetVents(false).length).toBe(1);
    expect(streetVents(true).at(-1)!.at).toBe(FLUE_TOP);
    // Past the cornice, within a balcony's reach; as thick as a kitchen's, not a drainpipe's.
    const pipe = flue.reduce((a, b) => (b.y1 - b.y0 > a.y1 - a.y0 ? b : a));
    expect(pipe.from).toBeGreaterThan(Math.max(...blocks.filter((b) => b.part === "cornice").map((b) => b.to)));
    expect(highest(flue)).toBeGreaterThan(highest(over(c, blocks)) + 1);
    expect(pipe.u1 - pipe.u0).toBeGreaterThan(0.25);
    expect(pipe.u1 - pipe.u0).toBeLessThan(0.45);
    // On the phone and from afar too.
    expect(near(c, true).blocks.some((b) => b.part === "flue")).toBe(true);
    expect(far(c.f).blocks.some((b) => b.part === "flue")).toBe(true);
  });

  it("start the pachinko's pilasters at 5 m, over its neon", () => {
    const c = find("w67499274");
    const feet = near(c).blocks.filter((b) => b.part === "pilaster").map((b) => b.y0);
    expect(feet.length).toBeGreaterThan(0);
    expect(Math.min(...feet)).toBeGreaterThanOrEqual(5);
    expect(Math.min(...feet)).toBeLessThan(5.6);
  });

  it("keep the last window of Neon Koi lit: its pane, drawn as a bay whose shutter the shader leaves up", () => {
    const c = find("w66330644");
    const w = front(c.f);
    const meta = frameWallMeta(c.f, w) as [number, number];
    const seed = (Math.floor((meta[1] - Math.floor(meta[1])) * 256) + 0.5) / 256;
    const fract = (v: number) => v - Math.floor(v);
    // Every way a card may round the shader's hash: the bay is shut in one of them, or open in all.
    const shut = (bay: number) => hashes(bay, Math.fround(seed * 7)).some((h) => h > 0.8);
    // Far under the shutter's 0.8, and by the corner, where the sine's argument is small.
    for (const h of hashes(openBay(seed), Math.fround(seed * 7))) expect(h).toBeLessThan(0.6);
    expect(Math.abs(openBay(seed))).toBeLessThanOrEqual(3);
    const wide = (Math.floor(fract(meta[0]) * 1000 + 0.5) / 100) * (fract(seed * 3.1) > 0.5 ? 1 : 2);
    const u = STORY[c.d.id]!.open!.u;
    expect(shut(Math.floor(u / wide)), "closed as the shader draws it").toBe(true);
    for (const plan of [near(c), near(c, true), far(c.f)]) {
      const pane = plan.blocks.find((b) => b.part === "pane")!;
      expect(pane.u0).toBeLessThan(u);
      expect(pane.u1).toBeGreaterThan(u);
      // Before the wall by more than a depth buffer mixes up across the street, less than the frames round it.
      expect(pane.to).toBeGreaterThanOrEqual(0.015);
      expect(pane.to).toBeLessThan(0.05);
      // Its corners in the mesh, and the paint at them.
      const { sink } = plan;
      const own = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.colors[4 * i + 3] !== TRACKS && (sink.uvs2[i * 2] === Math.fround(meta[0]) || Math.abs(sink.uvs2[i * 2]! - meta[0]) < 1e-6));
      expect(own).toHaveLength(4);
      const us = own.map((i) => sink.uvs[i * 2]!);
      const ys = own.map((i) => sink.uvs[i * 2 + 1]!);
      const [u0, u1, y0, y1] = [Math.min(...us), Math.max(...us), Math.min(...ys), Math.max(...ys)];
      const bay = Math.floor((u0 + u1) / 2 / wide);
      expect(shut(bay)).toBe(false);
      expect(bay).toBe(openBay(seed));
      // The same glass as behind it, all of it and no more.
      expect(u1 - u0).toBeCloseTo(pane.u1 - pane.u0, 6);
      expect((u0 - pane.u0) / wide).toBeCloseTo(Math.round((u0 - pane.u0) / wide), 6);
      for (const [x, y] of [[u0 + 0.01, y0 + 0.01], [u1 - 0.01, y1 - 0.01], [(u0 + u1) / 2, (y0 + y1) / 2]] as const) expect(shaderGlass({ x, y }, meta)).toBe("pane");
    }
  });

  it("wear the clinic's cross lit on a dark board of its own, over the last field of its comb and over the patroness's bay", () => {
    const c = find("w67499277");
    const glow = frontColors(c.f, c.d).glow;
    for (const lite of [false, true]) {
      const { blocks } = near(c, lite);
      const lit = blocks.filter((b) => b.part === "cross" && b.lit);
      expect(lit.length).toBeGreaterThan(1);
      const [u0, u1, y0] = [Math.min(...lit.map((b) => b.u0)), Math.max(...lit.map((b) => b.u1)), Math.min(...lit.map((b) => b.y0))];
      expect((u0 + u1) / 2).toBeCloseTo((5 / 6) * front(c.f).length, 0);
      expect(highest(lit) - y0).toBeGreaterThan(1);
      expect(highest(lit) - y0).toBeLessThan(1.4);
      expect(u1 - u0).toBeCloseTo(highest(lit) - y0, 6);
      // The board reaches past it all round, and stands on the comb's foot: no cross in the air.
      const dark = blocks.filter((b) => b.part === "cross" && !b.lit);
      const board = dark.reduce((a, b) => ((b.u1 - b.u0) * (b.y1 - b.y0) > (a.u1 - a.u0) * (a.y1 - a.y0) ? b : a));
      for (const past of [u0 - board.u0, board.u1 - u1, y0 - board.y0, board.y1 - highest(lit)]) {
        expect(past).toBeGreaterThan(0.08);
        expect(past).toBeLessThan(0.3);
      }
      const curb = c.f.eave - c.f.b.base + 0.4;
      expect(Math.min(...dark.map((b) => b.y0)) - curb).toBeLessThan(0.3);
    }
    expect(glow[1]).toBeGreaterThan(glow[0]);
  });

  it("keep the posts of the clinic's comb off the city's sign on the tower behind", () => {
    const c = find("w67499277");
    const posts = near(c).blocks.filter((b) => b.part === "crown-post").map((b) => (b.u0 + b.u1) / 2 / front(c.f).length);
    // It is seen over the middle of the comb, a quarter to six tenths along it.
    expect(posts.filter((s) => s > 0.24 && s < 0.64)).toEqual([]);
    for (const s of posts) expect(s).toBeLessThan(1);
    expect(new Set(posts.map((s) => s.toFixed(2))).size).toBe(4);
  });

  it("are pieces a metre or so big, that read from across the street", () => {
    const sizes = (id: string, part: string) => near(find(id)).blocks.filter((b) => b.part === part).map((b) => [b.u1 - b.u0, b.y1 - b.y0] as const);
    const within = (list: readonly number[], least: number, most: number, what: string) => {
      expect(list.length, what).toBeGreaterThan(0);
      expect(Math.min(...list), what).toBeGreaterThanOrEqual(least);
      expect(Math.max(...list), what).toBeLessThanOrEqual(most);
    };
    const balls = sizes("w67499274", "ball").filter(([w, h]) => w > 0.7 && h > 0.7);
    expect(balls).toHaveLength(3);
    within(balls.map(([w]) => w), 1, 1.5, "the pachinko's balls");
    for (const id of ["w67499276", "r1156579", "w67499295"]) {
      within(sizes(id, "turbine").map(([w]) => w).filter((w) => w > 0.6), 0.8, 1.1, `the turbines of ${id}`);
      within(sizes(id, "roof-sheet").map(([w]) => w).filter((w) => w > 0.2), 1.1, 1.6, `the sheets of ${id}`);
    }
    const mast = near(find("w67499295")).blocks.filter((b) => b.part === "mast");
    within([highest(mast) - topOf(find("w67499295"))], 3.3, 4.2, "the mast over its tank");
    // A patchwork, no plate a storey high and no wall of one height.
    const sheets = near(find("w67499276")).blocks.filter((b) => b.part === "roof-sheet" && b.u1 - b.u0 > 0.2);
    expect(new Set(sheets.map((b) => b.y1.toFixed(2))).size).toBeGreaterThanOrEqual(5);
    within(sizes("w66330642", "herbs").filter(([, h]) => h > 0.3).map(([w]) => w), 0.5, 0.85, "the bundles of herbs, wide");
    within(sizes("w66330642", "herbs").filter(([, h]) => h > 0.3).map(([, h]) => h), 0.8, 1.4, "the bundles of herbs, long");
    const vases = near(find("w66330638")).blocks.filter((b) => b.part === "vase");
    within([Math.max(...vases.map((b) => b.y1)) - Math.min(...vases.map((b) => b.y0))], 1.4, 2, "the hotel's vases, high");
    within([Math.max(...vases.map((b) => b.u1 - b.u0))], 0.95, 1.3, "the hotel's vases, wide");
    const ends = near(find("w66330638")).blocks.filter((b) => b.part === "crown-block");
    within([highest(ends) - topOf(find("w66330638"))], 1.2, 1.6, "the hotel's raised ends");
    // A vase has a neck: a third of its belly at most, over it and under the lip.
    const rings = vases.filter((b) => b.u0 < front(find("w66330638").f).length / 2).sort((a, b) => a.y0 - b.y0);
    const belly = rings.reduce((a, b) => (b.u1 - b.u0 > a.u1 - a.u0 ? b : a));
    const neck = rings.filter((b) => b.y0 >= belly.y1 - 0.01).reduce((a, b) => (b.u1 - b.u0 < a.u1 - a.u0 ? b : a));
    expect((neck.u1 - neck.u0) / (belly.u1 - belly.u0)).toBeLessThan(0.45);
    expect(rings.at(-1)!.u1 - rings.at(-1)!.u0).toBeGreaterThan(1.5 * (neck.u1 - neck.u0));
    // A bundle hangs ragged: its heads end at heights of their own.
    const kusuri = find("w66330642");
    const hung = near(kusuri).blocks.filter((b) => b.part === "herbs" && b.y1 - b.y0 > 0.3);
    expect(hung.length).toBeGreaterThanOrEqual(6);
    expect(new Set(hung.map((b) => (b.y1 - b.y0).toFixed(2))).size).toBe(3);
    const all = faces(kusuri, near(kusuri).sink);
    for (const b of hung) {
      const eave = kusuri.f.eave - kusuri.f.b.base;
      const inside = all.filter((f) => f.toward > 0.9 && f.corners.every((p) => p.u > b.u0 - 0.03 && p.u < b.u1 + 0.03 && p.y > b.y0 - eave - 0.02 && p.y < b.y1 - eave + 0.02 && p.out > 0.3));
      const tips = new Set(inside.map((f) => Math.min(...f.corners.map((p) => p.y)).toFixed(2)));
      expect(tips.size).toBeGreaterThanOrEqual(4);
    }
    // The turbines' vanes light and dark by turns, and two ribs pressed in each sheet that stands over the cornice.
    const ramen = find("w67499276");
    const metal = faces(ramen, near(ramen).sink);
    const head = near(ramen).blocks.filter((b) => b.part === "turbine").reduce((a, b) => (b.y1 > a.y1 ? b : a));
    const vanes = metal.filter((f) => f.color[3] === 1 && f.corners.every((p) => p.u > head.u0 - 0.01 && p.u < head.u1 + 0.01 && p.y > head.y0 - ramen.f.eave + ramen.f.b.base - 0.01)).map((f) => luma(f.color));
    expect(Math.max(...vanes)).toBeGreaterThan(2 * Math.min(...vanes));
    const ribs = near(ramen).blocks.filter((b) => b.part === "roof-sheet" && Math.abs(b.u1 - b.u0 - 0.1) < 1e-6 && b.to - b.from < 0.02);
    expect(ribs.length % 2).toBe(0);
    expect(ribs.length).toBeGreaterThanOrEqual(4);
    // Each in its own colour on the phone too.
    const lite = faces(ramen, near(ramen, true).sink).filter((f) => f.toward > 0.9 && f.color[3] === 1 && f.corners.every((p) => Math.abs(p.out - 0.24) < 0.005));
    expect(new Set(lite.map((f) => f.color.join())).size).toBeGreaterThanOrEqual(4);
    // A balustrade at a man's waist between them, its balusters a hand and a half apart.
    const rail = near(find("w66330638")).blocks.filter((b) => b.part === "crown-rail");
    within([highest(rail) - topOf(find("w66330638"))], 0.8, 1.2, "the hotel's balustrade");
    within(sizes("w66330638", "crown-rib").map(([w]) => w), 0.12, 0.25, "its balusters");
    const at = near(find("w66330638")).blocks.filter((b) => b.part === "crown-rib").map((b) => b.u0);
    within(at.slice(1).map((u, i) => u - at[i]!), 0.35, 0.8, "the way from baluster to baluster");
  });

  it("carry Neon Koi's row of arches over the aquarium's three windows, under the sign, up to the bank's board", () => {
    const c = find("w66330644");
    const arches = near(c).blocks.filter((b) => b.part === "arch");
    expect(arches).toHaveLength(3);
    // Two thirds of a window at least: a shorter arch would stand off its axis.
    expect(ARCH_SHARE).toBeGreaterThanOrEqual(0.6);
    expect(ARCH_SHARE).toBeLessThanOrEqual(0.8);
    const last = arches.reduce((a, b) => (b.u0 > a.u0 ? b : a));
    // The bank's board hangs over its own window, the fourth (ADR-0143 P4); the arches are whole ones.
    expect(last.u1).toBeGreaterThan(15.5);
    expect(last.u1).toBeLessThan(16);
    for (const a of arches) expect(a.u1 - a.u0).toBeGreaterThan(4.5);
  });
});
