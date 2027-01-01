import { DOOR_PANES } from "../src/npr/door-panes";
import { WORN_MARK } from "../src/npr/worn-mark";
import { describe, expect, it } from "vitest";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { type PropSlot, wallOut, wallPoint } from "../src/renderer/mapcity/facade-props";
import { type FacadeFrame, type Wall, frameWallMeta, metaStorey, seedBin, trimBands } from "../src/renderer/mapcity/facade-frame";
import { designOf, isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { PORTAL_REACH } from "../src/renderer/mapcity/facade2077/portal";
import { facade2077Boxes } from "../src/renderer/mapcity/facade2077/boxes";
import { capsuleSeed, litAtNight } from "../src/renderer/mapcity/facade2077/capsule";
import { doorwaysOn } from "../src/renderer/mapcity/facade-plan";
import { groundGlass } from "../src/renderer/mapcity/door-slots";
import { TRACKS } from "../src/renderer/mapcity/facade2077/inserts";
import { SHEET, groundFloor } from "../src/renderer/mapcity/facade2077/openings";
import { frontColors, stuccoOf } from "../src/renderer/mapcity/facade2077/family";
import { type Block, Front } from "../src/renderer/mapcity/facade2077/front";
import { FRAME_GAP, OVERHEAD, REACH, cornerPilaster } from "../src/renderer/mapcity/facade2077/parts";
import { type Built, planFacade2077, planFronts2077, slotBlocked } from "../src/renderer/mapcity/facade2077/plan-near";
import { CLEAR, type Held, NO_FRONT, type Overhead, Taken, UNDER_CABLES } from "../src/renderer/mapcity/facade2077/taken";
import { COVER, LEAST_RUN, LEDGE, TUBE_CLEAR, ledgeRuns } from "../src/renderer/mapcity/facade2077/trim";
import { upperGlass } from "../src/renderer/mapcity/facade2077/window-grid";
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
/** What a crown over the eave is made of (`crown.ts`): one piece of iron or stucco grows out of another. */
const CROWN = new Set(["arcade", "arch-light", "ball", "coping", "cresting", "cross", "crown-block", "crown-curb", "crown-net", "crown-panel", "crown-plate", "crown-post", "crown-rail", "crown-rib", "ember", "fan", "gable", "herbs", "leaf", "line", "mast", "pedestal-top", "rim", "roof-sheet", "rust", "tank", "turbine", "vase"]);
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
        // What stands over the eave, and the pane kept lit, which is one of them; a shop door stands before its pane.
        if (b.y0 > f.eave - f.b.base || b.part === "pane" || b.part === "door-glass") continue;
        if (b.to > 0.3 || b.part === "capsule" || b.part === "glow" || b.part === "balcony" || b.part === "guard") continue;
        for (const [k, i] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]] as const) {
          const p = { x: b.u0 + 0.002 + (b.u1 - b.u0 - 0.004) * k, y: b.y0 + 0.002 + (b.y1 - b.y0 - 0.004) * i };
          // A doorway's portal alone lies on panes, on those the doorway cuts, and the net's frieze on its head; a cartouche on the plate over those panes.
          if (p.y > f.ground || !((b.part === "portal" || b.part === "transom" || b.part === "frieze" || (b.part === "crest" && blocks.some((t) => t.part === "transom" && t.u0 <= b.u0 && t.u1 >= b.u1))) && doorwaysOn(w, f.b.doorways ?? []).length > 0)) expect(shaderGlass(p, meta), say({ f, d }, b)).toBeNull();
        }
      }
    });
    expect(framed / all).toBeGreaterThan(0.8);
  });

  it("frames the ground floor's panes as near: a jamb within a centimetre of the glass, none on it", () => {
    let jambs = 0;
    each(({ f, d }, w, blocks, front) => {
      if (front < 0) return;
      for (const g of groundGlass(f, w)) {
        if (g.u0 > w.length - 0.1) continue;
        // Beside the pane: what ends or begins within the widest gap a jamb could leave.
        for (const b of blocks) {
          if (b.part !== "shop-frame" || b.y1 - b.y0 < 0.5 || b.y0 > g.y1 || b.y1 < g.y0) continue;
          const gap = Math.abs(b.u1 - g.u0) < 0.06 ? g.u0 - b.u1 : Math.abs(b.u0 - g.u1) < 0.06 ? b.u0 - g.u1 : null;
          if (gap === null) continue;
          jambs++;
          expect(gap, say({ f, d }, b)).toBeCloseTo(FRAME_GAP, 6);
        }
        for (const b of blocks) if (b.part === "shop-frame" && b.u1 - b.u0 > 0.5 && b.u0 < g.u1 && b.u1 > g.u0) expect(b.y0 - g.y1, say({ f, d }, b)).toBeCloseTo(FRAME_GAP, 6);
      }
    });
    expect(jambs).toBeGreaterThan(40);
    expect(FRAME_GAP).toBeGreaterThanOrEqual(0);
    expect(FRAME_GAP).toBeLessThanOrEqual(0.01);
  });
});

