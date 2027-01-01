import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { MapCells, releaseCell } from "../src/renderer/mapcity/map-cells";
import { planNearCanyon } from "../src/renderer/mapcity/canyon-plan";
import { planLanternBodies } from "../src/renderer/mapcity/street-lanterns";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { overheadOf } from "../src/renderer/mapcity/facade2077/taken";
import { clinicCell } from "./facade2077-fixture";
import { AD_BANNERS, AD_LANDSCAPE, planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import type { PropSlot } from "../src/renderer/mapcity/facade-props";
import { ROD_SEED, ROD_SHEET_SEED, planNeonLines, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { planNearSuper, planSuperSigns, superEnvelope } from "../src/renderer/mapcity/superstructure";
import { superDesignOf } from "../src/renderer/mapcity/superstructure/assigned";
import { planFarVertical, streetSide } from "../src/renderer/mapcity/vertical-plan";
import { MeshSink } from "../src/renderer/mesh-sink";
import { built, houses, swapped } from "./superstructure-kinds";

/**
 * The clinic's cell with the fronts of 2077 (ADR-0143, P3a) as the game builds it: they are planned once, with its far
 * mesh, and the near mesh, built in the frame the cell comes near and again when the props load, takes them ready.
 */

const build = (facades: boolean, lite = false) => {
  const scene = new Scene(new NullEngine());
  const { entries } = clinicCell();
  const builder = new CellBuilder({
    scene, entries, shadow: null, lite, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, facades }),
    signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => false,
  } as unknown as CellBuilderDeps);
  const cell = new MapCells(entries).cellOf("2:-1");
  for (const [id, b] of entries.buildings) if (b.cell === cell.key && b.ring.every((p) => p.x > 256 && p.x < 384 && p.z > -128 && p.z < 0)) cell.buildings.add(id);
  builder.cell(cell);
  return { builder, cell };
};

/** Every number of a mesh, as text. */
const text = (s: MeshSink): string => JSON.stringify([s.positions, s.normals, s.colors, s.uvs, s.uvs2, s.indices]);
/** The first corners of the quads of one kind in a sign mesh. */
const quads = (s: MeshSink, kind: number): number[] => Array.from({ length: s.vertexCount }, (_, v) => v).filter((v) => s.uvs2[v * 2 + 1] === kind).filter((_, i) => i % 4 === 0);
/** The quads of the ads atlas: their field and their middle. */
const ads = (s: MeshSink) => quads(s, MAP_SIGN_KIND.ad)
  .map((v) => ({ cell: s.uvs2[v * 2]!, x: (s.positions[v * 3]! + s.positions[v * 3 + 6]!) / 2, y: (s.positions[v * 3 + 1]! + s.positions[v * 3 + 7]!) / 2, z: (s.positions[v * 3 + 2]! + s.positions[v * 3 + 8]!) / 2 }));

