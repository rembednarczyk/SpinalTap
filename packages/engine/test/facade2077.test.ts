import { describe, expect, it } from "vitest";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { type PropSlot, wallOut, wallPoint } from "../src/renderer/mapcity/facade-props";
import { type FacadeFrame, type Wall, frameWallMeta, metaStorey, seedBin, trimBands } from "../src/renderer/mapcity/facade-frame";
import { designOf, isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { facade2077Boxes } from "../src/renderer/mapcity/facade2077/boxes";
import { capsuleSeed, litAtNight } from "../src/renderer/mapcity/facade2077/capsule";
import { stuccoOf } from "../src/renderer/mapcity/facade2077/family";
import type { Block } from "../src/renderer/mapcity/facade2077/front";
import { OVERHEAD, REACH, WAVE, waveAt } from "../src/renderer/mapcity/facade2077/parts";
import { type Built, planFacade2077, slotBlocked } from "../src/renderer/mapcity/facade2077/plan-near";
import { CLEAR, type Held, NO_FRONT, type Overhead, Taken, UNDER_CABLES } from "../src/renderer/mapcity/facade2077/taken";
import { COVER, TUBE_CLEAR } from "../src/renderer/mapcity/facade2077/trim";
import { upperGlass, wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { shaderGlass } from "./facade-glass-mask";
import { type FrontCase, clinicCell } from "./facade2077-fixture";

/**
 * The fronts of 2077 on the fourteen tenements round the clinic (ADR-0143, P3a), on the city as the game frames it: they
 * frame the windows the shader paints, keep off everything that hung on the walls before, over people's heads and
 * within their share of the mesh.
 */

interface Planned extends FrontCase {
  readonly built: Built;
  readonly sink: MeshSink;
}
let made: readonly Planned[] | null = null;
const planned = (): readonly Planned[] =>
  (made ??= clinicCell().fronts.map((c) => {
    const sink = new MeshSink();
    return { ...c, sink, built: planFacade2077(sink, c.f, false, clinicCell().over)! };
  }));

const fronts = (c: FrontCase): Wall[] => c.f.walls.filter((w) => isFront(c.f, w));
const each = (visit: (c: Planned, w: Wall, blocks: readonly Block[], front: number) => void): void => {
  for (const c of planned()) {
    const own = fronts(c);
    for (const [w, blocks] of c.built) visit(c, w, blocks, own.indexOf(w));
  }
};
const say = (c: FrontCase, b: Block): string => `${c.d.id} ${b.part} u ${b.u0.toFixed(2)}..${b.u1.toFixed(2)} y ${b.y0.toFixed(2)}..${b.y1.toFixed(2)} out ${b.to.toFixed(2)}`;
const triangles = (s: MeshSink): number => s.indices.length / 3;

describe("the frames round the windows (ADR-0143, P3a)", () => {
  it("frames each pane at its edge: no plaster between, nothing in its light", () => {
    let framed = 0;
    let all = 0;
    each(({ f, d }, w, blocks, front) => {
      if (front < 0) return;
      const meta = frameWallMeta(f, w) as [number, number];
      for (const g of upperGlass(f, w)) {
        all++;
        const jambs = blocks.filter((b) => b.part === "frame" && b.y0 < g.y1 && b.y1 > g.y0 && (Math.abs(b.u1 - g.u0) < 0.1 || Math.abs(b.u0 - g.u1) < 0.1));
        if (jambs.length > 0) framed++;
        for (const b of jambs) {
          const gap = b.u1 <= g.u0 + 0.05 ? g.u0 - b.u1 : b.u0 - g.u1;
          expect(gap, d.id).toBeGreaterThanOrEqual(0);
          expect(gap, d.id).toBeLessThanOrEqual(0.01);
          // Half a centimetre: the shader's own rounding of a bay stays under it.
          expect(gap, d.id).toBeCloseTo(0.005, 3);
        }
      }
      // What lies on the wall lies on plaster: no flat piece covers a painted pane.
      for (const b of blocks) {
        if (b.to > 0.3 || b.part === "capsule" || b.part === "glow" || b.part === "balcony" || b.part === "wave") continue;
        for (const [k, i] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]] as const) {
          const p = { x: b.u0 + 0.002 + (b.u1 - b.u0 - 0.004) * k, y: b.y0 + 0.002 + (b.y1 - b.y0 - 0.004) * i };
          if (p.y > f.ground) expect(shaderGlass(p, meta), say({ f, d }, b)).toBeNull();
        }
      }
    });
    expect(framed / all).toBeGreaterThan(0.8);
    // A wave's bounds are a box round a slope: its line itself runs over the panes' heads.
    for (const c of planned()) {
      if (c.d.family !== "wave") continue;
      const g = wallGrid(c.f, fronts(c)[0]!)!;
      for (const u of [0.3, 0.4, 0.5, 0.6, 0.7]) expect(waveAt(u * g.bay, g.bay, WAVE.low * g.storey, WAVE.high * g.storey)).toBeGreaterThan(0.8 * g.storey);
    }
  });
});

