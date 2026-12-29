import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { LUBLIN_CHUNKS, buildingView } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { POND, POND_CLOCK, PondClock } from "../src/npr/koi-pond";
import { shopWide } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { frameWallMeta, seedBin } from "../src/renderer/mapcity/facade-frame";
import { pondReach, pondWall } from "../src/renderer/mapcity/koi-wall";
import type { Stage } from "../src/renderer/stage";
import { venueBoards } from "../src/renderer/mapcity/venue-plan";
import { find, front, near } from "./facade2077-mesh";
import { nullRenderer } from "./fixtures/null-renderer";
import { functionText, glslProgram } from "./glsl-functions";

/** The aquarium in Neon Koi's windows (ADR-0143 P4): its wall, its water run on the CPU (`glsl-functions.ts`), its clock. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const facade = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const glsl = glslProgram(facade + helpers + ROOMS_GLSL, ["FACADE", "NEON", ROOMS]);

const koi = find("w66330644");
const wall = front(koi.f);
const WATER = frameWallMeta(koi.f, wall);
const PLAIN = frameWallMeta(koi.f, wall, false);
const WIDE = wall.bay * shopWide(seedBin(koi.f.style.seed));

interface Seen {
  readonly mask: number;
  readonly now: readonly number[];
  readonly glow: number;
}
interface From {
  readonly meta?: readonly number[];
  readonly dist?: number;
  readonly night?: number;
  readonly time?: number;
  /** Metres to the side per metre away. */
  readonly side?: number;
}
/** What the wall shows at q (m along it and up). */
const at = (q: readonly [number, number], { meta = WATER, dist = 6, night = 1, time = 7.3, side = 0 }: From = {}): Seen => {
  const l = Math.hypot(side, 1);
  const v = [-side / l, 0, 1 / l];
  const glass = glsl.call("facadeGlass", [[...q], [...meta], [0, 0, 1], v, dist, night, 0]);
  const g = glass.value as number[];
  const room = glsl.call("facadeRoom", [g, [0.3, 0.32, 0.36], [...q], [...meta], [0, 0, 1], v, [1, 0, 0], dist, night, glass.out["glow"] as number], { fogColor: [0.1, 0.085, 0.15], [POND_CLOCK]: time });
  return { mask: g[3]!, now: room.value as number[], glow: room.out["glow"] as number };
};
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const mean = (list: readonly (readonly number[])[]): number[] => [0, 1, 2].map((i) => list.reduce((s, c) => s + c[i]!, 0) / list.length);
/** Is this place in the frame of the bar's door, dark whatever stands behind it? */
const inDoor = (x: number, y: number): boolean => Math.abs(x - POND.door.u) < POND.door.half && y < POND.door.top;
/** The glass of the shop front `c` beside the door, on a grid. */
const pane = (c: number, from: From = {}, grain = 0.4): Seen[] => {
  const out: Seen[] = [];
  for (let x = 0.15; x < WIDE; x += grain) for (let y = 0.55; y < 3.4; y += grain) if (!inDoor(c * WIDE + x, y)) out.push(at([c * WIDE + x, y], from));
  return out.filter((s) => s.mask > 0.5);
};
/** How much the picture of the middle window changes in four seconds, seen from `dist`. */
const swimming = (dist: number): number => {
  let sum = 0;
  for (let x = 0.7; x < WIDE - 0.6; x += 0.45) for (const y of [0.9, 1.4, 1.9, 2.4]) sum += Math.abs(luma(at([WIDE + x, y], { dist }).now) - luma(at([WIDE + x, y], { dist, time: 11.3 }).now));
  return sum;
};

