import { describe, expect, it } from "vitest";
import { INSERT, INSERT_MARK, NET_BELT, NET_FIELD, WALL_CODE, WORN_BAYS, WORN_MARK, WORN_TOP, wallAlpha } from "../src/npr/worn-mark";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { WINDOW_RECT } from "../src/renderer/mapcity/door-slots";
import { type FacadeFrame, type Wall, metaStorey, trimMeta } from "../src/renderer/mapcity/facade-frame";
import { designOf, isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { frontColors } from "../src/renderer/mapcity/facade2077/family";
import { fieldPlan, fieldsOn } from "../src/renderer/mapcity/facade2077/fields";
import { type Block, Front, shaded } from "../src/renderer/mapcity/facade2077/front";
import { TRACKS, inserts } from "../src/renderer/mapcity/facade2077/inserts";
import { STORY } from "../src/renderer/mapcity/facade2077/story";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { wornSpots } from "../src/renderer/mapcity/facade2077/spots";
import { BARE_STATE, CENTER_STATE, wallState } from "../src/renderer/mapcity/facade2077/state";
import { Taken } from "../src/renderer/mapcity/facade2077/taken";
import { LEDGE } from "../src/renderer/mapcity/facade2077/trim";
import { wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { wornWalls } from "../src/renderer/mapcity/facade2077/worn";
import { drainpipes } from "../src/renderer/mapcity/wall-clutter";
import { MeshSink, type Rgba, hexColor } from "../src/renderer/mesh-sink";
import { type FrontCase, clinicCell } from "./facade2077-fixture";

/** The electronics let into the fronts of 2077 (ADR-0143 P3a-3) as the plan places them, and the marks that tell the shader what is a worn wall. */

const PARTS = new Set(["service", "tracks", "channel", "sensor", "lead", "belt"]);
interface Built {
  readonly c: FrontCase;
  readonly w: Wall;
  readonly blocks: readonly Block[];
  readonly own: readonly Block[];
}
let made: { sink: MeshSink; all: readonly Built[] } | null = null;
const built = (): { sink: MeshSink; all: readonly Built[] } => {
  if (made) return made;
  const { frames, fronts, over } = clinicCell();
  const { sink, built: plans } = planFronts2077(frames, false, over);
  const all = fronts.flatMap((c) => [...plans.get(c.f)!].map(([w, blocks]) => ({ c, w, blocks, own: blocks.filter((b) => PARTS.has(b.part)) })));
  return (made = { sink, all });
};
const cm = (x: number): number => Math.round(x * 100) / 100;
const mm = (x: number): number => Math.round(x * 1000) / 1000;
const meet = (a: Pick<Block, "u0" | "u1" | "y0" | "y1">, b: Pick<Block, "u0" | "u1" | "y0" | "y1">, off = 0): boolean => a.u0 - off < b.u1 && a.u1 + off > b.u0 && a.y0 - off < b.y1 && a.y1 + off > b.y0;

describe("the electronics let into the fronts", () => {
  it("stand where the accepted picture has them", () => {
    // Which, its middle along the wall, its foot and its head over the ground floor's foot.
    const rows = built().all.filter((b) => b.own.length > 0).map(({ c, own }) => `${c.d.id} ${own.filter((b) => b.part !== "lead").map((b) => `${b.part} ${cm((b.u0 + b.u1) / 2)}:${cm(b.y0)}-${cm(b.y1)}`).join(", ")}`);
    expect(rows).toEqual([
      "w67499295 service 5.68:5.64-6.04, tracks 5.73:4.49-5.64, sensor 4.26:5.51-5.64",
      "w67499280 service 16.32:7.33-7.73, tracks 16.37:6.03-7.33, sensor 4.08:6.95-7.08",
      "w67499283 service 6.18:7.2-7.6, tracks 6.23:7.6-8.9",
      "w67499274 service 1.21:5.6-6.2, sensor 6.05:5.59-5.72",
      "w67499276 service 2.54:5.64-6.04, tracks 2.59:4.49-5.64, sensor 1.27:5.51-5.64",
      "w67499277 belt 1.05:2.95-3.39, service 3.1:6.37-6.77, tracks 3.15:5.81-6.37, channel 0.25:3.76-11.92",
      "w67499278 belt 4.27:3.9-4.34, service 8.04:7.25-7.85, tracks 8.09:6.59-7.25, channel 0.25:4.71-8.08, sensor 1.34:7.56-7.69",
      "w67498732 sensor 1.28:6.95-7.08",
      "w67498732 service 3.59:6.64-7.04, tracks 3.64:6.03-6.64, sensor 1.8:6.95-7.08",
      "w67498732 service 6.5:6.64-7.04, tracks 6.55:6.03-6.64, sensor 1.63:6.95-7.08",
      "w67504364 service 4.04:8.53-9.13, sensor 14.8:8.62-8.75",
      "w66330642 service 2.86:9.87-10.27, tracks 2.91:9.23-9.87, sensor 10.01:6.95-7.08",
      "w66330644 service 13.3:7.7-8.1, tracks 13.35:6.4-7.7, channel 21.05:4.48-11.02, sensor 1.33:7.36-7.49",
      "w66330638 service 1.47:7.98-8.38, sensor 4.41:8.01-8.14",
      "w67498760 service 12:6.75-7.35, tracks 12.05:7.35-8.15",
      "r1156579 service 3.08:7.43-8.03, tracks 3.13:6.22-7.43, sensor 7.7:7.15-7.28",
    ]);
  });

  it("give every house two kinds of pieces at least", () => {
    const of = new Map<string, string[]>();
    for (const { c, own } of built().all) of.set(c.d.id, [...(of.get(c.d.id) ?? []), ...own.map((b) => b.part).filter((p) => p !== "lead")]);
    expect(of.size).toBe(14);
    for (const [id, parts] of of) expect(new Set(parts).size, id).toBeGreaterThanOrEqual(2);
  });

  it("keep off the net's fields, off the places without plaster by 40 cm, off pipes by 60 and off each other", () => {
    let n = 0;
    for (const { c, w, blocks, own } of built().all) {
      const g = wallGrid(c.f, w);
      const pane = WINDOW_RECT[c.f.style.window];
      if (!g || !pane) continue;
      const [fields, spots] = [fieldsOn(g, c.d, pane), wornSpots(c.f, w, g, pane)];
      for (const b of own) {
        const at = `${c.d.id} ${b.part}`;
        if (b.part === "service" || b.part === "channel" || b.part === "sensor") {
          // A panel's own field loses its upper motif to the tracks, and the panel is over all of it, or the scraps of its frame would show beside it.
          for (const f of fields) expect(meet(b, f), at).toBe(false);
          for (const s of spots) expect(meet(b, s, 0.4 - 1e-6), at).toBe(false);
          for (const o of blocks) if (o !== b && o.part !== "tracks" && o.part !== "cornice" && !o.lit) expect(meet(b, o, -1e-6), `${at} ${o.part}`).toBe(false);
          n++;
        }
        if (b.part === "channel") for (const p of drainpipes(c.f)) if (p.wall === w) expect(Math.abs(p.u - (b.u0 + b.u1) / 2), at).toBeGreaterThanOrEqual(0.6);
      }
    }
    expect(n).toBeGreaterThan(24);
  });

  it("lift a panel a centimetre off the head of its field where 18 cm under the cornice are left, and leave it by its field where they are not", () => {
    const [f, d] = [clinicCell().fronts.find((c) => c.d.id === "w67498732")!.f, clinicCell().fronts.find((c) => c.d.id === "w67498732")!.d];
    const w = f.walls.filter((x) => isFront(f, x)).find((x) => fieldsOn(wallGrid(f, x)!, d, WINDOW_RECT[f.style.window]!).length > 1)!;
    const g = wallGrid(f, w)!;
    const field = fieldsOn(g, d, WINDOW_RECT[f.style.window]!).find((x) => x.row === 1)!;
    /** The panel's foot over the field's head with the cornice so much higher than it is (m). */
    const over = (more: number): number => {
      const higher = { ...f, eave: f.eave + more };
      const fr = new Front(new MeshSink(), higher, w, new Taken([]));
      inserts(fr, g, d, frontColors(f, d));
      return fr.blocks.find((b) => b.part === "service")!.y0 - field.y1;
    };
    expect(over(0)).toBeCloseTo(0.01, 9);
    // Today the lifted one is 18.4 cm under the cornice.
    expect(over(-0.003)).toBeCloseTo(0.01, 9);
    expect(over(-0.01)).toBeLessThan(-0.05);
  });

  it("cost a front 60 triangles at the most and stand out 11 cm", () => {
    for (const c of clinicCell().fronts) for (const [i, w] of c.f.walls.filter((x) => isFront(c.f, x)).entries()) {
      const g = wallGrid(c.f, w);
      if (!g) continue;
      const sink = new MeshSink();
      const fr = new Front(sink, c.f, w, Taken.on(c.f, w, c.d, i, clinicCell().over));
      inserts(fr, g, c.d, frontColors(c.f, c.d));
      expect(sink.indices.length / 3, c.d.id).toBeLessThanOrEqual(60);
      for (const b of fr.blocks) expect(b.to, `${c.d.id} ${b.part}`).toBeLessThanOrEqual(0.11);
    }
  });

  it("light their middle track alone, four millimetres narrower than it is each way, no wider at its turns", () => {
    for (const { c, blocks } of built().all) {
      const runs = blocks.filter((b) => b.part === "tracks");
      if (runs.length === 0) continue;
      const lit = blocks.filter((b) => b.lit && b.to < 0.03 && runs.some((r) => b.u0 > r.u0 && b.u1 < r.u1 && b.y0 >= r.y0 - 1e-6 && b.y1 <= r.y1 + 1e-6));
      // Two straight ones and the slant in eight steps.
      expect(lit, c.d.id).toHaveLength(10);
      const straight = lit.filter((b) => Math.abs(b.u1 - b.u0 - 0.017) < 1e-6);
      expect(straight, c.d.id).toHaveLength(2);
      const [run] = runs as [Block];
      const pier = (run.u0 + run.u1) / 2 - (0.32 - 0.22) / 2;
      expect(straight.map((b) => cm((b.u0 + b.u1) / 2 - pier)).sort((a, b) => a - b)).toEqual([-0.1, 0.2]);
      for (const b of lit) expect(b.to).toBeCloseTo(0.02, 6);
      // It begins at its node's ring, 13 cm and a node's own 3.5 off the field.
      const first = straight.find((b) => (b.u0 + b.u1) / 2 > pier)!;
      expect(Math.min(first.y0 - run.y0, run.y1 - first.y1), c.d.id).toBeCloseTo(0.165, 6);
    }
  });

  it("have the sizes the shader draws them with", () => {
    expect(INSERT).toEqual({ panel: { half: 0.2, high: 0.3, out: 0.035 }, channel: { half: 0.075, out: 0.045, window: 2.4 }, sensor: { half: 0.09, high: 0.065, out: 0.11, lead: 0.012 }, tracks: { out: 0.014, line: 0.0125, apart: 0.075, least: 0.62, most: 1.3, from: 0.2, to: -0.1, at: 0.24 } });
    expect(NET_BELT).toEqual({ motif: 0.26, under: 0.3, least: 3 });
    expect(NET_FIELD.share).toBe(0.36);
  });

  it("are on no front of a phone, whose shader leaves them out: only the belts are", () => {
    const { frames, over } = clinicCell();
    const { sink } = planFronts2077(frames, true, over);
    const marks = new Set<number>();
    for (let i = 0; i < sink.vertexCount; i++) if (metaStorey(sink.uvs2[2 * i]!) === 0) marks.add(Math.floor(sink.uvs2[2 * i + 1]! / WORN_MARK));
    expect([INSERT_MARK.panel, INSERT_MARK.channel, INSERT_MARK.sensor].filter((m) => marks.has(m))).toEqual([]);
    expect(marks.has(1)).toBe(true);
  });

  it("carry their mark, their own metres and the storey a channel's flaps go by", () => {
    const { sink, all } = built();
    const kinds = new Map<number, Set<string>>();
    for (let i = 0; i < sink.vertexCount; i++) {
      const more = Math.floor(sink.uvs2[2 * i + 1]! / WORN_MARK);
      if (metaStorey(sink.uvs2[2 * i]!) > 0 || more < INSERT_MARK.panel) continue;
      const [u, v] = [sink.uvs[2 * i]!, sink.uvs[2 * i + 1]!];
      const x = u - 16 * Math.floor(u / 16) - 8;
      const set = kinds.get(more) ?? new Set();
      kinds.set(more, set.add(`${mm(Math.abs(x))}${more === INSERT_MARK.channel || more === INSERT_MARK.belt ? "" : ` ${mm(v - 40)}`}`));
    }
    const of = (k: keyof typeof INSERT_MARK) => [...(kinds.get(INSERT_MARK[k]) ?? [])].sort();
    // A panel upright and one laid across, 20 m higher in its own metres.
    expect(of("panel")).toEqual(["0.2 -0.3", "0.2 0.3", "0.3 19.8", "0.3 20.2"]);
    expect(of("channel")).toEqual(["0.075"]);
    expect(of("sensor")).toEqual(["0.09 -0.065", "0.09 0.065"]);
    expect(of("belt").length).toBeGreaterThan(1);
    // A channel's window is 2.4 m up its own metres and a metre over the ledge, where it does not go down to the street.
    const clinic = all.find((b) => b.c.d.id === "w67499277" && b.own.some((x) => x.part === "channel"))!;
    const foot = clinic.own.find((x) => x.part === "channel")!.y0;
    const vs = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => Math.floor(sink.uvs2[2 * i + 1]! / WORN_MARK) === INSERT_MARK.channel && Math.abs(sink.positions[3 * i + 1]! - clinic.c.f.b.base - foot) < 1e-3 && Math.abs(sink.uvs2[2 * i]! - 0.28) < 1e-6).map((i) => sink.uvs[2 * i + 1]!);
    expect(vs.length).toBeGreaterThan(0);
    expect(vs[0]! - 40).toBeCloseTo(2.4 - 1, 6);
  });
});

describe("the belts and the risers", () => {
  it("run over the shop fronts of the clinic and of the pharmacy beside it, whole motifs in the middle of each stretch", () => {
    const belts = built().all.flatMap(({ c, own }) => own.filter((b) => b.part === "belt").map((b) => ({ c, b })));
    expect(belts.map(({ c }) => c.d.id).sort()).toEqual(["w67499277", "w67499278"]);
    for (const { c, b } of belts) {
      expect((b.y0 + b.y1) / 2 + 0.005).toBeCloseTo(c.f.ground - 0.3, 6);
      const motifs = (b.u1 - b.u0 - 2 * (0.05 + 0.016 + 0.03)) / 0.26;
      expect(motifs).toBeCloseTo(Math.round(motifs), 6);
      expect(motifs).toBeGreaterThanOrEqual(3);
      expect(b.to).toBe(0.012);
    }
  });

  it("have the wall under a shop window in the plinth's stone, with a lighter edge 4 cm high over it", () => {
    let n = 0;
    for (const { blocks } of built().all) {
      const edges = blocks.filter((b) => b.part === "riser" && b.to === 0.1);
      for (const e of edges) {
        n++;
        expect(e.y1 - e.y0).toBeCloseTo(0.04, 6);
        expect(blocks.some((b) => b.part === "riser" && b.to === 0.085 && Math.abs(b.y1 - e.y0) < 1e-9 && b.u0 === e.u0 && b.u1 === e.u1)).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(20);
  });

  it("put a dark plate behind the glass board of the hotel, as behind the pachinko's", () => {
    const backed = built().all.filter(({ blocks }) => blocks.some((b) => b.part === "backing" && b.to < 0.1)).map(({ c }) => c.d.id);
    expect(backed.sort()).toEqual(["w66330638", "w67499274"]);
  });
});

describe("where the fields of the net are", () => {
  it("are in every storey, but in one row on the ramen's and the bank's combs, and under the third sills of an order", () => {
    const plans = Object.fromEntries(clinicCell().fronts.map(({ d }) => [d.id, `${fieldPlan(d).rows}${fieldPlan(d).under ? " under" : ""}`]));
    const of = (what: string) => Object.keys(plans).filter((id) => plans[id] === what).sort();
    expect(of("4 under")).toEqual(["w66330638", "w67499274", "w67504364"]);
    expect(of("2")).toEqual(["w67498760", "w67499283"]);
    expect(of("7")).toHaveLength(9);
  });

  it("keep off the glass of the windows between which they are", () => {
    for (const { c, w } of built().all) {
      const g = wallGrid(c.f, w);
      const pane = WINDOW_RECT[c.f.style.window];
      if (!g || !pane) continue;
      for (const f of fieldsOn(g, c.d, pane)) {
        // The pane beside it ends (1 - 0.7) of a bay before the pier's middle.
        expect(f.at * g.bay - (1 - pane[1]) * g.bay - f.u0, c.d.id).toBeLessThan(-0.2);
        expect(f.motif).toBeGreaterThanOrEqual(0.4);
        expect(f.row).toBeLessThanOrEqual(3);
      }
    }
  });
});

describe("how worn a house is", () => {
  const at = (look: number) => ({ b: { look } }) as unknown as FacadeFrame;
  it("is a half on Krakowskie, an eighth more on every second house by its own look", () => {
    expect(CENTER_STATE).toBe(0.5);
    expect([wallState(at(0)), wallState(at(32)), wallState(at(31)), wallState(at(64))]).toEqual([0.625, 0.5, 0.625, 0.625]);
    // A kept street: every second house whole, the others with a flaw.
    expect([wallState(at(0), 0), wallState(at(32), 0)]).toEqual([0, 0.25]);
    expect(BARE_STATE).toBe(0.75);
    expect(new Set(clinicCell().fronts.map(({ f }) => wallState(f)))).toEqual(new Set([0.5, 0.625, 0.75]));
    // The three that are to be read from the street: the ramen's, the clinic and the pharmacy beside it.
    expect(clinicCell().fronts.filter(({ f }) => wallState(f) === BARE_STATE).map(({ d }) => d.id).sort()).toEqual(["w67499276", "w67499277", "w67499278"]);
  });

  it("goes into the colour's alpha with the storeys of the net, clear of the characters' and of the superstructures'", () => {
    const codes = [0, 0.125, 0.5, 1, 2].flatMap((state) => [0, 2, 7].flatMap((rows) => [false, true].flatMap((under) => [false, true].flatMap((tracks) => [0, 3].map((floors) => wallAlpha({ state, rows, under, tracks, floors }))))));
    expect(new Set(codes.map((c) => c.toFixed(6))).size).toBe(codes.length);
    expect(Math.max(...codes)).toBe(0.945);
    expect(Math.min(...codes)).toBeGreaterThan(0.83 + 0.03);
    // The characters' mark reaches 0.015 round 0.97.
    expect(Math.max(...codes)).toBeLessThan(0.97 - 0.015);
    expect(codes).not.toContain(TRACKS);
    // Past their limits they stay in their own places; a code is whole steps, which a half float's card keeps apart.
    expect(wallAlpha({ state: 9, rows: 0, under: false, floors: 9 })).toBe(wallAlpha({ state: 2, rows: 0, under: false, floors: 3 }));
    expect(wallAlpha({ state: -1, rows: 0, under: false, floors: -1 })).toBe(0.945);
    expect(0.945 - wallAlpha({ state: 0.125, rows: 0, under: false, floors: 0 })).toBeCloseTo(1 / 65536, 9);
    expect(WALL_CODE).toEqual({ from: 0.945, steps: 65536, states: 32, state: 8, rows: 8 });
  });
});

describe("the marks of a worn wall", () => {
  const markOf = (s: MeshSink, i: number): number => Math.floor(s.uvs2[2 * i + 1]! / WORN_MARK);
  const near = (() => {
    let sink: MeshSink | null = null;
    return (): MeshSink => {
      if (sink) return sink;
      const { frames, over } = clinicCell();
      const plans = planFronts2077(frames, false, over);
      sink = new MeshSink(plans.sink);
      planNearFrames(sink, frames, false, () => true, () => [], plans.built);
      return sink;
    };
  })();

  it("tell on each wall of the fourteen how long it is and where its pipe runs, near and far", () => {
    const far = new MeshSink();
    planFarSolids(far, clinicCell().frames, true);
    for (const s of [near(), far]) {
      let n = 0;
      for (const { f } of clinicCell().fronts) for (const w of f.walls) {
        const g = wallGrid(f, w);
        if (!g) continue;
        const pipe = drainpipes(f).find((p) => p.wall === w);
        const want = 1 + 3 * g.bays + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
        for (let i = 0; i < s.vertexCount; i++) {
          const [x, y, z] = [s.positions[3 * i]! - w.a.x, s.positions[3 * i + 1]!, s.positions[3 * i + 2]! - w.a.z];
          const u = (x * (w.b.x - w.a.x) + z * (w.b.z - w.a.z)) / w.length;
          if (Math.abs(x * w.nx + z * w.nz) > 1e-4 || u < -1e-4 || u > w.length + 1e-4 || y < f.b.base - 3 || y > f.eave) continue;
          if (s.normals[3 * i]! * w.nx + s.normals[3 * i + 2]! * w.nz < 0.999 || metaStorey(s.uvs2[2 * i]!) <= 0 || s.uvs2[2 * i + 1]! >= WORN_TOP) continue;
          // A window kept lit and a bay have their own paint.
          if (!hexColor(f.style.plaster).slice(0, 3).every((c, k) => Math.abs(c - s.colors[4 * i + k]!) < 0.004)) continue;
          expect(markOf(s, i), `${f.b.look} ${w.length.toFixed(1)}`).toBe(want);
          const { rows, under } = fieldPlan(designOf(f)!);
          const floors = Math.max(0, ...f.walls.map((v) => wallGrid(f, v)?.rows ?? 0));
          expect(s.colors[4 * i + 3]).toBe(wallAlpha({ state: wallState(f), rows, under, floors }));
          n++;
        }
      }
      expect(n).toBeGreaterThan(100);
    }
  });

  it("tell on each stretch with tracks how long its wall is and where its pipe runs, or its field and its tracks were not drawn", () => {
    const { sink, all } = built();
    let n = 0;
    for (const { c: { f, d }, w, blocks } of all) {
      const g = wallGrid(f, w);
      if (!g) continue;
      const pipe = drainpipes(f).find((p) => p.wall === w);
      const want = 1 + 3 * g.bays + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
      // The clinic's come out of a whole field (`STORY`).
      const code = wallAlpha({ state: wallState(f), ...fieldPlan(d), floors: Math.max(0, ...f.walls.map((v) => wallGrid(f, v)?.rows ?? 0)), tracks: true, ...(STORY[d.id]?.goat ? { under: true } : {}) });
      const runs = blocks.filter((b) => b.part === "tracks").length;
      const marks: number[] = [];
      for (let i = 0; i < sink.vertexCount; i++) {
        const [x, z] = [sink.positions[3 * i]! - w.a.x, sink.positions[3 * i + 2]! - w.a.z];
        const u = (x * (w.b.x - w.a.x) + z * (w.b.z - w.a.z)) / w.length;
        // A stretch lies 14 mm before its wall.
        if (sink.colors[4 * i + 3] !== code || Math.abs(x * w.nx + z * w.nz - INSERT.tracks.out) > 1e-4 || u < 0 || u > w.length) continue;
        if (sink.normals[3 * i]! * w.nx + sink.normals[3 * i + 2]! * w.nz > 0.999) marks.push(markOf(sink, i));
      }
      expect(marks, d.id).toEqual(Array.from({ length: 4 * runs }, () => want));
      n += runs;
    }
    expect(n).toBe(12);
  });

  it("are on the stucco of the built front as on its walls, near and far, and tell a stretch of the wall with tracks", () => {
    const { sink } = built();
    // Until `wornWalls` has turned it into the wall's code, a stretch with tracks is a wall to the rest: no character, no pane of a superstructure.
    expect(TRACKS).toBeGreaterThan(0.83 + 0.015);
    expect(TRACKS).toBeLessThan(0.97 - 0.015);
    const count = (s: MeshSink, marks: readonly number[]) => Array.from({ length: s.vertexCount }, (_, i) => i).filter((i) => metaStorey(s.uvs2[2 * i]!) === 0 && marks.includes(markOf(s, i))).length;
    expect(count(sink, [1, 2])).toBeGreaterThan(1000);
    // Every stucco of a far front, not its walls' own trims alone.
    let stucco = 0;
    for (const { f, d } of clinicCell().fronts) {
      const one = new MeshSink();
      planFarSolids(one, [f], true);
      const paint = frontColors(f, d).stucco;
      for (let i = 0; i < one.vertexCount; i++) {
        if (metaStorey(one.uvs2[2 * i]!) !== 0 || !paint.every((c, k) => Math.abs(c - one.colors[4 * i + k]!) < 0.001)) continue;
        expect(markOf(one, i), d.id).toBe(d.overlit ? 2 : 1);
        stucco++;
      }
    }
    expect(stucco).toBeGreaterThan(100);
    const alphas = Array.from({ length: sink.vertexCount }, (_, i) => sink.colors[4 * i + 3]!);
    expect(alphas).not.toContain(TRACKS);
    const codes = new Set(clinicCell().fronts.map(({ f, d }) => wallAlpha({ state: wallState(f), ...fieldPlan(d), floors: Math.max(0, ...f.walls.map((v) => wallGrid(f, v)?.rows ?? 0)), tracks: true, ...(STORY[d.id]?.goat ? { under: true } : {}) })));
    const runs = built().all.flatMap((b) => b.blocks.filter((x) => x.part === "tracks")).length;
    expect(runs).toBeGreaterThan(8);
    expect(alphas.filter((a) => codes.has(a))).toHaveLength(4 * runs);
  });

  it("off the table are the city's own alone, none on a monument, and none without the fronts", () => {
    const { frames } = clinicCell();
    const others = frames.filter((f) => !designOf(f));
    const [sink, far, plain] = [new MeshSink(), new MeshSink(), new MeshSink()];
    planNearFrames(sink, others, false, () => true, () => [], new Map());
    planFarSolids(far, others, true);
    planFarSolids(plain, frames, false);
    for (const s of [sink, far, plain]) {
      expect(s.vertexCount).toBeGreaterThan(500);
      for (let i = 0; i < s.vertexCount; i++) if (s === plain || !(s.colors[4 * i + 3]! > 0.9865 && s.colors[4 * i + 3]! < 0.9995)) expect(s.uvs2[2 * i + 1]!).toBeLessThan(WORN_MARK);
    }
    // The city's own: near and far alike, with the ends of the pipes near alone, where they are drawn; and no house of the table gets any.
    const ends = (t: MeshSink) => Array.from({ length: t.vertexCount }, (_, i) => i).filter((i) => t.colors[4 * i + 3]! > 0.9865 && t.colors[4 * i + 3]! < 0.9995).map((i) => Math.floor(t.uvs2[2 * i + 1]! / WORN_MARK) % 3);
    const [lite, off, own] = [new MeshSink(), new MeshSink(), new MeshSink()];
    planNearFrames(lite, others, true, () => true, () => [], new Map());
    planNearFrames(off, others, false, () => true, () => [], null);
    planFarSolids(own, frames.filter((f) => designOf(f)), true);
    for (const t of [sink, far, lite]) expect(ends(t).length).toBeGreaterThan(50);
    expect([sink, far, lite].map((t) => ends(t).some((c) => c !== 1))).toEqual([true, false, false]);
    expect([off, plain, own].map((t) => ends(t).length)).toEqual([0, 0, 0]);
    const before = [...sink.uvs2];
    wornWalls(sink, 0, others[0]!);
    expect(sink.uvs2).toEqual(before);
  });

  /** A face of a paint and a surface on a house's first wall, or low by the street: what mark it gets. */
  const marked = (id: string, paint: (c: ReturnType<typeof frontColors>, f: FacadeFrame) => Rgba, o: { y?: number; off?: number; storey?: number; y1?: number } = {}): number => {
    const { d, f } = clinicCell().fronts.find((c) => c.d.id === id)!;
    const w = f.walls.filter((x) => isFront(f, x)).reduce((a, b) => (b.length > a.length ? b : a));
    const s = new MeshSink();
    const [y0, y1] = [o.y ?? 0.2, o.y1 ?? (o.y ?? 0.2) + 0.5];
    const [m0, m1] = trimMeta(f.style.seed);
    const out = o.off ?? 0;
    const corner = (k: number, y: number) => {
      s.positions.push(w.a.x + (w.b.x - w.a.x) * k + w.nx * out, f.b.base + y, w.a.z + (w.b.z - w.a.z) * k + w.nz * out);
      s.normals.push(w.nx, 0, w.nz);
      s.colors.push(...paint(frontColors(f, d), f));
      s.uvs.push(w.length * k, y);
      s.uvs2.push(o.storey ? o.storey * 10 + 0.3 : m0, m1);
    };
    corner(0.4, y0); corner(0.6, y0); corner(0.6, y1); corner(0.4, y1);
    s.indices.push(0, 1, 2, 0, 2, 3);
    wornWalls(s, 0, f);
    return markOf(s, 2);
  };

  it("know the stucco, the stone and their shades by the paint, a stucco under its plaster, the plinth and the metal under a window", () => {
    const [KOI, PACHINKO] = ["w66330644", "w67499274"];
    expect(marked(KOI, (c) => c.stucco)).toBe(1);
    expect(marked(KOI, (c) => shaded(c.stone))).toBe(1);
    expect(marked(PACHINKO, (c) => c.stucco)).toBe(2);
    expect(marked(KOI, (_, f) => hexColor(f.style.trim))).toBe(1);
    expect(marked(KOI, (_, f) => hexColor(f.style.plinth))).toBe(3);
    expect(marked(KOI, (c) => c.metal)).toBe(4);
    // A metal over the window's foot is no riser, nor a face that reaches from the ground past it.
    expect([marked(KOI, (c) => c.metal, { y: 0.5, y1: 1.05 }), marked(KOI, (c) => c.metal, { y: 0.5, y1: 1.15 }), marked(KOI, (c) => c.metal, { y: 0, y1: 2.5 })]).toEqual([4, 0, 0]);
    // By the paint to four thousandths.
    const by = (d: number) => marked(KOI, (c) => [c.stucco[0] + d, c.stucco[1], c.stucco[2], c.stucco[3]]);
    expect([by(0.003), by(0.006)]).toEqual([1, 0]);
  });

  it("tell a wall's length on its own plane alone, to three centimetres", () => {
    const wall = (off: number) => marked("w66330644", (_, f) => hexColor(f.style.plaster), { storey: 3.4, off });
    const long = 1 + 3 * 8 + 1;
    expect([wall(0), wall(0.025), wall(0.035)]).toEqual([long, long, 1]);
    // The longest mark still leaves the panes of the superstructures theirs.
    expect((1 + 3 * WORN_BAYS + 2 + 1) * WORN_MARK).toBeLessThanOrEqual(WORN_TOP);
    expect((1 + 3 * (WORN_BAYS + 1) + 2 + 1) * WORN_MARK).toBeGreaterThan(WORN_TOP);
  });

  it("leave the ledge its height over the ground floor, which the channels start from", () => {
    for (const { c, own } of built().all) for (const b of own) if (b.part === "channel" && b.y0 > 1) expect(b.y0).toBeCloseTo(c.f.ground + LEDGE.top + 0.035, 6);
  });
});
