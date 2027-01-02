import { describe, expect, it } from "vitest";
import { DISTRICT_PALETTES } from "../src/npr/district-palette";
import type { NeonSource } from "../src/npr/neon-field";
import { shopLight, shopWide } from "../src/npr/shop-fronts";
import { MeshSink, type Vec } from "../src/renderer/mesh-sink";
import { type MapBuilding, facadeFrame, seedBin } from "../src/renderer/mapcity/facade-frame";
import { ROD_SEED } from "../src/renderer/mapcity/neon-curtain";
import { lampSources, neonOf, propSources, shopSources, signSources, tubeColour } from "../src/renderer/mapcity/neon-sources";
import { walls } from "../src/renderer/mapcity/facade-plan";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { LAMP_SEED, LANTERN_SEED, MAP_SIGN_KIND, NEAR_ONLY } from "../src/renderer/mapcity/sign-plan";

/** What the city's lights give to the light in the air (ADR-0143 P1d-2), read off the quads they are drawn with. */

const K = MAP_SIGN_KIND;
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
interface Board {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly w: number;
  readonly h: number;
  readonly kind?: number;
  readonly seed?: number;
  readonly color?: readonly [number, number, number];
  readonly n?: Vec;
}
/** Upright quads from their low corner along x, looking at -z. */
const drawn = (...boards: readonly Board[]): MeshSink => {
  const sink = new MeshSink();
  for (const { x = 0, y = 0, z = 0, w, h, kind = K.board, seed = 0, color = [1, 1, 1], n = { x: 0, y: 0, z: -1 } } of boards) {
    sink.quad([{ x, y, z }, { x: x + w, y, z }, { x: x + w, y: y + h, z }, { x, y: y + h, z }], n, [color[0], color[1], color[2], 1], undefined, [seed, kind]);
  }
  return sink;
};
const of = (...boards: readonly Board[]): NeonSource[] => signSources(drawn(...boards), null);

describe("a board's light", () => {
  it("is 0.42 times a half and 0.35 a square metre more, one and a half at the most, 75 cm before it", () => {
    const [far, close] = of({ x: 4, y: 3, z: 2, w: 1, h: 1, color: [1, 0.5, 0] });
    expect(far).toEqual({ x: near(4.5), y: near(3.5), z: near(1.25), color: [1, near(0.5 ** 2.2), 0], power: near(0.42 * 0.85), reach: 7, n: [near(0), near(0), -1] });
    expect(close).toEqual({ ...far, power: near(0.42 * 0.85 * 3.3), reach: 3.2 });
    // A letter of a quarter of a metre is as much weaker.
    expect(of({ w: 0.5, h: 0.5 })[0]!.power).toBeCloseTo(0.42 * 0.25 * 0.85, 5);
    expect(of({ w: 1.68, h: 1.68 })[0]!.power).toBeCloseTo(0.42 * (0.5 + 0.35 * 1.68 ** 2), 5);
    expect(of({ w: 1.7, h: 1.7 })[0]!.power).toBeCloseTo(0.42 * 1.5, 5);
    expect(of({ w: 2.5, h: 2.5 })[0]!.power).toBeCloseTo(0.42 * 1.5, 5);
  });

  it("is one for every 1.7 m of it, and one for the letters that stand as close", () => {
    expect([2.5, 2.6, 3.4, 5.1].map((w) => of({ w, h: 1 }).length / 2)).toEqual([1, 2, 2, 3]);
    expect([2.5, 2.6].map((h) => of({ w: 1, h }).length / 2)).toEqual([1, 2]);
    const letters = of({ x: 0.1, w: 0.4, h: 0.8 }, { x: 0.7, w: 0.4, h: 0.8 });
    expect(letters).toHaveLength(2);
    expect(letters[0]).toMatchObject({ x: near(0.6), power: near(0.42 * 0.64 * 0.85) });
    // Not of another colour, nor on the other side of the board.
    expect(of({ x: 0.1, w: 0.4, h: 0.8 }, { x: 0.7, w: 0.4, h: 0.8, color: [1, 0, 0] })).toHaveLength(4);
    expect(of({ w: 1, h: 1 }, { w: 1, h: 1, n: { x: 0, y: 0, z: 1 } })).toHaveLength(4);
  });

  it("is none of the streaks, the beams, the mist, the glass, the small print and the blinking strips, nor of a lamp's bloom", () => {
    for (const kind of [K.name, K.reflection, K.beam, K.mist, K.strobe, K.glass]) expect(of({ w: 1, h: 1, kind })).toEqual([]);
    expect(of({ w: 1, h: 1, kind: K.tube, seed: LAMP_SEED })).toEqual([]);
    for (const kind of [K.board, K.blade, K.disc, K.ad, K.venue, K.glyph, K.screen]) {
      expect(of({ w: 1, h: 1, kind })).toHaveLength(2);
      // One drawn from near by alone lights as well.
      expect(of({ w: 1, h: 1, kind: kind + NEAR_ONLY.kind })).toEqual(of({ w: 1, h: 1, kind }));
    }
    // And is told apart as the others are.
    for (const kind of [K.mist, K.tube, K.holo]) expect(of({ w: 1, h: 1, kind: kind + NEAR_ONLY.kind })).toEqual(of({ w: 1, h: 1, kind }));
  });

  it("is of a hologram 0.45 as strong, and no stronger close by", () => {
    for (const kind of [K.holo, K.holoPanel]) expect(of({ w: 1, h: 1, kind })).toEqual([{ ...of({ w: 1, h: 1 })[0]!, power: near(0.42 * 0.85 * 0.45) }]);
  });

  it("skips what is no quad, and goes on with the next one", () => {
    const sink = new MeshSink();
    const all = drawn({ w: 1, h: 1 }, { x: 10, w: 1, h: 1 });
    sink.append(all);
    sink.indices.splice(0, 3);
    expect(signSources(sink, null).map((s) => s.x)).toEqual([near(10.5), near(10.5)]);
  });
});