/** What a block runs into of what the wall held before, by their bounds alone. */
const crossed = (f: FacadeFrame, w: Wall, d: FrontCase["d"], front: number, b: Block): Held[] =>
  Taken.on(f, w, d, front < 0 ? NO_FRONT : front, clinicCell().over)
    .hits(b.u0 + CLEAR + 0.001, b.u1 - CLEAR - 0.001, b.y0 + CLEAR + 0.001, b.y1 - CLEAR - 0.001, b.to - CLEAR - 0.001, b.from)
    // The hook of a cable goes through what lies flat; the sign of a passage's gate is the shader's guess.
    .filter((h) => !(b.to <= UNDER_CABLES && (h.what === "cable" || h.what === "billboard")));

describe("the fronts keep off what was there (ADR-0143, P3a)", () => {
  it("cuts no door, neon, board, plaque, pipe, cable, billboard or house plate", () => {
    const found: string[] = [];
    const held = new Set<string>();
    const eaves = new Set<string>();
    each((c, w, blocks, front) => {
      for (const h of Taken.on(c.f, w, c.d, front, clinicCell().over).all) held.add(h.what);
      for (const b of blocks) {
        for (const h of crossed(c.f, w, c.d, front, b)) {
          // A plate lies on the wall behind a neon's and a board's, which hang 6 and 10 cm off it.
          if ((b.part === "transom" || b.part === "backing" || b.part === "pane") && (h.what === "neon" || h.what === "board" || h.what === "doorway")) continue;
          // The room behind a shop door's glass is drawn on the door itself.
          if (b.part === "door-glass" && h.what === "door") continue;
          // The cornices run past a drainpipe, as the old ones do; the ledge under the clinic's hologram.
          if ((b.part === "cornice" || b.part === "ledge") && h.what === "pipe") continue;
          // A cable tied at the eave goes through the cornice there, as through the old one.
          if (b.part === "cornice" && (h.what === "cable" || h.what === "billboard")) {
            eaves.add(c.d.id);
            continue;
          }
          found.push(`${say(c, b)} in ${h.what} u ${h.u0.toFixed(2)}..${h.u1.toFixed(2)} y ${h.y0.toFixed(2)}..${h.y1.toFixed(2)}`);
        }
      }
    });
    expect([...held].sort()).toEqual(["banner", "billboard", "board", "cable", "clear", "door", "doorway", "fixture", "gate", "neon", "pipe", "plaque"]);
    expect(found).toEqual([]);
    expect([...eaves].sort()).toEqual(["w67499276", "w67499295"]);
  });

  it("run through each other nowhere but where one stands on the other", () => {
    /** Pairs that touch as built: a balcony's and an awning's bounds are mostly air, and the rest are one piece on another. */
    const joined = new Set([
      ...["frame", "sill", "glow", "ledge"].map((p) => `balcony+${p}`), "awning+shop-frame", "bracket+cornice", "bracket+ledge", "bracket+glow",
      "canopy+glow", "capsule+glow", "flue+glow", "glow+tank", "conduit+junction", "conduit+ledge", "fin+riser", "cornice+pilaster", "fin+glow", "canopy+shop-frame", "frame+key", "console+frame", "pilaster+volute", "frieze+portal", "crest+transom", "beam+gable", "beam+crest", "beam+frieze", "beam+ledge", "beam+portal", "crest+gable", "crest+ledge", "gable+ledge", "cable+gable", "console+guard", "arch+console", "console+shop-frame", "portal+transom", "balcony+hood", "backing+shop-frame",
    ].map((p) => p.split("+").sort().join("+")));
    const found: string[] = [];
    const deep = (a: Block, b: Block): boolean =>
      Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) > 0.02 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.02 && Math.min(a.to, b.to) - Math.max(a.from, b.from) > 0.015;
    each((c, _, blocks) => {
      for (const [i, a] of blocks.entries()) for (const b of blocks.slice(i + 1)) if (a.part !== b.part && !(CROWN.has(a.part) && CROWN.has(b.part)) && !joined.has([a.part, b.part].sort().join("+")) && deep(a, b)) found.push(`${say(c, a)} / ${say(c, b)}`);
    });
    expect(found).toEqual([]);
  });

  it("puts every post and bracket on a ledge, and no stump of a ledge beside a neon", () => {
    let [posts, brackets] = [0, 0];
    each((c, w, blocks) => {
      const slabs = blocks.filter((b) => b.part === "ledge" && b.to > 0.3);
      for (const s of slabs) if (s.u1 - s.u0 < w.length - 1e-6) expect(s.u1 - s.u0, say(c, s)).toBeGreaterThanOrEqual(1.3);
      const by = (b: Block, y: number) => slabs.some((s) => s.u0 <= b.u0 + 1e-6 && s.u1 >= b.u1 - 1e-6 && Math.abs((y > c.f.ground + 0.1 ? s.y1 : s.y0) - y) < 0.15);
      for (const b of blocks) {
        if (b.part === "post") {
          posts++;
          expect(by(b, b.to > 0 && b.y0 < c.f.ground + 0.3 ? b.y0 : c.f.ground + 0.25), say(c, b)).toBe(true);
        }
        if (b.part === "bracket" && b.y1 < c.f.ground + 0.15) {
          brackets++;
          expect(by(b, c.f.ground), say(c, b)).toBe(true);
        }
      }
    });
    expect(posts).toBeGreaterThan(10);
    expect(brackets).toBeGreaterThan(8);
    expect(LEAST_RUN).toBe(1.3);
  });

  it("breaks the ledge off at a neon, and leaves out what is left of it under 1.3 m", () => {
    const { f, d } = clinicCell().fronts.find((x) => x.d.id === "w67499277")!;
    const w = fronts({ f, d })[0]!;
    const runsBy = (left: number) => ledgeRuns(new Front(new MeshSink(), f, w, new Taken([{ what: "neon", u0: left, u1: 5, y0: f.ground - 0.5, y1: f.ground + 0.5, from: 0, to: 0.12 }])));
    expect(runsBy(1.25)).toEqual([[5, w.length]]);
    expect(runsBy(1.35)).toEqual([[0, 1.35], [5, w.length]]);
  });

  it("keeps the pilasters, plinths and frames beside a drainpipe", () => {
    let pipes = 0;
    each((c, w, blocks, front) => {
      for (const h of Taken.on(c.f, w, c.d, front, clinicCell().over).all) {
        if (h.what !== "pipe") continue;
        pipes++;
        const u = (h.u0 + h.u1) / 2;
        expect(Math.min(u, w.length - u)).toBeCloseTo(0.25, 6);
        for (const b of blocks) if (!["cornice", "ledge"].includes(b.part) && b.to > 0.06 && b.y0 < h.y1) expect(b.u1 <= u - 0.06 || b.u0 >= u + 0.06, say(c, b)).toBe(true);
      }
    });
    // On the grand order of Hotel Vanilla too, whose first pilaster would stand in it.
    expect(pipes).toBeGreaterThan(6);
    const vanilla = planned().find((c) => c.d.id === "w66330638")!;
    const first = vanilla.built.get(fronts(vanilla)[0]!)!.filter((b) => b.part === "pilaster").reduce((u, b) => Math.min(u, b.u0), Infinity);
    expect(first).toBeGreaterThan(0.31);
    expect(first).toBeLessThan(0.5);
  });

  it("stands a corner pilaster beside a drainpipe at either end of the wall", () => {
    const at = (end: "a" | "b", pipes: readonly number[]) => cornerPilaster(end, 10, 0.25, pipes).map((u) => +u.toFixed(3));
    // Flush with the corner, both ends the same way round.
    expect(at("a", [])).toEqual([0.06, 0.56]);
    expect(at("b", [])).toEqual([9.44, 9.94]);
    // The pipe is 12 cm thick round a quarter of a metre from the end: the pilaster clears it, at its own end alone.
    expect(at("a", [0.25])[0]).toBeGreaterThan(0.31 + CLEAR);
    expect(at("b", [9.75])[1]).toBeLessThan(9.69 - CLEAR);
    expect(at("a", [0.25])[0]).toBeLessThan(0.5);
    expect(at("b", [9.75])[1]).toBeGreaterThan(9.5);
    expect(at("a", [9.75])).toEqual(at("a", []));
    expect(at("b", [0.25])).toEqual(at("b", []));
    // A pipe counts for the corner up to a metre from it.
    expect(at("b", [9.05])).toEqual(at("b", [9.75]));
    expect(at("b", [8.95])).toEqual(at("b", []));
  });

  it("hangs a door's canopy over people's heads, however low the door", () => {
    const { f, d } = clinicCell().fronts.find((x) => x.d.id === "w67499276")!;
    const w = fronts({ f, d })[0]!;
    const canopies = (height: number): Block[] => {
      const fr = new Front(new MeshSink(), f, w, new Taken([]));
      groundFloor(fr, d, w.bay, frontColors(f, d), hexColor("#8e2f3c"), [{ u: 4, width: 1.2, height, foot: 0 }]);
      return fr.blocks.filter((b) => b.part === "canopy");
    };
    // Over a door of 2 m, whose top alone would bring it down to 2.3 m, and over a high one a hand over its top.
    for (const height of [2, 2.5]) {
      const own = canopies(height);
      expect(own.length, `${height}`).toBeGreaterThan(0);
      expect(Math.min(...own.map((b) => b.y0)), `${height}`).toBeGreaterThanOrEqual(Math.max(REACH.under, height));
      expect(Math.min(...own.map((b) => b.y0)), `${height}`).toBeLessThan(Math.max(REACH.under, height) + 0.25);
    }
  });

  it("gives each doorway of the game a portal of two jambs, and covers what its cut left of the panes over it", () => {
    let doorways = 0;
    each((c, w, blocks, front) => {
      if (front < 0) return;
      for (const o of doorwaysOn(w, c.f.b.doorways ?? [])) {
        doorways++;
        const [u0, u1, top] = [o.u0 - 0.14, o.u1 + 0.14, o.top - c.f.b.base + 0.14];
        const jambs = blocks.filter((b) => b.part === "portal" && b.y1 - b.y0 > 1.5 && (Math.abs(b.u1 - u0) < 1e-6 || Math.abs(b.u0 - u1) < 1e-6));
        expect(jambs, c.d.id).toHaveLength(2);
        for (const b of jambs) {
          expect(b.u1 - b.u0).toBeGreaterThanOrEqual(0.12);
          expect(b.u1 - b.u0).toBeLessThanOrEqual(0.16);
          expect(b.y0 + c.f.b.base).toBeLessThan(c.f.b.foot);
        }
        const plates = blocks.filter((b) => (b.part === "portal" || b.part === "transom") && b.u0 <= u0 && b.u1 >= u1);
        const meta = frameWallMeta(c.f, w) as [number, number];
        for (let y = top + 0.01; y < c.f.ground; y += 0.01) {
          if (shaderGlass({ x: (u0 + u1) / 2, y }, meta) || shaderGlass({ x: u0 + 0.05, y }, meta) || shaderGlass({ x: u1 - 0.05, y }, meta)) expect(plates.some((b) => b.y0 <= y && b.y1 >= y), `${c.d.id} ${y.toFixed(2)}`).toBe(true);
        }
      }
    });
    expect(doorways).toBe(2);
  });

  it("keeps the lace's rhythm: a balcony or a window's guard on every other bay at least", () => {
    let seen = 0;
    each((c, w, blocks, front) => {
      if (front < 0 || c.d.family !== "lace" || w.length < 6) return;
      seen++;
      const glass = upperGlass(c.f, w);
      const bays = Math.max(...glass.map((g) => g.bay)) + 1;
      const hung = glass.filter((g) => blocks.some((b) => (b.part === "balcony" || b.part === "guard") && b.u0 <= g.u0 && b.u1 >= g.u1 && b.y0 < g.y0 && b.y1 > g.y0 + 0.3));
      expect(new Set(hung.map((g) => g.bay)).size, c.d.id).toBeGreaterThanOrEqual(bays / 2);
    });
    expect(seen).toBe(4);
  });

  it("runs a phone's rail along the whole balcony, as high over its floor as a hand reaches", () => {
    let seen = 0;
    for (const c of clinicCell().fronts) {
      const built = planFacade2077(new MeshSink(), c.f, true, clinicCell().over)!;
      for (const blocks of built.values()) {
        const parts = blocks.filter((b) => b.part === "balcony");
        for (const slab of parts.filter((b) => b.from === 0 && b.y1 - b.y0 < 0.2)) {
          seen++;
          const rail = parts.filter((b) => b.from > 0.2 && b.to < slab.to && b.u0 === slab.u0 && b.u1 === slab.u1 && b.y0 - slab.y1 > 0.8 && b.y1 - slab.y1 < 1.05);
          expect(rail, c.d.id).toHaveLength(1);
          expect(rail[0]!.y1 - rail[0]!.y0, c.d.id).toBeCloseTo(0.1, 6);
        }
      }
    }
    expect(seen).toBeGreaterThan(5);
  });

  it("hangs no radiator beside a balcony, where it read as the end of its rail", () => {
    let radiators = 0;
    each((c, _, blocks) => {
      if (c.d.family !== "comb") return;
      const balconies = blocks.filter((b) => b.part === "balcony");
      for (const r of blocks.filter((b) => b.part === "fin" && b.y0 > c.f.ground + 0.5 && b.y1 < c.f.ground + 4 && b.to === 0.14)) {
        radiators++;
        for (const b of balconies) if (b.y0 < r.y1 && b.y1 > r.y0) expect(Math.max(b.u0 - r.u1, r.u0 - b.u1), say(c, r)).toBeGreaterThanOrEqual(1);
      }
    });
    expect(radiators).toBeGreaterThan(1);
  });

  it("makes the small pieces of a size that holds still from across the street and reads as what it is", () => {
    const all = planned().flatMap((c) => [...c.built.values()].flat().map((b) => ({ c, b })));
    for (const { c, b } of all.filter((x) => x.b.part === "fin" && x.b.y1 - x.b.y0 > 0.1)) {
      expect(b.u1 - b.u0, say(c, b)).toBeGreaterThanOrEqual(0.08);
      if (b.to !== 0.14) expect(b.u1 - b.u0, say(c, b)).toBeLessThanOrEqual(0.12);
    }
    // A post with its spike: from a knee's height to a child's.
    const posts = all.filter((x) => x.b.part === "post").map((x) => x.b);
    for (let i = 0; i < posts.length; i += 2) {
      expect(posts[i + 1]!.y1 - posts[i]!.y0).toBeGreaterThanOrEqual(0.5);
      expect(posts[i + 1]!.y1 - posts[i]!.y0).toBeLessThanOrEqual(0.8);
    }
    // The lace's second try is still a balcony: a forearm deep at least, and one hangs there.
    const depths = planned().filter((c) => c.d.family === "lace").flatMap((c) => [...c.built.values()].flat()).filter((b) => b.part === "balcony" && b.y1 - b.y0 > 1).map((b) => b.to);
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(0.4);
    expect(Math.min(...depths)).toBeLessThanOrEqual(0.6);
    // No scrap of a plate over the shop windows, and one over the long ones.
    const sheets = all.filter((x) => x.b.part === "sheet").map((x) => x.b.u1 - x.b.u0);
    expect(Math.min(...sheets)).toBeGreaterThanOrEqual(1.5);
    expect(SHEET).toBeGreaterThanOrEqual(1.3);
    expect(SHEET).toBeLessThanOrEqual(2);
  });

  it("draws nothing inside a capsule", () => {
    for (const c of planned()) {
      if (c.d.family !== "capsule") continue;
      for (const [, blocks] of c.built) {
        const body = blocks.find((b) => b.part === "capsule");
        if (body) for (const b of blocks) if (!["capsule", "glow"].includes(b.part)) expect(b.u1 <= body.u0 || b.u0 >= body.u1 || b.y1 <= body.y0 || b.y0 >= body.y1, say(c, b)).toBe(true);
      }
    }
    expect(CLEAR).toBeGreaterThanOrEqual(0.04);
    expect(CLEAR).toBeLessThanOrEqual(0.1);
  });

  it("puts the ornament of the strip over the shops over two windows at least, or over none", () => {
    each((c, _, blocks) => {
      const count = (part: string) => blocks.filter((b) => b.part === part).length;
      expect(count("arch"), c.d.id).not.toBe(1);
      expect(count("panel"), c.d.id).not.toBe(1);
    });
    expect(planned().flatMap((c) => [...c.built.values()].flat()).filter((b) => b.part === "arch").length).toBeGreaterThan(1);
  });

  it("stands out 12 cm at most where people walk, 95 cm over them, its balconies and bays from 2.9 m up", () => {
    let over = 0;
    let lowest = Infinity;
    each((c, _, blocks) => {
      for (const b of blocks) {
        // The clinic's turned columns alone stand farther out, on both sides of its door (ADR-0143 P3a-3 c).
        const low = b.part === "portal" && c.d.id === "w67499277" ? PORTAL_REACH : REACH.low;
        expect(b.to, say(c, b)).toBeLessThanOrEqual(b.y0 < REACH.under ? low : REACH.high);
        if ((b.part === "balcony" || b.part === "capsule") && b.to > 0.3) {
          over++;
          lowest = Math.min(lowest, b.y0);
          expect(b.y0, say(c, b)).toBeGreaterThanOrEqual(OVERHEAD - 1e-6);
        }
      }
    });
    expect(over).toBeGreaterThan(20);
    // The lowest of them, the bay of w67499295, comes down to a centimetre over the ledge: higher, the first storeys would lose theirs.
    const low = clinicCell().fronts.find((x) => x.d.id === "w67499295")!.f;
    expect(lowest).toBeCloseTo(low.ground + LEDGE.top + 0.01, 6);
    expect(REACH.low).toBeLessThanOrEqual(0.12);
    expect(PORTAL_REACH).toBeLessThanOrEqual(0.3);
    expect(REACH.under).toBeGreaterThanOrEqual(2.5);
    expect(REACH.high).toBeLessThanOrEqual(0.95);
    expect(OVERHEAD).toBeGreaterThanOrEqual(2.9);
    expect(OVERHEAD).toBeLessThanOrEqual(3.1);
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
      // The ramen's flue goes up a step before it.
      if (c.f.style.neonTrim) for (const b of blocks) if (b.part !== "flue" && b.y1 > eave - 0.705 && b.y0 < eave - 0.615) expect(b.to, say(c, b)).toBeLessThan(0.22);
      expect(w.length).toBeGreaterThan(0);
    });
    expect(TUBE_CLEAR).toBeLessThanOrEqual(0.58 + 1e-9);
    expect(COVER).toBeGreaterThanOrEqual(0.02);
    expect(COVER).toBeLessThanOrEqual(0.05);
  });
});