describe("the superstructures of 2077 in the clinic's cell (ADR-0143, P3b)", () => {
  const { frames, spans, entries } = clinicCell();
  const signs = (fs: readonly FacadeFrame[], facades: boolean, lite = false, ss = spans) => {
    const sink = new MeshSink();
    planCanyonSigns(sink, fs, ss, lite, facades);
    return sink;
  };
  const near = (facades: boolean, fs: readonly FacadeFrame[]) => {
    const [slots, planned]: [PropSlot[], ReturnType<typeof planFronts2077> | null] = [[], facades ? planFronts2077(fs, false, overheadOf(spans, entries.drawnGround)) : null];
    const sink = new MeshSink(planned?.sink);
    planNearFrames(sink, fs, false, (s) => slots.push(s) > 0, () => [], planned?.built);
    return { sink, slots };
  };

  it("change no building off their table: its near and far mesh, its signs and ads", () => {
    const others = frames.filter((f) => !superDesignOf(f));
    expect(others.length).toBe(frames.length - 9);
    expect(text(signs(others, true, false, []))).toBe(text(signs(others, false, false, [])));
    // Their ads stay in the same draws when the nine stand among them.
    const own = (s: MeshSink) => ads(s).map((a) => JSON.stringify(a));
    const now = new Set(own(signs(frames, true, false, [])));
    for (const a of own(signs(others, false, false, []))) expect(now.has(a)).toBe(true);
  });

  it("take the tiers' place on the nine houses, near and far", () => {
    for (const { d, f } of houses()) {
      const far = [true, false].map((on) => {
        const sink = new MeshSink();
        planFarSolids(sink, [f], on);
        return sink;
      });
      expect(text(far[0]!), d.id).not.toBe(text(far[1]!));
      const tiers = new MeshSink();
      planFarVertical(tiers, f);
      // None of the old blocks' corners is left over the roof.
      const top = (s: MeshSink) => new Set(Array.from({ length: s.vertexCount }, (_, i) => [0, 1, 2].map((k) => s.positions[i * 3 + k]!.toFixed(3)).join()));
      const kept = top(far[0]!);
      expect([...top(tiers)].filter((p) => kept.has(p)), d.id).toEqual([]);
    }
  });

  it("are the whole of it near on a computer and the plain one on a phone", () => {
    for (const h of houses()) for (const [lite, level] of [[false, "full"], [true, "medium"]] as const) {
      const sink = new MeshSink();
      expect(planNearSuper(sink, h.f, lite)).toBe(true);
      expect(sink.vertexCount, `${h.d.id} ${level}`).toBe(built(h, level).solid.vertexCount);
    }
  });

  it("hang the clinic's pharmacy sign, the overhang's CEBULARZ and the yoke's SEKI, no other ad over a roof of the nine", () => {
    const over = (f: FacadeFrame, a: { x: number; y: number; z: number }) => a.y > f.top && Math.hypot(a.x - f.b.ring.reduce((s, p) => s + p.x, 0) / f.b.ring.length, a.z - f.b.ring.reduce((s, p) => s + p.z, 0) / f.b.ring.length) < 25;
    for (const lite of [false, true]) {
      const hung = houses().map(({ d, f }) => [d.id, ads(signs([f], true, lite, [])).filter((a) => over(f, a)).map((a) => a.cell)] as const).filter(([, c]) => c.length);
      expect(Object.fromEntries(hung)).toEqual({ w67499280: [2], w67499277: [6], w67499278: [1] });
    }
    expect(AD_LANDSCAPE[2]).toContain("CEBULARZ");
    expect(AD_BANNERS[6 - 4]).toBe("薬局");
  });

  it("bloom in the sign mesh near on a computer, not on a phone", () => {
    const quiet = houses().map(({ f }) => ({ ...f, b: { ...f.b, clutter: 0 } }));
    const glow = (lite: boolean) => signs(quiet, true, lite, []);
    expect(glow(true).vertexCount).toBe(12);
    expect(glow(false).vertexCount).toBeGreaterThan(300);
    expect(signs(quiet, false, false, []).vertexCount).toBe(0);
  });

  it("hang in the cell the game builds with the parameter, and in no other: their ads, the bloom of their light, close curtains", { timeout: 20_000 }, () => {
    const quadsOf = (positions: ArrayLike<number>, uvs2: ArrayLike<number>, kind: number): Set<string> => new Set(
      Array.from({ length: uvs2.length / 2 }, (_, v) => v).filter((v) => Math.round(uvs2[v * 2 + 1]!) === kind).map((v) => [0, 1, 2].map((k) => positions[v * 3 + k]!.toFixed(2)).join()));
    const cells = [true, false].map((facades) => build(facades).cell) as [ReturnType<typeof build>["cell"], ReturnType<typeof build>["cell"]];
    // Six of the nine stand wholly in the cell as it is built here.
    const here = houses().filter(({ f }) => cells[0].frames.some((g) => g.b.look === f.b.look));
    expect(here).toHaveLength(6);
    const own = new MeshSink();
    for (const { f } of here) planSuperSigns(own, f, false);
    const [ad, light] = [MAP_SIGN_KIND.ad, MAP_SIGN_KIND.tube].map((kind) => [...quadsOf(own.positions, own.uvs2, kind)]) as [string[], string[]];
    expect(ad).toHaveLength(12);
    const [on, off] = cells.map(({ signs: mesh }) => {
      const [p, u] = [mesh!.getVerticesData("position")!, mesh!.getVerticesData("uv2")!];
      return { ad: quadsOf(p, u, MAP_SIGN_KIND.ad), light: quadsOf(p, u, MAP_SIGN_KIND.tube) };
    }) as [{ ad: Set<string>; light: Set<string> }, { ad: Set<string>; light: Set<string> }];
    expect(ad.filter((x) => !on.ad.has(x))).toEqual([]);
    expect(light.filter((x) => !on.light.has(x))).toEqual([]);
    expect(ad.filter((x) => off.ad.has(x))).toEqual([]);
    expect(light.filter((x) => off.light.has(x))).toEqual([]);
    // The curtains the game hangs: whole ones without the parameter.
    const curtains = signs([], false, false, cells[1].spans);
    const whole = [...quadsOf(curtains.positions, curtains.uvs2, MAP_SIGN_KIND.tube)];
    expect(whole.filter((x) => !off.light.has(x))).toEqual([]);
    expect(whole.filter((x) => !on.light.has(x)).length).toBeGreaterThan(50);
  });

  it("hang the curtains in the cell the game builds: the rows, each from its dark line, 3.4 m clear of the street as it is drawn", { timeout: 20_000 }, () => {
    const { builder, cell } = build(true);
    expect(cell.curtains.filter((s) => s.row !== undefined).length).toBeGreaterThan(0);
    const mesh = cell.signs!;
    const [p, u] = [mesh.getVerticesData("position")!, mesh.getVerticesData("uv2")!];
    const rods = Array.from({ length: u.length / 2 }, (_, v) => v).filter((v) => Math.round(u[v * 2]!) === ROD_SEED && Math.round(u[v * 2 + 1]!) === MAP_SIGN_KIND.tube);
    expect(rods).toHaveLength(cell.curtains.reduce((n, s) => n + (spanNeon(s, false)?.rods.length ?? 0) * 12, 0));
    const lowest = Math.min(...rods.map((v) => p[v * 3 + 1]! - (clinicCell().entries.drawnGround(p[v * 3]!, p[v * 3 + 2]!) ?? -Infinity)));
    expect(lowest).toBeGreaterThan(3.35);
    // The street is not level: over the higher house's ground floor alone some would hang lower than that over the paving.
    expect(cell.curtains.every((s) => s.groundAt !== undefined)).toBe(true);
    expect(cell.spans.every((s) => s.groundAt === undefined)).toBe(true);
    // Their lines, corner for corner, in the near mesh.
    builder.near(cell, null, () => []);
    const lines = new MeshSink();
    planNeonLines(lines, cell.curtains);
    expect(lines.vertexCount).toBeGreaterThan(48);
    const near = cell.near!.getVerticesData("position")!;
    const at = (q: ArrayLike<number>, v: number) => [0, 1, 2].map((k) => Math.fround(q[v * 3 + k]!)).join();
    const has = new Set(Array.from({ length: near.length / 3 }, (_, v) => at(near, v)));
    expect(Array.from({ length: lines.vertexCount }, (_, v) => at(lines.positions, v)).filter((x) => !has.has(x))).toEqual([]);
    // Without the parameter the cell knows no curtains; a phone has a sheet of each in place of its rods (F3).
    const off = build(false).cell;
    expect(off.curtains).toEqual([]);
    const lite = build(true, true);
    const seeds = lite.cell.signs?.getVerticesData("uv2") ?? [];
    expect(Array.from({ length: seeds.length / 2 }, (_, v) => v).filter((v) => Math.round(seeds[v * 2]!) === ROD_SEED && Math.round(seeds[v * 2 + 1]!) === MAP_SIGN_KIND.tube)).toEqual([]);
    const sheets = Array.from({ length: seeds.length / 2 }, (_, v) => v).filter((v) => Math.floor(seeds[v * 2]!) >= ROD_SHEET_SEED && Math.floor(seeds[v * 2]!) < ROD_SHEET_SEED + 3 && Math.round(seeds[v * 2 + 1]!) === MAP_SIGN_KIND.tube);
    expect(sheets).toHaveLength(4 * lite.cell.curtains.filter((s) => spanNeon(s, false)).length);
    // On the same dark lines.
    lite.builder.near(lite.cell, null, () => []);
    const plain = lite.cell.near!.getVerticesData("position")!;
    const drawn2 = new Set(Array.from({ length: plain.length / 3 }, (_, v) => at(plain, v)));
    expect(plain.length).toBeGreaterThan(300);
    expect(Array.from({ length: lines.vertexCount }, (_, v) => at(lines.positions, v)).filter((x) => !drawn2.has(x))).toEqual([]);
  });

  it("put the dishes and aerials on the new roofs, turned to the street, where a roof has room for them", () => {
    // The overhang's flat roof and the waterworks' own deck; the others end in glass, slopes, tanks or a pergola.
    expect(houses().filter(({ f }) => superEnvelope(f)!.roofPad).map(({ d }) => d.type)).toEqual(["nawis", "wodociag"]);
    for (const { d, f } of houses()) {
      const pad = superEnvelope(f)!.roofPad;
      const { slots } = near(true, [f]);
      const up = slots.filter((s) => s.at.y > f.top + 0.5);
      if (!pad) {
        expect(up, d.id).toEqual([]);
        continue;
      }
      expect(up.length, d.id).toBeGreaterThan(0);
      const out = streetSide(f)!;
      for (const s of up) {
        expect(s.at.y, d.id).toBeCloseTo(f.top + pad.v, 5);
        expect(s.out, d.id).toEqual(out);
      }
      const big = up.filter((s) => s.kind === "dish-big").length;
      expect(big, d.id).toBe(pad.big || Math.min(pad.u1 - pad.u0, pad.w1 - pad.w0) >= 8 ? 1 : 0);
    }
  });
});