/** What a block runs into of what the wall held before, by their bounds alone. */
const crossed = (f: FacadeFrame, w: Wall, d: FrontCase["d"], front: number, b: Block): Held[] =>
  Taken.on(f, w, d, front < 0 ? NO_FRONT : front, clinicCell().over)
    .hits(b.u0 + CLEAR + 0.001, b.u1 - CLEAR - 0.001, b.y0 + CLEAR + 0.001, b.y1 - CLEAR - 0.001, b.to - CLEAR - 0.001, b.from)
    // The hook of a cable goes through what lies flat; the sign of a passage's gate is the shader's guess.
    .filter((h) => !(b.to <= UNDER_CABLES && (h.what === "cable" || h.what === "billboard")));

describe("the fronts keep off what was there (ADR-0143, P3a)", () => {
  it("cuts no door, neon, board, plaque, cable, billboard or house plate", () => {
    const found: string[] = [];
    const held = new Set<string>();
    each((c, w, blocks, front) => {
      for (const h of Taken.on(c.f, w, c.d, front, clinicCell().over).all) held.add(h.what);
      for (const b of blocks) if (b.part !== "cornice" && b.part !== "bracket") for (const h of crossed(c.f, w, c.d, front, b)) found.push(`${say(c, b)} in ${h.what} u ${h.u0.toFixed(2)}..${h.u1.toFixed(2)} y ${h.y0.toFixed(2)}..${h.y1.toFixed(2)}`);
    });
    expect([...held].sort()).toEqual(["banner", "billboard", "board", "cable", "clear", "door", "doorway", "fixture", "gate", "neon", "plaque"]);
    expect(found).toEqual([]);
  });

  it("stands out 12 cm at most where people walk, 95 cm over them, its balconies and bays from 2.9 m up", () => {
    let over = 0;
    let lowest = Infinity;
    each((c, _, blocks) => {
      for (const b of blocks) {
        expect(b.to, say(c, b)).toBeLessThanOrEqual(b.y0 < REACH.under ? REACH.low : REACH.high);
        if ((b.part === "balcony" || b.part === "capsule") && b.to > 0.3) {
          over++;
          lowest = Math.min(lowest, b.y0);
          expect(b.y0, say(c, b)).toBeGreaterThanOrEqual(OVERHEAD - 1e-6);
        }
      }
    });
    expect(over).toBeGreaterThan(20);
    // The lowest of them hang as low as they may: higher, the first storeys would lose theirs.
    expect(lowest).toBeLessThan(3.2);
    expect(REACH.low).toBeLessThanOrEqual(0.12);
    expect(REACH.under).toBeGreaterThanOrEqual(2.5);
    expect(REACH.high).toBeLessThanOrEqual(0.95);
    expect(OVERHEAD).toBeGreaterThanOrEqual(2.9);
  });

  it("hangs its balconies as people build them: a floor a hand thick, its brackets under it, the rail at a waist's height and more", () => {
    let seen = 0;
    each((c, _, blocks) => {
      for (const floor of blocks) {
        if (floor.part !== "balcony" || floor.to < 0.6 || floor.y1 - floor.y0 > 0.25) continue;
        // Its hold: from its brackets' feet to over the rail, kept right after the floor's own block.
        const hold = blocks[blocks.indexOf(floor) + 1]!;
        if (hold.u0 !== floor.u0 || hold.u1 !== floor.u1 || hold.from !== 0 || hold.y1 - hold.y0 < 0.5) continue;
        seen++;
        expect(floor.y1 - floor.y0, say(c, floor)).toBeGreaterThanOrEqual(0.12);
        expect(floor.y1 - floor.y0, say(c, floor)).toBeLessThanOrEqual(0.2);
        expect(floor.y0 - hold.y0, say(c, hold)).toBeGreaterThanOrEqual(0.25);
        expect(floor.y0 - hold.y0, say(c, hold)).toBeLessThanOrEqual(0.4);
        expect(hold.y1 - floor.y1, say(c, hold)).toBeGreaterThanOrEqual(0.9);
        expect(hold.y1 - floor.y1, say(c, hold)).toBeLessThanOrEqual(1.2);
      }
    });
    expect(seen).toBeGreaterThan(12);
  });

  it("covers the old bands past their top and foot, and leaves the neon tube under the eave alone", () => {
    each((c, w, blocks, front) => {
      const base = c.f.b.base;
      for (const t of trimBands(c.f)) {
        const course = t.bottom - base < c.f.ground + 0.1;
        if (course && front < 0) continue;
        const own = blocks.filter((b) => b.part === (course ? "ledge" : "cornice") && b.to > t.out);
        const [foot, top] = [Math.min(...own.map((b) => b.y0)), Math.max(...own.map((b) => b.y1))];
        expect(foot, c.d.id).toBeLessThanOrEqual(t.bottom - base - 0.02 + (t.out > 0.4 ? 0.02 : 0));
        expect(top, c.d.id).toBeGreaterThanOrEqual(t.top - base + (t.out < 0.4 && !course ? 0 : 0.02));
      }
      const eave = c.f.eave - base;
      // The tube: 9 cm thick round the eave − 0.66, 22 cm out.
      if (c.f.style.neonTrim) for (const b of blocks) if (b.y1 > eave - 0.705 && b.y0 < eave - 0.615) expect(b.to, say(c, b)).toBeLessThan(0.22);
      expect(w.length).toBeGreaterThan(0);
    });
    expect(TUBE_CLEAR).toBeLessThanOrEqual(0.58 + 1e-9);
    expect(COVER).toBeGreaterThanOrEqual(0.02);
    expect(COVER).toBeLessThanOrEqual(0.05);
  });
});