describe("a tube's light", () => {
  const tube = (more: Partial<Board> = {}): Board => ({ y: 9, z: 5, w: 4, h: 0.1, kind: K.tube, ...more });

  it("is one every two metres of it, a little under and before it, and as much weaker of a short piece", () => {
    const [a, b, ...rest] = of(tube());
    expect(rest).toEqual([]);
    expect(a).toEqual({ x: near(1), y: near(9.05 - 0.3), z: near(4.3), color: [1, 1, 1], power: 0.26, reach: 4.4 });
    expect(b!.x).toBeCloseTo(3, 5);
    expect([2.9, 3.1, 6].map((w) => of(tube({ w })).length)).toEqual([1, 2, 3]);
    expect(of(tube({ w: 0.5 }))[0]!.power).toBeCloseTo(0.26 / 4, 5);
    expect(of(tube({ w: 1.9 }))[0]!.power).toBeCloseTo(0.26 * 0.95, 5);
    // One that stands goes along its height.
    expect(of(tube({ w: 0.1, h: 4 })).map((s) => s.y)).toEqual([near(9.7), near(11.7)]);
  });

  it("goes 70% over to the nearer neon of its district, as the dusk draws it", () => {
    const neon = ["#ff0000", "#0000ff"] as const;
    expect(tubeColour([0.9, 0.3, 0.3], neon)).toEqual([near(0.9), near(0.09), near(0.09)]);
    expect(tubeColour([0.3, 0.3, 0.9], neon)).toEqual([near(0.09), near(0.09), near(0.9)]);
    expect(tubeColour([0.9, 0.3, 0.3], null)).toEqual([0.9, 0.3, 0.3]);
    expect(signSources(drawn(tube({ color: [0.9, 0.3, 0.3] })), neon)[0]!.color).toEqual([near(0.9 ** 2.2), near(0.09 ** 2.2), near(0.09 ** 2.2)]);
    // A board keeps its own.
    expect(signSources(drawn({ w: 1, h: 1, color: [0.9, 0.3, 0.3] }), neon)[0]!.color[1]).toBeCloseTo(0.3 ** 2.2, 5);
    expect(neonOf("kanal")).toBe(DISTRICT_PALETTES.kanal.neon);
    expect(neonOf(null)).toBe(DISTRICT_PALETTES["shinsekai-7"].neon);
  });
});

describe("the light of a rod and a lantern", () => {
  it("is one for all its sides, all round", () => {
    const sides = (seed: number, h: number): Board[] => [{ x: 1.1, z: 1.1, w: 0.1, h, kind: K.tube, seed, color: [0, 1, 0] }, { x: 1.1, z: 1.2, w: 0.1, h, kind: K.tube, seed, color: [0, 1, 0], n: { x: 0, y: 0, z: 1 } }];
    expect(of(...sides(ROD_SEED, 1))).toEqual([{ x: near(1.15), y: near(0.5), z: near(1.15), color: [0, 1, 0], power: 0.183, reach: 6, by: "rod", hangs: true }]);
    for (const seed of [LANTERN_SEED.pane, LANTERN_SEED.flat]) expect(of(...sides(seed, 0.4))).toEqual([{ x: near(1.15), y: near(0.2), z: near(1.15), color: [0, 1, 0], power: 0.1, reach: 3.8, hangs: true }]);
  });
});