describe("the fronts' share of the mesh and the light (ADR-0143, P3a)", () => {
  it("keeps a building to 2 990 triangles, the fourteen to 22 500 and 43 500 vertices, the phone's to 3 200", () => {
    for (const c of planned()) expect(triangles(c.sink), c.d.id).toBeLessThan(2990);
    const all = planned().reduce((s, c) => s + triangles(c.sink), 0);
    expect(all).toBeLessThan(22_500);
    expect(planned().reduce((s, c) => s + c.sink.vertexCount, 0)).toBeLessThan(43_500);
    const lite = clinicCell().fronts.reduce((s, c) => {
      const sink = new MeshSink();
      planFacade2077(sink, c.f, true, clinicCell().over);
      return s + triangles(sink);
    }, 0);
    expect(lite).toBeLessThan(3200);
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
      const over = luma(stuccoOf(c.f.style.plaster, c.d.overlit)) / luma(hexColor(c.f.style.plaster));
      if (c.d.overlit) {
        // On the wall its own neon burns white the stucco is told apart by its dark.
        expect(over, c.d.id).toBeLessThanOrEqual(0.7);
        expect(over, c.d.id).toBeGreaterThanOrEqual(0.4);
        continue;
      }
      expect(over, c.d.id).toBeGreaterThanOrEqual(1.2);
      // Not so light that the day washes the plaster's own colour out of it.
      expect(over, c.d.id).toBeLessThanOrEqual(1.5);
    }
    // The pachinko's green neon is the one that burns its wall white; its shop's board stands on a dark plate.
    const overlit = planned().filter((c) => c.d.overlit);
    expect(overlit.map((c) => c.d.id)).toEqual(["w67499274"]);
    expect([...overlit[0]!.built.values()].flat().some((b) => b.part === "backing")).toBe(true);
  });
});