describe("the wall of the aquarium", () => {
  it("is Neon Koi's long front alone, of all the city's buildings", () => {
    expect(koi.f.walls.filter((w) => pondWall(koi.f, w))).toEqual([wall]);
    const looks = LUBLIN_CHUNKS.flatMap((c) => c.buildings).flatMap((b) => {
      const view = buildingView(b);
      return view.kind === "building" ? [view.look >>> 0] : [];
    });
    expect(looks.length).toBeGreaterThan(1000);
    expect(looks.filter((look) => pondWall({ b: { look } }, wall))).toHaveLength(1);
  });

  it("looks north, straight at the deptak, and is over twenty metres long", () => {
    expect([0.85, 0.95].map((nz) => pondWall(koi.f, { nz, length: 21 }))).toEqual([false, true]);
    expect([19.5, 20.5].map((length) => pondWall(koi.f, { nz: 1, length }))).toEqual([false, true]);
  });

  it("tells the shader of it in the seed's own bin, well apart from the other walls' marks and from the next bin", () => {
    for (const out of ["storey", "bay", "style", "shop", "seed"]) {
      const [a, b] = [WATER, PLAIN].map((meta) => glsl.call("facadeDecode", [[...meta], 0, 0, 0, 0, 0]).out[out] as number);
      expect(a, out).toBeCloseTo(b!, 6);
    }
    const spot = (meta: readonly number[]) => ((meta[1]! % 1) * 256) % 1;
    expect(spot(PLAIN)).toBeCloseTo(0.5, 6);
    // A wall without windows says so, the aquarium's place or not.
    for (const pond of [true, false]) expect(spot(frameWallMeta(koi.f, { ...wall, bay: 0 }, pond))).toBeCloseTo(0.8, 6);
    expect(spot(WATER)).toBeGreaterThan(0.2);
    expect(spot(WATER)).toBeLessThan(0.3);
    const pond = (y: number) => glsl.call("pondPane", [[WATER[0], (Math.floor(WATER[1]! * 256) + y) / 256], 0]).value;
    // A tenth of the bin to either side is still read right; 0.8 is a wall without windows.
    expect([0.15, 0.25, 0.35, 0.4, 0.5, 0.6, 0.8].map(pond)).toEqual([true, true, true, false, false, false, false]);
  });

  it("has it in the three windows of the bar and leaves the fourth, another's, as it was", () => {
    expect([0, 1, 2, 3].map((c) => glsl.call("pondPane", [[...WATER], c]).value)).toEqual([true, true, true, false]);
    expect(POND.panes * WIDE).toBeLessThan(wall.length);
    expect(pane(3)).toEqual(pane(3, { meta: PLAIN }));
    // The pane painted again over the fourth one takes another bay's picture, and none of them is the water.
    const { sink, blocks } = near(koi);
    const [again, more] = blocks.filter((b) => b.part === "pane");
    expect(more).toBeUndefined();
    // Out of the depth buffer's doubt, behind the thinnest bar of the frames.
    expect(again!.to).toBeGreaterThan(0.015);
    expect(again!.to).toBeLessThan(0.03);
    const over = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => {
      const [x, y, z] = [0, 1, 2].map((k) => sink.positions[i * 3 + k]!) as [number, number, number];
      return Math.abs(z - wall.a.z - again!.to) < 1e-6 && [again!.u0, again!.u1].some((u) => Math.abs(wall.a.x - x - u) < 1e-6) && [again!.y0, again!.y1].some((up) => Math.abs(y - koi.f.b.base - up) < 1e-6);
    });
    expect(over).toHaveLength(4);
    for (const i of over) expect(((sink.uvs2[i * 2 + 1]! % 1) * 256) % 1).toBeCloseTo(0.5, 6);
  });

  it("leaves the windows over it to the rooms: the upper floors' first three are what they are on any other wall", () => {
    const ground = (glsl.call("facadeDecode", [[...WATER], 0, 0, 0, 0, 0]).out["storey"] as number) * 1.25;
    const above = (meta: readonly number[]): Seen[] =>
      [1, 2].flatMap((row) => [0, 1, 2].flatMap((c) => [0.35, 0.5, 0.65].flatMap((x) => [0.4, 0.55].map((y) => at([(c + x) * wall.bay, ground + (row - 1 + y) * koi.f.storey], { meta })))));
    const seen = above(WATER);
    expect(seen.filter((s) => s.mask > 0.5).length).toBeGreaterThan(24);
    expect(seen).toEqual(above(PLAIN));
  });

  it("sends the bank's board off its windows, over the bank's own", () => {
    const [board, more] = venueBoards(koi.f);
    expect(more).toBeUndefined();
    expect(board!.wall).toBe(wall);
    // The board ends clear of the third window's glass (a twentieth of a front from its edge) and hangs about the fourth's middle.
    expect(board!.u - board!.width / 2).toBeGreaterThan(2.95 * WIDE);
    expect(Math.abs(board!.u - 3.5 * WIDE)).toBeLessThan(0.45);
    expect(pondReach(koi.f, wall, 5)! / 5).toBeCloseTo(2.9, 6);
    expect(pondReach(koi.f, { nz: 0, length: 21 }, 5)).toBeNull();
  });
});