describe("the fronts' share of the mesh and the light (ADR-0143, P3a)", () => {
  it("keeps a building to 2 500 triangles and the fourteen to 15 000, room left for the crowns", () => {
    for (const c of planned()) expect(triangles(c.sink), c.d.id).toBeLessThan(2500);
    const all = planned().reduce((s, c) => s + triangles(c.sink), 0);
    expect(all).toBeLessThan(15_000);
    expect(planned().reduce((s, c) => s + c.sink.vertexCount, 0)).toBeLessThan(30_000);
    const lite = clinicCell().fronts.reduce((s, c) => {
      const sink = new MeshSink();
      planFacade2077(sink, c.f, true, clinicCell().over);
      return s + triangles(sink);
    }, 0);
    expect(lite).toBeLessThan(2500);
  });

  it("lights at most a fiftieth of a front, and its stucco stands a fifth over the plaster", () => {
    for (const c of planned()) {
      let [lit, area] = [0, 0];
      for (const w of fronts(c)) {
        area += w.length * (c.f.eave - c.f.b.base);
        for (const b of c.built.get(w)!) if (b.lit) lit += (b.u1 - b.u0) * (b.y1 - b.y0);
      }
      expect(lit / area, c.d.id).toBeLessThanOrEqual(0.02);
      const luma = (k: readonly number[]) => 0.2126 * k[0]! + 0.7152 * k[1]! + 0.0722 * k[2]!;
      expect(luma(stuccoOf(c.f.style.plaster)) / luma(hexColor(c.f.style.plaster)), c.d.id).toBeGreaterThanOrEqual(1.2);
      // Not so light that the day washes the plaster's own colour out of it.
      expect(luma(stuccoOf(c.f.style.plaster)) / luma(hexColor(c.f.style.plaster)), c.d.id).toBeLessThanOrEqual(1.5);
    }
  });
});

/** Everything a mesh holds, as text: two meshes are the same or not. */
const meshText = (s: MeshSink): string => JSON.stringify([s.positions, s.normals, s.colors, s.uvs, s.uvs2, s.indices]);