/** Everything a mesh holds, as text: two meshes are the same or not. */
const meshText = (s: MeshSink): string => JSON.stringify([s.positions, s.normals, s.colors, s.uvs, s.uvs2, s.indices]);

/** The same without the marks of the city's worn walls (`town-walls.ts`): over the style, and in the alpha. */
const unworn = (s: MeshSink): string => {
  const out = new MeshSink(s);
  for (let i = 0; i < out.vertexCount; i++) if (out.colors[4 * i + 3]! > 0.9865 && out.colors[4 * i + 3]! < 0.9995) {
    out.colors[4 * i + 3] = 1;
    out.uvs2[2 * i + 1] = s.uvs2[2 * i + 1]! % WORN_MARK;
  }
  out.uvs2.forEach((x, i) => (out.uvs2[i] = Math.fround(x)));
  return meshText(out);
};

describe("the fronts in their cell (ADR-0143, P3a)", () => {
  const plan = (frames: readonly FacadeFrame[], over: Overhead | null) => {
    const slots: PropSlot[] = [];
    const planned = over && planFronts2077(frames, false, over);
    const near = new MeshSink(planned?.sink);
    planNearFrames(near, frames, false, (s) => slots.push(s) > 0, () => [], planned?.built);
    return { sink: near, slots };
  };

  it("are off unless asked for, and change no building off their table but the marks of its wear", () => {
    const { frames, over } = clinicCell();
    const others = frames.filter((f) => !designOf(f));
    expect(others.length).toBeGreaterThan(15);
    expect(unworn(plan(others, over).sink)).toBe(unworn(plan(others, null).sink));
    const far = (fs: readonly FacadeFrame[], on?: boolean) => {
      const sink = new MeshSink();
      planFarSolids(sink, fs, on);
      return unworn(sink);
    };
    expect(far(others, true)).toBe(far(others));
    // A building with a doorway of the game off the table: its windows start at the doorway, near and far, as before.
    const clinic = clinicCell().fronts.find((x) => x.d.id === "w67499277")!.f;
    const stranger = [{ ...clinic, b: { ...clinic.b, look: clinic.b.look ^ 1 } }];
    expect(designOf(stranger[0]!)).toBeNull();
    expect(unworn(plan(stranger, over).sink)).toBe(unworn(plan(stranger, null).sink));
    expect(far(stranger, true)).toBe(far(stranger));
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
        if (on && sink.uvs2[2 * i] === mx && sink.uvs2[2 * i + 1]! % WORN_MARK === my && Math.abs(sink.normals[3 * i]! - w.nx) < 1e-6 && Math.abs(sink.normals[3 * i + 2]! - w.nz) < 1e-6) {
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
      // On the walls: what stands over the roof goes with the superstructure (P3b).
      const [before, after] = [null, over].map((o) => plan([f], o).slots.filter((s) => s.at.y <= f.top)) as [PropSlot[], PropSlot[]];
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
        // The tracks to a panel are drawn on a stretch of the wall itself.
        // And the glass of the shop's door tells the numbers of its wall.
        if (storey <= 0 || s.colors[4 * i + 3] === TRACKS || s.colors[4 * i + 3] === DOOR_PANES.mark) continue;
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