describe("the water behind the panes", () => {
  it("is turquoise and about 0.6 bright at night, two thirds of it by day, in each of the three windows", () => {
    for (const c of [0, 1, 2]) {
      const [night, day] = [1, 0].map((n) => mean(pane(c, { night: n }).map((s) => s.now))) as [number[], number[]];
      expect(luma(night), `${c}`).toBeGreaterThan(0.55);
      expect(luma(night), `${c}`).toBeLessThan(0.68);
      expect(luma(day) / luma(night), `${c}`).toBeGreaterThan(0.6);
      expect(luma(day) / luma(night), `${c}`).toBeLessThan(0.72);
      for (const [r, g, b] of [night, day]) expect([g! > 2 * r!, b! > g!]).toEqual([true, true]);
    }
  });

  it("is lit day and night: no shutter comes down over it", () => {
    // On walls of other seeds: the fronts whose shutter is down at night, had they the aquarium.
    let dark = 0;
    for (let bin = 0; bin < 40; bin++) {
      const [on, off] = [0.25, 0.5].map((spot) => [WATER[0], Math.floor(WATER[1]!) + (bin + spot) / 256] as const);
      for (const c of [0, 1, 2]) {
        const wide = 2.6625 * shopWide((bin + 0.5) / 256);
        const q = [(c + 0.3) * wide, 1.7] as const;
        if (at(q, { meta: off! }).glow > 0) continue;
        dark++;
        const seen = [0.2, 0.3, 0.4, 0.6, 0.7, 0.8].flatMap((x) => [1.2, 2.1].flatMap((y) => (inDoor((c + x) * wide, y) ? [] : [at([(c + x) * wide, y], { meta: on! })])));
        expect(seen.every((s) => s.mask > 0.5 && s.glow === 1), `${bin} ${c}`).toBe(true);
        expect(luma(mean(seen.map((s) => s.now))), `${bin} ${c}`).toBeGreaterThan(0.35);
      }
    }
    expect(dark).toBeGreaterThan(5);
    expect(at([WIDE + 1.5, 1.7], { night: 0 }).glow).toBe(1);
  });

  it("moves whole up to 70 m, half of it halfway to 120, and is flat water from there on, still turquoise", () => {
    const whole = swimming(60);
    expect(whole).toBeGreaterThan(1);
    expect(swimming(69) / whole).toBeGreaterThan(0.9);
    const half = swimming(95) / whole;
    expect(half).toBeGreaterThan(0.35);
    expect(half).toBeLessThan(0.65);
    expect(swimming(116)).toBeGreaterThan(0);
    expect(swimming(120.5)).toBe(0);
    // Bluer than the shop's cyan light, whose pane it is on every other wall.
    const red = (meta: readonly number[]): number => {
      const [r, g] = at([WIDE + 1.4, 1.6], { dist: 400, meta }).now;
      return r! / g!;
    };
    expect(red(WATER)).toBeLessThan(0.28);
    expect(red(PLAIN)).toBeGreaterThan(0.33);
  });

  it("has carp in it, coral and pale, that turn back out of sight past the pane's edge", () => {
    const seen = [7.3, 20].flatMap((time) => pane(1, { time }, 0.3).map((s) => s.now));
    expect(seen.filter(([r, g, b]) => r! > 0.7 && g! < 0.5 && b! < 0.5).length).toBeGreaterThan(3);
    // The largest carp, its nose at one side and its tail at the other, whichever way its tail beats.
    const big = POND.carp[0] + POND.carp[1];
    const inside = (x: number) => Array.from({ length: 41 }, (_, i) => -0.2 + i * 0.01).some((y) => [0, 0.6, 1.2].some((beat) => (glsl.call("pondCarp", [[x / big, y], beat]).value as number) < 0));
    expect([-0.7, 0.4].map(inside)).toEqual([true, true]);
    for (const x of [POND.past + 0.01, POND.past + 0.1]) expect([-x, x].map(inside)).toEqual([false, false]);
    // No longer away than it must: the water is not left empty.
    expect(POND.past).toBeLessThan(1);
    expect(big).toBeGreaterThan(2);
    expect(big).toBeLessThan(3);
  });

  it("has its carp swim nose first, both ways, at 0.18 to 0.38 metres a second", () => {
    // Each carp's outline is asked for the point in the carp's own frame, its nose at +x: read there instead of drawn.
    let told: number[] = [];
    const asked = glslProgram(`${facade}${helpers}${ROOMS_GLSL}\nfloat pondCarp(vec2 p, float beat) { return told(p); }`, ["FACADE", "NEON", ROOMS], { told: (p) => told.push((p as number[])[0]!) && 1 });
    const own = (x: number, time: number, id: number): number[] => {
      told = [];
      asked.call("pondWater", [[x, 0], [0, 0], [5, 3], id, 0.01, 6, 1], { [POND_CLOCK]: time });
      return told;
    };
    const ways = new Set<number>();
    const lap = 5 + 2 * POND.past;
    const speeds = [0, 1, 2].flatMap((id) => {
      const [here, beside, later] = [own(0, 7.3, id), own(0.1, 7.3, id), own(0, 7.4, id)];
      expect(here).toHaveLength(7);
      return here.map((x, i) => {
        // Its own x grows along the pane where its nose points; a still point falls back along it as it swims on.
        const nose = (beside[i]! - x) / 0.1;
        ways.add(Math.sign(nose));
        const swum = (x - later[i]!) / Math.abs(nose);
        // One that came in again at the other edge meanwhile swam a lap less than it seems.
        return (swum - lap * Math.round(swum / lap)) / 0.1;
      });
    });
    expect(ways).toEqual(new Set([-1, 1]));
    expect(Math.min(...speeds)).toBeGreaterThan(0.18);
    expect(Math.min(...speeds)).toBeLessThan(0.23);
    expect(Math.max(...speeds)).toBeGreaterThan(0.33);
    expect(Math.max(...speeds)).toBeLessThan(0.38);
  });
});