describe("the fronts in their cell (ADR-0143, P3a)", () => {
  const plan = (frames: readonly FacadeFrame[], over: Overhead | null) => {
    const sink = new MeshSink();
    const slots: PropSlot[] = [];
    planNearFrames(sink, frames, false, (s) => slots.push(s) > 0, () => [], over);
    return { sink, slots };
  };

  it("are off unless asked for, and change no building off their table", () => {
    const { frames, over } = clinicCell();
    const others = frames.filter((f) => !designOf(f));
    expect(others.length).toBeGreaterThan(15);
    expect(meshText(plan(others, over).sink)).toBe(meshText(plan(others, null).sink));
    const far = (fs: readonly FacadeFrame[], on?: boolean) => {
      const sink = new MeshSink();
      planFarSolids(sink, fs, on);
      return meshText(sink);
    };
    expect(far(others, true)).toBe(far(others));
    // The far block keeps the near one's windows: they run on past the doorways of the clinic and Neon Koi.
    expect(far(frames, true)).not.toBe(far(frames));
  });

  it("run the windows on past a doorway from the wall's start, near and far", () => {
    const c = clinicCell().fronts.find((x) => x.d.id === "w67499277")!;
    const w = fronts(c)[0]!;
    const starts = (sink: MeshSink): number[] => {
      const [mx, my] = frameWallMeta(c.f, w);
      const us: number[] = [];
      for (let i = 0; i < sink.vertexCount; i++) {
        const on = Math.abs((sink.positions[3 * i]! - w.a.x) * w.nx + (sink.positions[3 * i + 2]! - w.a.z) * w.nz) < 1e-4;
        if (on && sink.uvs2[2 * i] === mx && sink.uvs2[2 * i + 1] === my && Math.abs(sink.normals[3 * i]! - w.nx) < 1e-6 && Math.abs(sink.normals[3 * i + 2]! - w.nz) < 1e-6) {
          const u = ((sink.positions[3 * i]! - w.a.x) * (w.b.x - w.a.x) + (sink.positions[3 * i + 2]! - w.a.z) * (w.b.z - w.a.z)) / w.length;
          us.push(Math.abs(u - sink.uvs[2 * i]!));
        }
      }
      return us;
    };
    const near = starts(plan([c.f], clinicCell().over).sink);
    expect(near.length).toBeGreaterThanOrEqual(12);
    expect(Math.max(...near)).toBeLessThan(1e-3);
    expect(Math.max(...starts(plan([c.f], null).sink))).toBeGreaterThan(1);
    const far = new MeshSink();
    planFarSolids(far, [c.f], true);
    expect(Math.max(...starts(far))).toBeLessThan(1e-3);
  });

  it("push out the air conditioners, dishes and awnings they run into, and leave the others' draws as they were", () => {
    const { over } = clinicCell();
    let gone = 0;
    for (const { f, d, built } of planned()) {
      const before = plan([f], null).slots;
      const after = plan([f], over).slots;
      // The same slots in the same order, some left out.
      let i = 0;
      for (const s of after) {
        while (i < before.length && JSON.stringify(before[i]) !== JSON.stringify(s)) i++;
        expect(i, d.id).toBeLessThan(before.length);
        i++;
      }
      const kept = new Set(after.map((s) => JSON.stringify(s)));
      for (const s of before) expect(kept.has(JSON.stringify(s)), `${d.id} ${s.kind}`).toBe(!slotBlocked(f, built, s));
      gone += before.length - after.length;
    }
    expect(gone).toBeGreaterThan(10);
  });

  it("read a slot against the pieces on its own wall, by its size", () => {
    const { f, built } = planned().find((c) => c.d.id === "w67499277")!;
    const w = fronts(planned().find((c) => c.d.id === "w67499277")!)[0]!;
    const b: Block = { part: "test", u0: 5, u1: 6, y0: 4, y1: 5, from: 0, to: 0.1 };
    const only: Built = new Map([[w, [b]]]);
    const slot = (u: number, y: number, kind: PropSlot["kind"] = "ac-wall", width?: number): PropSlot => ({ kind, at: wallPoint(w, u, f.b.base + y), out: wallOut(w), ...(width ? { width } : {}) });
    // An air conditioner is up to 0.9 m wide and 0.56 m high.
    expect(slotBlocked(f, only, slot(4.6, 4.2))).toBe(true);
    expect(slotBlocked(f, only, slot(4.5, 4.2))).toBe(false);
    expect(slotBlocked(f, only, slot(5.5, 3.46))).toBe(true);
    expect(slotBlocked(f, only, slot(5.5, 3.42))).toBe(false);
    expect(slotBlocked(f, only, slot(5.5, 5.01))).toBe(false);
    expect(slotBlocked(f, only, slot(4, 4.2, "awning", 2.1))).toBe(true);
    expect(slotBlocked(f, only, slot(4, 4.2, "awning", 1.9))).toBe(false);
    expect(slotBlocked(f, only, slot(5.5, 4.2, "pipe"))).toBe(false);
    expect(slotBlocked(f, new Map([[f.walls.find((x) => x !== w)!, [b]]]), slot(5.5, 4.2))).toBe(false);
    expect(built.size).toBeGreaterThan(0);
  });

  it("read as solids in the world for the glitch scan, each block where it is on the wall", () => {
    const { f, built } = planned().find((c) => c.d.id === "w66330644")!;
    const boxes = facade2077Boxes(f, clinicCell().over);
    expect(boxes).toHaveLength([...built.values()].flat().length);
    const w = [...built.keys()].find((x) => isFront(f, x))!;
    const balcony = built.get(w)!.find((b) => b.part === "balcony" && b.to > 0.5)!;
    const at = boxes.find((b) => b.part === "balcony" && Math.abs(b.w - (balcony.u1 - balcony.u0)) < 1e-9 && b.d > 0.5)!;
    // Neon Koi's front runs from (325.8, -94) towards -x and faces +z.
    expect(at.c.x).toBeCloseTo(w.a.x - (balcony.u0 + balcony.u1) / 2, 1);
    expect(at.c.z).toBeCloseTo(w.a.z + balcony.to / 2, 1);
    expect(at.c.y - at.h / 2).toBeCloseTo(f.b.base + balcony.y0, 6);
  });
});

