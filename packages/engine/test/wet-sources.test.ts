import { describe, expect, it } from "vitest";
import type { NeonSource } from "../src/npr/neon-field";
import { shopLight, shopWide } from "../src/npr/shop-fronts";
import type { WetPane } from "../src/npr/wet-panes";
import { MeshSink } from "../src/renderer/mesh-sink";
import { type FacadeFrame, type MapBuilding, facadeFrame, seedBin } from "../src/renderer/mapcity/facade-frame";
import { walls } from "../src/renderer/mapcity/facade-plan";
import { SURFACE_CODE, SURFACE_COLOR } from "../src/renderer/mapcity/ground-plan";
import type { GroundEntry } from "../src/renderer/mapcity/map-entries";
import { shopPanes, shopSources, signPane } from "../src/renderer/mapcity/neon-sources";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { WetPaneFeed, pickPanes } from "../src/renderer/mapcity/wet-pane-feed";
import { paveScrap } from "../src/renderer/mapcity/wet-scraps";
import type { ToonWetGround } from "../src/npr/toon-wet-ground";

/** What of the city the wet street mirrors and is lit by (ADR-0143 P1c): the shop fronts beside a doorway as they are drawn, their panes, the signs' boards, and which of them a phone takes. */

const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
const rect = (x0: number, z0: number, x1: number, z1: number) => cleanRing([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);
const LOOKS = [1235, 7, 90, 411, 2024, 5000, 3];
const frame = (look: number, doors: readonly number[] = [], more: Partial<MapBuilding> = {}): FacadeFrame =>
  facadeFrame({ id: 1, ring: rect(0, 0, 26, 12), base: 2, foot: 2, height: 16, levels: 4, use: "residential", look, roof: 4, shopfront: true, doorways: doors.map((x) => ({ x, z: 0, width: 1.6, bottom: 2, top: 4.6 })), ...more }, () => null);
const HOUSES: readonly (readonly number[])[] = [[], [7], [4, 15], [0.5], [25.4]];
const yes = () => true;
const no = () => false;

/** The shop front the drawn wall has at a place 1.6 m up it: its light, null with its shutter down; undefined where the wall is open. */
const drawnAt = (f: FacadeFrame, x: number, z: number, n: readonly [number, number], runOn: boolean) => {
  const sink = new MeshSink();
  walls(sink, f, f.eave, [1, 1, 1, 1], runOn || "upper");
  const wall = f.walls.find((w) => Math.abs(w.nx - n[0]) + Math.abs(w.nz - n[1]) < 1e-6)!;
  const along = (px: number, pz: number): number => ((px - wall.a.x) * (wall.b.x - wall.a.x) + (pz - wall.a.z) * (wall.b.z - wall.a.z)) / wall.length;
  const here = along(x, z);
  for (let q = 0; q < sink.vertexCount; q += 4) {
    const [a, b] = [0, 1].map((k) => ({ u: along(sink.positions[3 * (q + k)]!, sink.positions[3 * (q + k) + 2]!), to: sink.uvs[2 * (q + k)]! })) as [{ u: number; to: number }, { u: number; to: number }];
    const [low, high] = [sink.positions[3 * q + 1]!, sink.positions[3 * (q + 2) + 1]!];
    if (Math.abs(sink.normals[3 * q]! - n[0]) + Math.abs(sink.normals[3 * q + 2]! - n[1]) > 1e-6 || low > 3.6 || high < 3.6) continue;
    if (here < Math.min(a.u, b.u) || here > Math.max(a.u, b.u)) continue;
    const seed = seedBin(f.style.seed);
    return shopLight(seed, Math.floor((a.to + ((b.to - a.to) * (here - a.u)) / (b.u - a.u)) / (wall.bay * shopWide(seed))));
  }
  return undefined;
};

describe("the light of the shop fronts of a house with doorways", () => {
  const each = (visit: (f: FacadeFrame, countsOn: () => boolean, name: string) => void): void => {
    for (const look of LOOKS) for (const doors of HOUSES) for (const countsOn of [no, yes]) visit(frame(look, doors), countsOn, `${look}, doors at ${doors.join()}, ${String(countsOn())}`);
  };

  it("is the drawn front's own, before a pane and not a shutter, and never in the doorway", () => {
    let count = 0;
    each((f, countsOn, name) => {
      for (const s of shopSources([f], countsOn)) {
        const n = [s.n![0], s.n![2]] as const;
        expect(s.color, `${name}: ${s.x}, ${s.z}`).toEqual(drawnAt(f, s.x - 1.3 * n[0], s.z - 1.3 * n[1], n, countsOn())?.map((c) => near(c ** 2.2)));
        count++;
      }
    });
    expect(count).toBeGreaterThan(300);
  });

  it("was none of that as if the wall had no doorway, which the city without the look keeps", () => {
    let [wrong, open] = [0, 0];
    for (const look of LOOKS) for (const doors of HOUSES.slice(1)) {
      const f = frame(look, doors);
      expect(shopSources([f])).toEqual(shopSources([frame(look)]));
      for (const s of shopSources([f])) {
        const [n, c] = [[s.n![0], s.n![2]] as const, s.color.map((x) => x ** (1 / 2.2))];
        const drawn = drawnAt(f, s.x - 1.3 * n[0], s.z - 1.3 * n[1], n, false);
        if (drawn === undefined) open++;
        else if (!drawn || drawn.some((x, i) => Math.abs(x - c[i]!) > 1e-6)) wrong++;
      }
    }
    expect(open).toBeGreaterThan(0);
    expect(wrong).toBeGreaterThan(0);
  });

  it("is of the whole open front: 2.2 for every three metres of it, and a house without a doorway has what it had", () => {
    each((f, countsOn, name) => {
      const total = (all: readonly NeonSource[]): number => all.reduce((s, x) => s + x.power, 0);
      const metres = shopPanes([f], countsOn).reduce((s, p) => s + p.half / 0.45, 0);
      // The panes under 67 cm are no panes; there is some light before them.
      expect(total(shopSources([f], countsOn)), name).toBeGreaterThanOrEqual((2.2 * metres) / 3 - 1e-6);
      expect(total(shopSources([f], countsOn)), name).toBeLessThan((2.2 * metres) / 3 + 3);
    });
    for (const look of LOOKS) for (const countsOn of [yes, no]) expect(shopSources([frame(look)], countsOn)).toEqual(shopSources([frame(look)]));
  });
});

describe("the lit panes of the shop fronts", () => {
  it("are where the wall has them: nine tenths of each front, from 45 cm to 85 cm under the floor", () => {
    for (const look of LOOKS) for (const doors of HOUSES) {
      const f = frame(look, doors);
      const panes = shopPanes([f], no);
      for (const p of panes) {
        const wall = f.walls.find((w) => w.nx === p.nx && w.nz === p.nz)!;
        expect((p.x - wall.a.x) * p.nx + (p.z - wall.a.z) * p.nz, "on its wall").toBeCloseTo(0, 6);
        expect([p.y, p.top]).toEqual([near(2.45), near(2 + f.ground - 0.85)]);
        expect(p.half).toBeGreaterThanOrEqual(0.3);
        expect(p.half).toBeLessThanOrEqual(0.45 * wall.bay * shopWide(seedBin(f.style.seed)) + 1e-6);
        // Both of its ends, too, and not only its middle.
        for (const k of [-0.95, 0, 0.95]) {
          const [x, z] = [p.x - p.nz * p.half * k, p.z + p.nx * p.half * k];
          expect(p.color, `${look} ${doors.join()} ${x} ${z}`).toEqual(drawnAt(f, x, z, [p.nx, p.nz], false)?.map((c) => near(c ** 2.2)));
        }
      }
      expect(panes.length).toBeGreaterThan(0);
    }
  });

  it("are none narrower than 60 cm, none of a low ground floor and none of a house without fronts", () => {
    const f = frame(1235);
    const wide = f.walls[0]!.bay * shopWide(seedBin(f.style.seed));
    /** The panes of the front `c` where the wall ends `rest` metres into it. */
    const cut = (c: number, rest: number): number => shopPanes([{ ...f, walls: [{ ...f.walls[0]!, length: c * wide + rest }] }], no).filter((p) => Math.abs(p.half - 0.45 * rest) < 1e-6).length;
    const lit = [1, 2, 3, 4].find((c) => shopLight(seedBin(f.style.seed), c))!;
    expect([0.65, 0.68].map((rest) => cut(lit, rest))).toEqual([0, 1]);
    expect([1.59, 1.61].map((ground) => shopPanes([{ ...f, ground }], no).length > 0)).toEqual([false, true]);
    expect(shopPanes([frame(1235, [], { shopfront: false })], no)).toEqual([]);
  });
});

describe("the board of a sign of the game's own", () => {
  const light = (x: number, z: number) => ({ position: { x, z }, color: "#ff8000" });

  it("is as large as it is drawn, looks where its light hangs and has its colour", () => {
    expect(signPane({ kind: "neon", size: { x: 3, y: 1, z: 0.1 } }, light(10, -1.2), { x: 10, y: 4, z: 0 })).toEqual({ x: 10, z: 0, y: 3.5, top: 4.5, half: 1.5, nx: 0, nz: -1, color: [1, near((128 / 255) ** 2.2), 0], seed: 0 });
    expect(signPane({ kind: "neon", size: { x: 0.1, y: 2, z: 4 } }, light(1.2, 5), { x: 0, y: 6, z: 5 })).toMatchObject({ y: 5, top: 7, half: 2, nx: 1, nz: 0 });
  });

  it("is none of a lamp and of a sign without a size", () => {
    expect(signPane({ kind: "lamp", size: { x: 1, y: 1, z: 1 } }, light(0, 1), { x: 0, y: 3, z: 0 })).toBeNull();
    expect(signPane({ kind: "neon" }, light(0, 1), { x: 0, y: 3, z: 0 })).toBeNull();
  });
});

const PANE: WetPane = { x: 0, z: 10, y: 0.5, top: 2.5, half: 1, nx: 0, nz: -1, color: [1, 0.5, 0.2], seed: 0 };
const at = (z: number, more: Partial<WetPane> = {}): WetPane => ({ ...PANE, z, ...more });

describe("the panes a phone picks", () => {
  const EYE = { x: 0, z: 0 };
  const AHEAD = { x: 0, z: 1 };

  it("are the nearest 45 m of those whose wall looks at the eye", () => {
    expect(pickPanes([at(20), at(8), at(44.9), at(45.1), at(12, { nz: 1 }), at(9, { nx: 1, nz: 0 })], EYE, AHEAD, 16).map((p) => p.pane.z)).toEqual([8, 20, 44.9]);
  });

  it("lie before the eye, 60 degrees to each side and as much more as they are wide", () => {
    const beside = (deg: number, half: number): boolean => {
      const a = (deg * Math.PI) / 180;
      return pickPanes([{ ...PANE, x: 10 * Math.sin(a), z: 10 * Math.cos(a), nx: -Math.sin(a), nz: -Math.cos(a), half }], EYE, AHEAD, 16).length > 0;
    };
    expect([beside(59, 0), beside(61, 0), beside(-59, 0), beside(-61, 0), beside(65, 1), beside(67.5, 1)]).toEqual([true, false, true, false, true, false]);
    // No camera, no way it looks: all round.
    expect(pickPanes([at(-10, { nz: 1 })], EYE, null, 16)).toHaveLength(1);
    expect(pickPanes([at(-10, { nz: 1 })], EYE, AHEAD, 16)).toHaveLength(0);
  });

  it("go out over the last 5 m to where the choice ends, so none comes or goes at once", () => {
    const weights = (slots: number, ...z: number[]) => pickPanes(z.map((x) => at(x)), EYE, AHEAD, slots).map((p) => p.weight);
    expect(weights(16, 10, 39.9, 42.5, 44)).toEqual([1, 1, near(0.5), near(0.2)]);
    // With one more than there are places it ends where that one stands.
    expect(weights(3, 10, 13, 18, 20)).toEqual([1, 1, near(0.4)]);
    expect(weights(3, 10, 13, 18)).toEqual([1, 1, 1]);
  });

  it("are one choice of two as far, whoever came first", () => {
    const [a, b, c] = [at(10, { x: 3 }), at(10, { x: -3 }), at(10, { x: -3, color: [0, 0, 1] })];
    expect(pickPanes([a, b], EYE, AHEAD, 16)).toEqual(pickPanes([b, a], EYE, AHEAD, 16));
    expect(pickPanes([a, c], EYE, AHEAD, 16)[0]!.pane.x).toBe(-3);
    const [d, e] = [at(6, { x: 8 }), at(8, { x: 6 })];
    expect(pickPanes([d, e], EYE, null, 16).map((p) => p.pane.x)).toEqual([6, 8]);
  });

  it("are picked anew once the eye has gone 10 cm or turned 1.8 degrees, or other panes are there", () => {
    let shown = 0;
    const wet = { panesGiven: 1, panes: () => [PANE], showPanes: (picked: readonly unknown[]) => (expect(picked).toHaveLength(1), shown++) };
    const feed = new WetPaneFeed(wet as unknown as ToonWetGround);
    const aim = (x: number, deg: number): number => { const was = shown; feed.aim({ x, z: 0 }, { x: 3 * Math.sin((deg * Math.PI) / 180), z: 3 * Math.cos((deg * Math.PI) / 180) }); return shown - was; };
    expect([aim(0, 0), aim(0, 0), aim(0.09, 0), aim(0.11, 0), aim(0.11, 1.7), aim(0.11, 1.9), aim(0.11, 1.9)]).toEqual([1, 0, 0, 1, 0, 1, 0]);
    wet.panesGiven++;
    expect(aim(0.11, 1.9)).toBe(1);
    // Without a camera, too: by the way it has gone alone.
    feed.aim({ x: 5, z: 0 }, null);
    expect(shown).toBe(5);
  });

  it("are sixteen at the most", () => {
    let count = 0;
    const many = Array.from({ length: 30 }, (_, i) => at(5 + i));
    new WetPaneFeed({ panesGiven: 1, panes: () => many, showPanes: (p: readonly unknown[]) => (count = p.length) } as unknown as ToonWetGround).aim({ x: 0, z: 0 }, AHEAD);
    expect(count).toBe(16);
  });
});

describe("a scrap of lawn on the wet street", () => {
  const laid = (surface: GroundEntry["surface"], side: number, codes: readonly number[] = [SURFACE_CODE.grass, SURFACE_CODE.grass, SURFACE_CODE.kerb]) => {
    const ground = new MeshSink();
    const quad = (code: number): void => ground.quad([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 }], { x: 0, y: 1, z: 0 }, [0.1, 0.4, 0.1, 1], undefined, [code, 0]);
    // A lawn of somebody else's before it.
    quad(SURFACE_CODE.grass);
    const from = ground.vertexCount;
    for (const code of codes) quad(code);
    paveScrap(ground, from, { surface, ring: rect(0, 0, side, 10) } as unknown as GroundEntry);
    return { codes: [0, 1, 2, 3].map((q) => ground.uvs2[8 * q]!), colors: [0, 1, 3].map((q) => ground.colors.slice(16 * q, 16 * q + 4)) };
  };

  it("is paved under 40 square metres, its kerb and the lawns before it left as they are", () => {
    const { grass, square, kerb } = SURFACE_CODE;
    const small = laid("grass", 3.99);
    expect(small.codes).toEqual([grass, square, square, kerb]);
    expect(small.colors).toEqual([[0.1, 0.4, 0.1, 1], [...SURFACE_COLOR.square], [0.1, 0.4, 0.1, 1]].map((c) => c.map((v) => near(v))));
    expect(laid("grass", 4.01).codes).toEqual([grass, grass, grass, kerb]);
    // The ring's way round is no matter, and what is no lawn keeps its own.
    expect(laid("grass", -3.99).codes).toEqual([grass, square, square, kerb]);
    expect(laid("sidewalk", 2).codes).toEqual([grass, grass, grass, kerb]);
  });

  it("is as large with its ring the other way round", () => {
    const ground = new MeshSink();
    ground.quad([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 }], { x: 0, y: 1, z: 0 }, [0, 0, 0, 1], undefined, [SURFACE_CODE.grass, 0]);
    const ring = rect(0, 0, 8, 10);
    for (const its of [ring, [...ring].reverse()]) paveScrap(ground, 0, { surface: "grass", ring: its } as unknown as GroundEntry);
    expect(ground.uvs2[0]).toBe(SURFACE_CODE.grass);
  });

  it("is nothing without its entry", () => {
    const ground = new MeshSink();
    expect(() => paveScrap(ground, 0, undefined)).not.toThrow();
  });
});
