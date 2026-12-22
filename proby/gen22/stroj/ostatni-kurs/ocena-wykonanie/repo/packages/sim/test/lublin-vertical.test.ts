import { describe, expect, it } from "vitest";
import { WORLD_CHUNKS, WORLD_SCENERY } from "../src/content/world-map";
import { LUBLIN_CHUNKS, RISE_STOREY, buildingView, isLandmark, porticoOf, verticalOf } from "../src/content/lublin";
import { COLUMN_TOP } from "../src/content/lublin/porticoes";

const all = LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ district: c.district, b })));
const rynek = { x: 582.4, z: -61.2 };

describe("vertical Lublin 2077 (ADR-0051)", () => {
  it("is a pure function of the building and its district", () => {
    for (const { district, b } of all) expect(verticalOf(b, district)).toEqual(verticalOf({ ...b }, district));
    // The look decides: the same outline with another seed may rise differently.
    const varied = all.filter(({ district }) => district === "shinsekai-7").map(({ b }) => verticalOf(b, "shinsekai-7")?.rise ?? 0);
    expect(new Set(varied).size).toBeGreaterThan(4);
  });

  it("raises no superstructure on a listed house outside the Old Town (G-066, heritage-overbuilt 0)", () => {
    const karczma = all.find(({ b }) => b.id === "w294483985");
    expect(karczma?.b.heritage, "the Budzyń inn is listed").toBe(true);
    expect(verticalOf(karczma!.b, karczma!.district)?.rise ?? 0).toBe(0);
    const listed = all.filter(({ b }) => b.heritage);
    expect(listed.length).toBeGreaterThan(30);
    const overbuilt = listed.filter(({ district, b }) => district !== "kanal" && (verticalOf(b, district)?.rise ?? 0) > 0).map(({ b }) => b.id);
    expect(overbuilt).toEqual([]);
  });

  it("leaves the landmarks as they are", () => {
    const named = ["Brama Krakowska", "Trybunał Koronny", "Wieża Trynitarska", "Zamek w Lublinie", "Brama Grodzka", "Teatr Stary"];
    for (const name of named) {
      const hit = all.find(({ b }) => b.name === name);
      expect(hit, name).toBeDefined();
      expect(verticalOf(hit!.b, hit!.district), name).toBeUndefined();
    }
    for (const { district, b } of all) {
      if (b.use === "church" || (b.name !== undefined && /Archikatedr|Kościół|Cerkiew/.test(b.name))) expect(verticalOf(b, district), b.name).toBeUndefined();
      if (isLandmark(b)) expect(buildingView(b, district)).not.toHaveProperty("vertical");
    }
  });

  it("keeps the district's rise next to a landmark and tells the renderer where the landmark stands (G-050)", () => {
    // G-050's other house: by the Evangelical church on Podzamcze (Grodzka 36a by the gate is listed, G-066: no rise).
    const house = all.find(({ b }) => b.id === "w66324576")!;
    const church = all.find(({ b }) => b.id === "r6476361")!.b;
    const view = buildingView(house.b, house.district);
    const vertical = view.kind === "building" ? view.vertical : undefined;
    expect(vertical?.rise).toBeGreaterThan(0);
    expect(vertical?.rise).toBe(verticalOf(house.b, house.district)?.rise);
    // The church's outline and top, relative to the house.
    const near = vertical?.landmarks?.find((l) => Math.abs(l.top - (church.y + church.height + (church.roof ?? 0) - house.b.y)) < 1e-6);
    expect(near?.outline).toHaveLength(church.outline.length / 2);
    expect(near!.outline[0]!.x + house.b.x).toBeCloseTo(church.outline[0]! + church.x, 6);
    expect(near!.outline[0]!.z + house.b.z).toBeCloseTo(church.outline[1]! + church.z, 6);
    expect(verticalOf(all.find(({ b }) => b.id === "w66293355")!.b, "targ")?.rise ?? 0).toBe(0);
    // Only landmarks lower than the superstructure's top, and none for a building with no rise.
    for (const { district, b } of all) {
      const v = buildingView(b, district);
      const vv = v.kind === "building" ? v.vertical : undefined;
      for (const l of vv?.landmarks ?? []) expect(l.top).toBeLessThan(b.height + vv!.rise);
      if (!vv?.rise) expect(vv?.landmarks).toBeUndefined();
    }
  });

  it("rises in whole storeys, most on Krakowskie and Podzamcze, not round the Rynek", () => {
    const rises: Record<string, number[]> = {};
    for (const { district, b } of all) {
      const rise = verticalOf(b, district)?.rise ?? 0;
      expect(rise % RISE_STOREY).toBe(0);
      (rises[district] ??= []).push(rise / RISE_STOREY);
      if (district === "kanal") {
        expect(rise).toBeLessThanOrEqual(RISE_STOREY);
        if (Math.hypot(b.x - rynek.x, b.z - rynek.z) < 80) expect(rise).toBe(0);
      }
    }
    for (const d of ["shinsekai-7", "targ"]) {
      const r = rises[d]!;
      expect(Math.max(...r)).toBe(8);
      expect(r.filter((n) => n > 0).length / r.length).toBeGreaterThan(0.45);
    }
    const mean = (d: string) => rises[d]!.reduce((s, n) => s + n, 0) / rises[d]!.length;
    expect(mean("shinsekai-7")).toBeGreaterThan(mean("kanal") * 5);
    expect(mean("targ")).toBeGreaterThan(mean("kanal") * 5);
  });

  it("hangs the most over the streets of Krakowskie and Podzamcze, the least on the Rynek", () => {
    const clutter = (pick: (d: string, x: number, z: number) => boolean) => {
      const v = all.filter(({ district, b }) => pick(district, b.x, b.z)).map(({ district, b }) => verticalOf(b, district)?.clutter ?? 0);
      return v.reduce((s, n) => s + n, 0) / v.length;
    };
    const rynekMean = clutter((d, x, z) => d === "kanal" && Math.hypot(x - rynek.x, z - rynek.z) < 80);
    expect(clutter((d) => d === "shinsekai-7")).toBeGreaterThan(0.4);
    expect(clutter((d) => d === "targ")).toBeGreaterThan(0.4);
    expect(rynekMean).toBeLessThan(0.15);
  });

  it("grows the solids upwards only: the same parts, bottoms unchanged, the top over the superstructure", () => {
    const views = new Map(WORLD_SCENERY.flatMap((s) => (s.view.kind === "building" ? [[`${s.at.x},${s.at.z}`, s.view] as const] : [])));
    const ids = new Map(LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => [`${b.x},${b.z}`, b.id] as const)));
    let grown = 0;
    for (const chunk of WORLD_CHUNKS) {
      for (const p of chunk.props) {
        // The map's buildings (W-3's shell, ADR-0082, keeps its solid under its drawn parapet).
        if (!p.scenery || p.view.kind !== "building" || !ids.has(`${p.center.x},${p.center.z}`)) continue;
        const rise = p.view.vertical?.rise ?? 0;
        expect(views.get(`${p.center.x},${p.center.z}`)).toBe(p.view);
        // A portico's columns stand in front of the walls up to its balcony (G-119), the parts to the top.
        const columns = porticoOf(ids.get(`${p.center.x},${p.center.z}`) ?? "")?.columns.length ?? 0;
        const parts = (p.prisms ?? []).slice(0, (p.prisms ?? []).length - columns);
        for (const prism of parts) expect(prism.top).toBeCloseTo(p.view.height + rise, 6);
        const top = porticoOf(ids.get(`${p.center.x},${p.center.z}`) ?? "")?.top ?? COLUMN_TOP;
        for (const prism of (p.prisms ?? []).slice(parts.length)) expect([prism.bottom, prism.top]).toEqual([-1, top]);
        if (rise > 0) grown++;
      }
    }
    expect(grown).toBeGreaterThan(200);
  });
});