describe("the capsule (ADR-0143, P3a)", () => {
  it("lights its lower window at night, over the storey the shader leaves dark, off the front's axis", () => {
    const capsules = planned().filter((c) => c.d.family === "capsule");
    expect(capsules).toHaveLength(3);
    for (const c of capsules) {
      const w = fronts(c)[0]!;
      const body = c.built.get(w)!.find((b) => b.part === "capsule")!;
      expect(body, c.d.id).toBeDefined();
      expect(Math.abs((body.u0 + body.u1) / 2 - w.length / 2), c.d.id).toBeGreaterThan(0.5);
      // The body's walls carry windows of their own: their UVs start where the shader's ground floor ends.
      const s = c.sink;
      let least = Infinity;
      const metas = new Set<number>();
      for (let i = 0; i < s.vertexCount; i++) {
        const storey = metaStorey(s.uvs2[2 * i]!);
        if (storey <= 0) continue;
        least = Math.min(least, s.uvs[2 * i + 1]! - 1.25 * storey);
        metas.add(s.uvs2[2 * i + 1]!);
      }
      expect(least, c.d.id).toBeGreaterThanOrEqual(-1e-6);
      expect(metas.size).toBe(1);
      const seed = [...metas][0]! % 1;
      expect(litAtNight(seed, 0, 1), c.d.id).toBe(true);
    }
  });

  it("counts a window lit by three hundredths past the shader's thresholds, for the error of a card's sine", () => {
    // `facadeGlass`: lit where the storey's hash is over 0.22 and the window's over 1 - share.
    const f = Math.fround;
    const fract = (v: number) => v - Math.floor(v);
    const hash = (x: number, y: number) => fract(f(f(Math.sin(f(f(x * f(127.1)) + f(y * f(311.7))))) * f(43758.5453)));
    const over = Array.from({ length: 256 }, (_, k) => seedBin(k / 256)).flatMap((seed) => {
      if (!litAtNight(seed, 0, 1)) return [];
      const [share, off] = [0.34 + 0.28 * fract(seed * 7.7), f(seed * 137)];
      return [[hash(1, f(seed * 91)) - 0.22, hash(off, f(1 + off)) - (1 - share)] as const];
    });
    expect(over.length).toBeGreaterThan(15);
    const least = Math.min(...over.flat());
    expect(least).toBeGreaterThanOrEqual(0.03);
    expect(least).toBeLessThan(0.06);
  });

  it("knows the seeds a software card left dark, whose sine loses the last bit of its turn", () => {
    // Seen in the game drawn by SwiftShader (22.12): true sines light them, a card that multiplies by 1/2π does not.
    for (const seed of [0.982421875, 0.064453125, 0.076171875, 0.572265625]) expect(litAtNight(seed, 0, 1), `${seed}`).toBe(false);
  });

  it("finds a lit seed for any building", () => {
    const seeds = new Set<number>();
    for (let look = 0; look < 40; look++) {
      seeds.add(capsuleSeed(look * 7919 * 257, 1, 1));
      const wide = capsuleSeed(look * 7919 * 257, 2, 1);
      expect(litAtNight(wide, 0, 1) && litAtNight(wide, 1, 1)).toBe(true);
      const tall = capsuleSeed(look * 7919 * 257, 1, 2);
      expect(litAtNight(tall, 0, 1)).toBe(true);
      expect(litAtNight(tall, 0, 2)).toBe(false);
    }
    // Not one for all: their lights and curtains differ from building to building.
    expect(seeds.size).toBeGreaterThan(5);
  });
});