describe("the fronts of 2077 in the clinic's cell (ADR-0143, P3a)", () => {
  it("are planned when the cell is framed, and stand in its near mesh each time it is built", { timeout: 20_000 }, () => {
    const off = build(false);
    expect(off.cell.fronts).toBeNull();
    off.builder.near(off.cell, null, () => []);
    const { builder, cell } = build(true);
    const fronts = cell.fronts!;
    expect(fronts.built.size).toBeGreaterThan(8);
    const own = fronts.sink.vertexCount;
    // The lines the full look's curtains hang from are in the near mesh too: some fifty corners each.
    const lines = new MeshSink();
    planNeonLines(lines, cell.curtains);
    expect(lines.vertexCount).toBeGreaterThan(3 * 48 - 1);
    expect(lines.vertexCount).toBeLessThan(cell.spans.length * 48);
    expect(own).toBeGreaterThan(10_000);
    // So are the fans of lanterns with their hooks and the lanterns' bodies, instead of the cables and boxes of chance (P3b-3).
    const { drawnGround } = clinicCell().entries;
    const hung = (facades: boolean) => {
      const sink = new MeshSink();
      planNearCanyon(sink, facades ? cell.spans : off.cell.spans, false, drawnGround, facades);
      if (facades) planLanternBodies(sink, cell.spans, cell.bounds, false, drawnGround);
      return sink.vertexCount;
    };
    const lanterns = hung(true) - hung(false);
    expect(lanterns).toBeGreaterThan(10_000);
    expect(lanterns).toBeLessThan(37_000);
    for (let i = 0; i < 2; i++) {
      builder.near(cell, null, () => []);
      // All of them beside the superstructures of 2077 (P3b), less the few air conditioners and dishes they push out (boxes here, without the props' models).
      const more = cell.near!.getTotalVertices() - off.cell.near!.getTotalVertices() - swapped("full", cell.frames) - lines.vertexCount - lanterns;
      expect(more).toBeLessThan(own);
      expect(more).toBeGreaterThan(own - 1000);
      expect(cell.fronts).toBe(fronts);
      expect(fronts.sink.vertexCount).toBe(own);
    }
    releaseCell(cell);
    expect(cell.fronts).toBeNull();
  });

  it("are the light ones on a phone", { timeout: 20_000 }, () => {
    const { cell } = build(true, true);
    const of = (lite: boolean) => planFronts2077(cell.frames, lite, overheadOf(cell.spans, clinicCell().entries.drawnGround)).sink.vertexCount;
    expect(cell.fronts!.sink.vertexCount).toBe(of(true));
    expect(of(true)).toBeLessThan(of(false) / 4);
  });
});
