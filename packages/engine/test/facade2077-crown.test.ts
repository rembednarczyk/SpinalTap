import { describe, expect, it } from "vitest";
import { planFarSolids } from "../src/renderer/mapcity/cell-plan";
import { type FacadeFrame, type Wall, frameWallMeta } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { hashes } from "../src/renderer/mapcity/facade2077/capsule";
import { crownOf } from "../src/renderer/mapcity/facade2077/crown";
import { RIM } from "../src/renderer/mapcity/facade2077/crown-parts";
import { frontColors } from "../src/renderer/mapcity/facade2077/family";
import type { Block } from "../src/renderer/mapcity/facade2077/front";
import { planFarFacade2077 } from "../src/renderer/mapcity/facade2077/plan-far";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { STORY } from "../src/renderer/mapcity/facade2077/story";
import { openBay } from "../src/renderer/mapcity/facade2077/story-parts";
import { MeshSink } from "../src/renderer/mesh-sink";
import { shaderGlass } from "./facade-glass-mask";
import { type FrontCase, clinicCell } from "./facade2077-fixture";

/**
 * The crowns of the fronts of 2077 (ADR-0143, P3a-2): the outline that tells the families apart from fifty metres, the
 * room they leave to what comes over the roofs next, and the same outline on the phone and from afar.
 */

const near = (c: FrontCase, lite = false): { readonly blocks: readonly Block[]; readonly sink: MeshSink } => {
  const sink = new MeshSink();
  const built = planFacade2077(sink, c.f, lite, clinicCell().over)!;
  return { blocks: built.get(front(c.f))!, sink };
};
const far = (f: FacadeFrame): { readonly blocks: readonly Block[]; readonly sink: MeshSink } => {
  const sink = new MeshSink();
  return { blocks: planFarFacade2077(sink, f), sink };
};
/** The longest of its fronts: a corner house has another. */
const front = (f: FacadeFrame): Wall => f.walls.filter((w) => isFront(f, w)).reduce((a, b) => (b.length > a.length ? b : a));
const find = (id: string): FrontCase => clinicCell().fronts.find((c) => c.d.id === id)!;
/** What stands over the eave, and its heights over the ground floor. */
const over = (c: FrontCase, blocks: readonly Block[]): Block[] => blocks.filter((b) => b.y0 >= c.f.eave - c.f.b.base - 0.35 && !["cornice", "flue", "bracket", "fin", "glow"].includes(b.part));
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
const apart = (a: readonly number[], b: readonly number[]): number => a.reduce((s, y, i) => s + Math.abs(y - (b[i] ?? 0)), 0) / a.length;

describe("the crowns of the fronts of 2077 (ADR-0143, P3a-2)", () => {
  it("stand on the roof's edge of every front, a metre over the eave at least and as high as the family asks", () => {
    for (const c of clinicCell().fronts) {
      const own = over(c, near(c).blocks);
      expect(own.length, c.d.id).toBeGreaterThan(3);
      expect(highest(own) - (c.f.eave - c.f.b.base), c.d.id).toBeGreaterThan(0.85);
      const crown = crownOf(c.d);
      if (crown.kind === "comb") expect(highest(own) - (c.f.eave - c.f.b.base), c.d.id).toBeCloseTo(crown.high + 0.03, 1);
      for (const b of own) {
        // On its own wall's edge: before what stands on the roof (P3b's towers), and no balcony of its own.
        if (b.part !== "tank" && b.part !== "turbine") expect(b.from, `${c.d.id} ${b.part}`).toBeGreaterThanOrEqual(-0.45);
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
    expect(RIM).toBeGreaterThanOrEqual(0.15);
    expect(RIM).toBeLessThanOrEqual(0.35);
  });

  it("burn in the foot of a comb alone, 25 to 30 cm up its slits", () => {
    let slits = 0;
    for (const c of clinicCell().fronts.filter((x) => x.d.family === "comb")) {
      const { blocks } = near(c);
      const embers = blocks.filter((b) => b.part === "ember");
      const curb = Math.max(...blocks.filter((b) => b.part === "crown-curb").map((b) => b.y1));
      expect(embers.length, c.d.id).toBeGreaterThan(3);
      expect(Math.min(...embers.map((b) => b.y0))).toBeCloseTo(curb, 6);
      expect(highest(embers) - curb).toBeGreaterThanOrEqual(0.25 - 1e-9);
      expect(highest(embers) - curb).toBeLessThanOrEqual(0.3);
      // Deep in the comb: the fins stand before it, a third of their height at most glows.
      const fins = blocks.filter((b) => b.part === "crown-rib");
      slits += fins.length;
      for (const e of embers) expect(e.to).toBeLessThan(fins[0]!.to - 0.1);
      expect(highest(embers) - curb).toBeLessThan((highest(fins) - curb) / 2.5);
      for (const r of fins) expect(r.u1 - r.u0).toBeGreaterThanOrEqual(0.08);
    }
    expect(slits).toBeGreaterThan(40);
  });

  it("light a fiftieth of the front at most, by the mesh's own lit faces, and edge every gable in neon", () => {
    for (const c of clinicCell().fronts) {
      const { sink: s } = near(c);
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
      expect(lit / area, c.d.id).toBeLessThanOrEqual(0.02);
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
    expect(plan(true) - plan(false)).toBeGreaterThan(vertices - 200);
    expect(plan(true) - plan(false)).toBeLessThanOrEqual(1500);
  });
});

describe("the story buildings' own pieces (ADR-0143, P3a-2)", () => {
  it("keep the clinic's third bay over the ledge bare for the patroness of P4", () => {
    const c = find("w67499277");
    const { bay } = front(c.f);
    const seen = near(c).blocks.filter((b) => b.u1 > 2 * bay + 0.1 && b.u0 < 3 * bay - 0.35 && b.y1 > c.f.ground + 1.1 * c.f.storey && b.y0 < c.f.ground + 2.8 * c.f.storey);
    expect(seen.length).toBeGreaterThan(4);
    for (const b of seen) expect(["frame", "sill"], `${b.part} ${b.y0}`).toContain(b.part);
  });

  it("lead the ramen's flue up before the wall and over its roof", () => {
    const c = find("w67499276");
    const { blocks } = near(c);
    const flue = blocks.filter((b) => b.part === "flue");
    expect(Math.min(...flue.map((b) => b.y0))).toBeGreaterThan(c.f.ground + 0.3);
    expect(highest(flue) - topOf(c)).toBeCloseTo(STORY[c.d.id]!.flue!.over, 6);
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
      const own = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.uvs2[i * 2] === Math.fround(meta[0]) || Math.abs(sink.uvs2[i * 2]! - meta[0]) < 1e-6);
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

  it("wear the clinic's cross lit, over the last field of its comb: beside the sign on the tower behind, over the patroness's bay", () => {
    const c = find("w67499277");
    const glow = frontColors(c.f, c.d).glow;
    for (const lite of [false, true]) {
      const lit = near(c, lite).blocks.filter((b) => b.part === "cross" && b.lit);
      expect(lit.length).toBeGreaterThan(1);
      const middle = (Math.min(...lit.map((b) => b.u0)) + Math.max(...lit.map((b) => b.u1))) / 2;
      expect(middle).toBeCloseTo((5 / 6) * front(c.f).length, 0);
      expect(highest(lit) - Math.min(...lit.map((b) => b.y0))).toBeGreaterThan(0.7);
    }
    expect(glow[1]).toBeGreaterThan(glow[0]);
  });
});