describe("what of the rods and the lanterns is one", () => {
  const piece = (seed: number, x: number, y: number): Board => ({ x: x - 0.05, y, z: 1.1, w: 0.1, h: 0.5, kind: K.tube, seed });
  const lights = (seed: number, ...at: readonly (readonly [number, number])[]) => of(...at.map(([x, y]) => piece(seed, x, y))).length;

  it("is what stands in the same 40 cm: the panes of a lantern, and not the lantern beside it", () => {
    for (const seed of [LANTERN_SEED.pane, LANTERN_SEED.flat]) {
      expect(lights(seed, [1.25, 0], [1.55, 0])).toBe(1);
      expect(lights(seed, [1.25, 0], [1.65, 0])).toBe(2);
    }
  });

  it("is a rod's pieces to 1.6 m up it", () => {
    expect(lights(ROD_SEED, [1.25, 0], [1.25, 1])).toBe(1);
    expect(lights(ROD_SEED, [1.25, 0], [1.25, 1.5])).toBe(2);
  });
});

describe("the light of the shop fronts", () => {
  const rect = (x0: number, z0: number, x1: number, z1: number) => cleanRing([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);
  const frame = (extra: Partial<MapBuilding> = {}) => facadeFrame({ id: 1, ring: rect(0, 0, 18, 12), base: 2, foot: 2, height: 16, levels: 4, use: "residential", look: 1235, roof: 4, shopfront: true, ...extra }, () => null);

  it("is one every three metres of a front, 1.3 m before the wall and up it, in the front's own colour; none from a shutter", () => {
    const f = frame();
    const all = shopSources([f]);
    const wall = f.walls.find((w) => w.length > 17 && w.nz < 0)!;
    const its = all.filter((s) => s.n![2] < -0.5);
    const seed = seedBin(f.style.seed);
    const wide = wall.bay * shopWide(seed);
    // The last front may be half a one.
    const lit = Array.from({ length: Math.ceil(wall.length / wide - 0.01) }, (_, c) => c).flatMap((c) => Array.from({ length: Math.max(1, Math.round((Math.min((c + 1) * wide, wall.length) - c * wide) / 3)) }, () => shopLight(seed, c)).filter((x) => x !== null));
    expect(lit.length).toBeGreaterThan(0);
    expect(its.map((s) => s.color)).toEqual(lit.map((c) => c.map((v) => near(v ** 2.2))));
    const each = wide / Math.max(1, Math.round(wide / 3));
    // Along the wall from its start, two to a whole front and one to the half that is left.
    expect(its.map((s) => s.x)).toEqual([9, 27, 45, 63, 81, 99, 117].map((x) => near(x / 7)));
    expect(its[0]).toEqual({ x: near(9 / 7), y: near(2 + 1.3), z: near(wall.a.z - 1.3), color: expect.any(Array) as unknown, power: near((2.2 * each) / 3), reach: 8, n: [wall.nx, 0, wall.nz], by: expect.stringMatching(/^(shop|venue)$/) as string });
  });

  it("falls before the very front of the drawn wall whose colour it has", () => {
    const colours = new Set<string>();
    for (const look of [1235, 7, 90, 411, 2024, 5000, 3]) {
      const f = frame({ look });
      const sink = new MeshSink();
      walls(sink, f, f.eave, [1, 1, 1, 1], "upper");
      const seed = seedBin(f.style.seed);
      for (const s of shopSources([f])) {
        const wall = f.walls.find((w) => w.nx === s.n![0] && w.nz === s.n![2])!;
        // The wall's quad, whose texture the shader counts the fronts by: how far along it the light is.
        const v = Array.from({ length: sink.positions.length / 12 }, (_, q) => 4 * q).find((q) => Math.abs(sink.normals[3 * q]! - wall.nx) + Math.abs(sink.normals[3 * q + 2]! - wall.nz) < 1e-6)!;
        const [ax, az, bx, bz] = [0, 2, 3, 5].map((k) => sink.positions[3 * v + k]!) as [number, number, number, number];
        const t = ((s.x - ax) * (bx - ax) + (s.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2);
        expect((s.x - ax) * wall.nx + (s.z - az) * wall.nz, `${look} before its wall`).toBeCloseTo(1.3, 1);
        const u = sink.uvs[2 * v]! + (sink.uvs[2 * v + 2]! - sink.uvs[2 * v]!) * t;
        const drawn = shopLight(seed, Math.floor(u / (wall.bay * shopWide(seed))));
        expect(drawn && drawn.map((c) => near(c ** 2.2)), `${look} at ${s.x}, ${s.z}`).toEqual(s.color);
        colours.add(s.color.join());
      }
    }
    expect(colours.size).toBeGreaterThan(2);
  });

  it("is a venue's where it is cyan and a shop's where not, and of a front that is cut short as much weaker", () => {
    const kinds = new Set<string>();
    for (const look of [1235, 7, 90, 411, 2024, 5000, 3]) {
      const f = frame({ look });
      for (const s of shopSources([f])) {
        const cyan = Math.abs(s.color[0] - 0.35 ** 2.2) < 1e-9;
        expect(s.by).toBe(cyan ? "venue" : "shop");
        kinds.add(s.by!);
        if (s.color[0] > 0.75 && s.color[2] > s.color[1]) kinds.add(`pink ${s.by}`);
      }
      // All the light of a wall is 2.2 for every three metres of its open fronts.
      const [seed, open] = [seedBin(f.style.seed), f.walls.filter((w) => w.bay > 0 && w.length >= 3)];
      const metres = open.reduce((sum, w) => {
        const wide = w.bay * shopWide(seed);
        return sum + Array.from({ length: Math.ceil(w.length / wide - 0.01) }, (_, c) => (shopLight(seed, c) ? Math.min((c + 1) * wide, w.length) - c * wide : 0)).reduce((a, b) => a + b, 0);
      }, 0);
      expect(shopSources([f]).reduce((sum, s) => sum + s.power, 0)).toBeCloseTo((2.2 * metres) / 3, 5);
    }
    expect(kinds).toEqual(new Set(["venue", "shop", "pink shop"]));
  });

  it("is none of a house without them, one that is lifted, and a wall under three metres", () => {
    expect(shopSources([frame({ shopfront: false })])).toEqual([]);
    const lifted = frame();
    expect(shopSources([{ ...lifted, b: { ...lifted.b, lifted: true } }])).toEqual([]);
    const short = (length: number) => shopSources([{ ...lifted, walls: [{ ...lifted.walls[0]!, length }] }]).length;
    expect([2.99, 3.01].map(short)).toEqual([0, 1]);
    // A wall that a neighbour hides, too.
    expect(shopSources([{ ...lifted, walls: lifted.walls.map((w) => ({ ...w, blind: true, hiddenTo: 100 })) }])).toEqual([]);
  });
});

describe("the light of the game's own signs and lamps", () => {
  const light = (x: number, z: number) => ({ position: { x, y: 4, z }, color: "#ff8000" });
  const orange = [1, near((128 / 255) ** 2.2), 0];

  it("is of a sign 5.4 times a board's and reaches 11 m, 1.8 times as strong close by, along the wall it is on", () => {
    // 3.4 by 1 m on a wall that looks at -z: the point light is 1.2 m before it.
    const all = propSources({ kind: "neon", size: { x: 3.4, y: 1, z: 0.1 } }, light(10, -1.2), { x: 10, y: 4, z: 0 });
    const power = 5.4 * 0.42 * (0.5 + 0.35 * 1.7);
    expect(all).toHaveLength(4);
    expect(all.map((s) => s.x).sort((a, b) => a - b)).toEqual([9.15, 9.15, 10.85, 10.85].map((x) => near(x)));
    expect(all[0]).toEqual({ x: expect.any(Number) as number, y: 4, z: near(-0.75), color: orange, power: near(power), reach: 11, n: [0, 0, -1], by: "own" });
    expect(all[1]).toEqual({ ...all[0]!, power: near(1.8 * power), reach: 3.2 });
    expect(propSources({ kind: "neon", size: { x: 0.1, y: 3.4, z: 1 } }, light(1.2, 0), { x: 0, y: 4, z: 0 }).map((s) => [s.x, s.y])).toEqual([3.15, 3.15, 4.85, 4.85].map((y) => [near(0.75), near(y)]));
    expect(propSources({ kind: "neon", size: { x: 2.5, y: 2.5, z: 0.1 } }, light(0, -1.2), { x: 0, y: 4, z: 0 })[0]!.power).toBeCloseTo(5.4 * 0.42 * 1.5, 4);
  });

  it("is of a lamp a street lamp's: 0.9, for 14 m, all round", () => {
    expect(propSources({ kind: "lamp" }, light(3, 5), { x: 3, y: 1, z: 5 })).toEqual([{ x: 3, y: 4, z: 5, color: orange, power: 0.9, reach: 14, by: "lamp" }]);
    expect(lampSources([{ x: 1, y: 6, z: 2, color: [0.5, 1, 0] }])).toEqual([{ x: 1, y: 6, z: 2, color: [near(0.5 ** 2.2), 1, 0], power: 0.9, reach: 14, by: "lamp" }]);
  });
});
