import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { MapCells, releaseCell } from "../src/renderer/mapcity/map-cells";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { overheadOf } from "../src/renderer/mapcity/facade2077/taken";
import { clinicCell } from "./facade2077-fixture";
import { AD_BANNERS, AD_LANDSCAPE, CURTAIN_CLEAR, planCanyonSigns, spanCurtain } from "../src/renderer/mapcity/canyon-signs";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import type { FacadeFrame, Wall } from "../src/renderer/mapcity/facade-frame";
import type { PropSlot } from "../src/renderer/mapcity/facade-props";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { planNearSuper, planSuperSigns, superEnvelope } from "../src/renderer/mapcity/superstructure";
import { superDesignOf } from "../src/renderer/mapcity/superstructure/assigned";
import { superFront } from "../src/renderer/mapcity/superstructure/frame";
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

/** Does a point stand on a front's line, up to `past` metres beyond its ends? */
const besideFront = (w: Wall, p: { readonly x: number; readonly z: number }, past: number): boolean => {
  const [dx, dz] = [p.x - w.a.x, p.z - w.a.z];
  const along = (dx * (w.b.x - w.a.x) + dz * (w.b.z - w.a.z)) / w.length;
  return along > -past && along < w.length + past && Math.abs(dx * w.nx + dz * w.nz) < Math.max(0.5, past / 3);
};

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

  it("hang in the cell the game builds with the parameter, and in no other: their ads, the bloom of their light, thinner curtains", { timeout: 20_000 }, () => {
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

  it("thin out the curtains before their crowns, and no others: half the strips, two metres shorter and two off the crown", () => {
    const tubes = (s: MeshSink) => quads(s, MAP_SIGN_KIND.tube).map((v) => ({ at: `${s.positions[v * 3]!.toFixed(3)} ${s.positions[v * 3 + 2]!.toFixed(3)} ${Math.max(s.positions[v * 3 + 1]!, s.positions[v * 3 + 7]!).toFixed(3)}`, len: Math.abs(s.positions[v * 3 + 7]! - s.positions[v * 3 + 1]!) }));
    const quiet = frames.map((f) => ({ ...f, b: { ...f.b, clutter: 0 } }));
    let [before, short] = [0, 0];
    for (const s of spans) {
      const line = spanCurtain(s, false);
      const a = tubes(signs([], false, false, [s]));
      if (!a.length) continue;
      // The curtain comes after the houses' own light.
      const all = signs(quiet, true, false, [s]);
      const alone = signs(quiet, true, false, []).vertexCount;
      const b = tubes({ uvs2: all.uvs2.slice(alone * 2), positions: all.positions.slice(alone * 3), vertexCount: all.vertexCount - alone } as unknown as MeshSink);
      before++;
      // Without the parameter the curtain is the span's whole one, whoever's houses it hangs between (condition 9).
      expect(a).toHaveLength(2 * Math.ceil((line!.to - line!.from) / 0.45 - 1e-9));
      expect(Math.min(...a.map((x) => x.len))).toBeGreaterThanOrEqual(1.2 - 1e-3);
      const plain = signs(quiet, false, false, [s]);
      expect(tubes(plain)).toEqual(a);
      expect(text(signs([], true, false, [s]))).toBe(text(plain));
      const [ends, by] = [0.5, CURTAIN_CLEAR.beside].map((past) => [s.a, s.b].map((p) => houses().some(({ f }) => besideFront(superFront(f)!, p, past)))) as [boolean[], boolean[]];
      if (!by.some(Boolean)) {
        expect(b).toEqual(a);
        continue;
      }
      short++;
      // Two faces a strip: one strip in two, none in the two metres by a crown's own end, each shorter by two.
      const kept = a.filter((_, i) => {
        const [k, t] = [i >> 1, line!.from + (i >> 1) * 0.45];
        return k % 2 === 0 && t >= line!.from + (ends[0] ? 2 : 0) && t <= line!.to - (ends[1] ? 2 : 0);
      });
      expect(b.map((x) => x.at)).toEqual(kept.map((x) => x.at));
      b.forEach((x, i) => expect(x.len).toBeCloseTo(Math.max(0.6, kept[i]!.len - 2), 3));
      expect(b.length).toBeGreaterThan(4);
    }
    expect(CURTAIN_CLEAR).toEqual({ by: 2, least: 0.6, every: 2, off: 2, beside: 7 });
    // Those before the pigeon post, the waterworks and the overhang, and the one across the street between the waterworks and the terrace.
    expect(short).toBe(4);
    expect(short).toBeLessThan(before);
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
    expect(own).toBeGreaterThan(10_000);
    for (let i = 0; i < 2; i++) {
      builder.near(cell, null, () => []);
      // All of them beside the superstructures of 2077 (P3b), less the few air conditioners and dishes they push out (boxes here, without the props' models).
      const more = cell.near!.getTotalVertices() - off.cell.near!.getTotalVertices() - swapped("full", cell.frames);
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