describe("the aquarium's clock", () => {
  const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
  const parts = (r: BabylonRenderer) => r as unknown as { stage: Stage; materials: BabylonRenderer["materials"] };
  /** The seconds the facades' program was last given. */
  const seconds = (m: ShaderMaterial): number | undefined => (m as unknown as { _floats: Record<string, number> })._floats[POND_CLOCK];

  it("goes by the figures' clock, so it stands in a pause and in a frozen game, and in a reference still", () => {
    const r = nullRenderer({ look: FULL });
    const m = parts(r).materials.get("facade");
    const start = seconds(m)!;
    expect(start).toBeGreaterThan(0);
    r.frame(0.1, 0.1, 0.1);
    expect(seconds(m)).toBeCloseTo(start + 0.1, 9);
    r.frame(0.1, 0, 0);
    expect(seconds(m)).toBeCloseTo(start + 0.1, 9);
    r.frame(0.1, 0.05, 0);
    expect(seconds(m)).toBeCloseTo(start + 0.15, 9);
    const still = nullRenderer({ look: FULL }, { reference: true } as Partial<Stage["options"]>);
    const held = parts(still).materials.get("facade");
    still.frame(0.1, 0.1, 0.1);
    expect(seconds(held)).toBe(start);
  });

  it("is a uniform of the facades with the rooms alone, on a phone too", () => {
    const told = (look: RendererOptions["look"], quality: "low" | "medium", preset: "facade" | "mapGround") => {
      const m = parts(nullRenderer(look ? { look } : {}, { quality })).materials.get(preset);
      return [m.options.uniforms.includes(POND_CLOCK), seconds(m) !== undefined];
    };
    expect(told(FULL, "medium", "facade")).toEqual([true, true]);
    expect(told(FULL, "low", "facade")).toEqual([true, true]);
    expect(told(FULL, "medium", "mapGround")).toEqual([false, false]);
    expect(told(undefined, "medium", "facade")).toEqual([false, false]);
    expect(told({ ...FULL!, rooms: false }, "medium", "facade")).toEqual([false, false]);
  });

  it("sets nothing on a frame with no time in it, and none without the facades", () => {
    const set: number[] = [];
    const m = { setFloat: (_: string, v: number) => set.push(v) } as unknown as ShaderMaterial;
    let drawn: ShaderMaterial | null = null;
    const clock = new PondClock(() => drawn);
    clock.update(1);
    drawn = m;
    clock.update(0);
    expect(set).toEqual([]);
    clock.update(0.5);
    clock.update(0.5);
    expect(set[1]! - set[0]!).toBeCloseTo(0.5, 9);
  });
});
