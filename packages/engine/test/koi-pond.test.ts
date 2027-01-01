import type { ViewDescriptor } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Scene } from "@babylonjs/core/scene";
import { WORLD_SCENERY } from "@seki/sim";
import { LUBLIN_CHUNKS, buildingView } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { POND, POND_CLOCK, PondClock } from "../src/npr/koi-pond";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { shopWide } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WORN } from "../src/npr/wall-wear";
import { wetTraceFragment } from "../src/npr/wet-mirror";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { MeshSink } from "../src/renderer/mesh-sink";
import { giveCellNeon } from "../src/renderer/mapcity/cell-neon";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { shopPanes } from "../src/renderer/mapcity/neon-sources";
import { frameWallMeta, seedBin } from "../src/renderer/mapcity/facade-frame";
import { pondHouse, pondReach, pondWall } from "../src/renderer/mapcity/koi-wall";
import type { Stage } from "../src/renderer/stage";
import { venueBoards } from "../src/renderer/mapcity/venue-plan";
import { find, front, near } from "./facade2077-mesh";
import { nullRenderer } from "./fixtures/null-renderer";
import { functionText, glslProgram } from "./glsl-functions";
import { EYES, band, dot, film, glow, mix, strip } from "./wet-look";
import { WATER as PUDDLE, STONE, type WetScene, light, streetAt, traced } from "./wet-scene";

/** Before Neon Koi (world m): the shop windows ask where they stand since the clinic's share one light (`shopLine`). */
const BY_THE_BAR = [357, 1.6, -100];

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
  const glass = glsl.call("facadeGlass", [[...q], [...meta], [0, 0, 1], v, dist, night, 0], { vWorldPos: BY_THE_BAR });
  const g = glass.value as number[];
  const room = glsl.call("facadeRoom", [g, [0.3, 0.32, 0.36], [...q], [...meta], [0, 0, 1], v, [1, 0, 0], dist, night, glass.out["glow"] as number], { vWorldPos: BY_THE_BAR, fogColor: [0.1, 0.085, 0.15], [POND_CLOCK]: time });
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

describe("the bar's front as the city draws it", () => {
  const { door } = POND;
  const house = WORLD_SCENERY.find(({ view }) => view.kind === "building" && pondHouse({ b: view }))!;
  /** The front's quads in the cell's far or near mesh: metres along it and up from the ground floor, by how much the shader's metres along are more, and what it is told of the wall. */
  const drawn = (look: CityLook, quality: "low" | "high", mesh: "map-far" | "map-near") => {
    const scene = new Scene(new NullEngine());
    const city = new MapCity({ scene, materials: new ToonMaterials(scene, NIGHT_RIG, null, look), shadow: null, quality, signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    city.spawn(1, house.view as ViewDescriptor as MapView, house.at);
    city.flush();
    city.update(0.016, { x: 315, y: 2, z: -80 }, false);
    const m = city.meshes.find((x) => x.name.startsWith(mesh))!;
    const [p, n, uv, uv2] = (["position", "normal", "uv", "uv2"] as const).map((kind): ArrayLike<number> => m.getVerticesData(kind)!) as [ArrayLike<number>, ArrayLike<number>, ArrayLike<number>, ArrayLike<number>];
    const quads: { readonly u: readonly [number, number]; readonly y: readonly [number, number]; readonly shift: number; readonly meta: readonly number[] }[] = [];
    for (let v = 0; v + 3 < p.length / 3; v++) {
      // A quad of the wall: its foot from its start on, then its top.
      const own = [0, 1, 2, 3].map((k) => v + k);
      if (!own.every((i) => Math.abs(p[3 * i + 2]! - wall.a.z) < 1e-4 && n[3 * i + 2]! > 0.99 && uv2[2 * i]! > 1)) continue;
      const [u, y] = [own.map((i) => wall.a.x - p[3 * i]!), own.map((i) => p[3 * i + 1]! - koi.f.b.base)];
      quads.push({ u: [Math.min(...u), Math.max(...u)], y: [Math.min(...y), Math.max(...y)], shift: uv[2 * own[u.indexOf(Math.min(...u))]!]! - Math.min(...u), meta: [uv2[2 * v]!, uv2[2 * v + 1]!] });
      v += 3;
    }
    scene.dispose();
    return quads;
  };
  /** The facades' program of a look, asked for the number of the window it paints water in. */
  const program = (look: CityLook) => glslProgram(`${facade}${helpers}${ROOMS_GLSL}\nvec3 pondWater(vec2 q, vec2 s, vec2 size, float id, float px, float dist, float show) { return vec3(told(id)); }`, ["FACADE", "NEON", ROOMS, ...(look.facades ? [WORN] : [])], { told: (id) => ((painted = id as number), 0) });
  let painted: number | null = null;
  /** What the wall shows u metres along it and y up: a window's water by its number, the door's dark frame, another pane, or no glass. */
  const seen = (asked: ReturnType<typeof program>, quads: ReturnType<typeof drawn>, u: number, y: number): number | "dark" | "pane" | "wall" => {
    const [q, more] = quads.filter((x) => u > x.u[0] && u < x.u[1] && y > x.y[0] && y < x.y[1]);
    expect([q === undefined, more], `one wall at ${u}, ${y}`).toEqual([false, undefined]);
    const place = [u + q!.shift, y];
    const glass = asked.call("facadeGlass", [place, [...q!.meta], [0, 0, 1], [0, 0, 1], 6, 1, 0], { vWorldPos: BY_THE_BAR });
    if ((glass.value as number[])[3]! < 0.5) return "wall";
    painted = null;
    const room = asked.call("facadeRoom", [glass.value, [0.3, 0.32, 0.36], place, [...q!.meta], [0, 0, 1], [0, 0, 1], [1, 0, 0], 6, 1, glass.out["glow"] as number], { vWorldPos: BY_THE_BAR, fogColor: [0.1, 0.085, 0.15], [POND_CLOCK]: 7.3 });
    return painted ?? (room.out["glow"] === 0 && luma(room.value as number[]) < 0.06 ? "dark" : "pane");
  };
  const LOOKS: Readonly<Record<string, CityLook>> = {
    okna: { ...TODAY_LOOK, rooms: true },
    full: { ink: true, rooms: true, towers: true, facades: false, dusk: true, paint: false, neons: true, wet: true, figures: false },
    "full,elewacje": { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: false, neons: true, wet: true, figures: false },
  };

  for (const [name, look] of Object.entries(LOOKS)) for (const quality of ["high", "low"] as const) for (const mesh of ["map-far", "map-near"] as const) {
    it(`has water in the bar's three windows alone, none in the bank's, and a dark frame over the door: ${name}, ${quality}, ${mesh}`, () => {
      const [asked, quads] = [program(look), drawn(look, quality, mesh)];
      const places = Array.from({ length: 70 }, (_, i) => 0.15 + i * 0.3).filter((u) => Math.abs((u / WIDE) % 1 - 0.5) < 0.44);
      const number = (u: number) => (u < POND.panes * WIDE ? Math.floor(u / WIDE) : "pane");
      for (const y of [2.2, 3]) expect(places.map((u) => seen(asked, quads, u, y))).toEqual(places.map(number));
      // Beside the door too, up to its frame, and no water in the frame, whose slit over the opening the doorway's lintel hides.
      const beside = places.filter((u) => Math.abs(u - door.u) > door.half + 0.05);
      expect(beside.map((u) => seen(asked, quads, u, 1))).toEqual(beside.map(number));
      for (const u of [door.u - 1, door.u + 0.3, door.u + 1]) expect(seen(asked, quads, u, door.top - 0.05), `${u}`).toBe("dark");
      for (const u of [door.u - door.half + 0.05, door.u + door.half - 0.05]) for (const y of [0.6, 1.5]) expect(seen(asked, quads, u, y), `${u}`).toBe("dark");
    });
  }

  it("has the shop fronts beside the door as they were in the player's game, whose windows show nothing behind them", () => {
    for (const mesh of ["map-far", "map-near"] as const) {
      const after = drawn(TODAY_LOOK, "high", mesh).find((q) => q.u[0] > door.u && q.y[0] < 0)!;
      expect(after.shift + after.u[0]).toBeCloseTo(0, 4);
    }
  });

  it("lights the street from the windows where they are drawn, counted on past the door with the aquarium as with the fronts of 2077", () => {
    const given = (look: Partial<CityLook>, f = koi.f) => {
      let panes: unknown = null;
      giveCellNeon({ neon: { field: { give: () => undefined } }, dusk: { on: true }, wet: { givePanes: (_: string, p: unknown) => void (panes = p) }, cityLook: { ...TODAY_LOOK, wet: true, ...look } } as unknown as ToonMaterials, { key: "2:-1", bounds: { minX: 256, maxX: 384, minZ: -128, maxZ: 0 }, frames: [f] } as unknown as Parameters<typeof giveCellNeon>[1], new MeshSink());
      return panes;
    };
    const [on, anew] = [true, false].map((v) => shopPanes([koi.f], () => v));
    expect(on).not.toEqual(anew);
    expect([given({ rooms: true }), given({ facades: true }), given({ rooms: true, facades: true }), given({})]).toEqual([on, on, on, anew]);
    // Another house without a front of 2077 counts anew whatever its windows show.
    const other = { ...koi.f, b: { ...koi.f.b, look: koi.f.b.look ^ 1, id: 1 } };
    expect(given({ rooms: true }, other)).toEqual(shopPanes([other], () => false));
  });

  it("gives a phone's street 1.45 times the aquarium's light in panes 88% as wide, twice of it on mere stone, and of no other front", () => {
    const [water, same] = [koi.f, { ...koi.f, b: { ...koi.f.b, look: koi.f.b.look ^ 1 } }].map((f) => shopPanes([f], () => true)) as [ReturnType<typeof shopPanes>, ReturnType<typeof shopPanes>];
    const times = water.map((p, i) => p.color[2] / same[i]!.color[2]);
    const of = (p: { readonly x: number; readonly z: number }): boolean => p.z === wall.a.z && p.x > wall.a.x - POND.panes * WIDE;
    expect(water.filter(of).length).toBeGreaterThan(2);
    expect(times).toEqual(water.map((p) => expect.closeTo(of(p) ? 1.45 : 1, 6)));
    expect(water.map((p) => p.color[0] / p.color[2])).toEqual(same.map((p) => expect.closeTo(p.color[0] / p.color[2], 6)));
    expect(water.map((p, i) => p.half / same[i]!.half)).toEqual(water.map((p) => expect.closeTo(of(p) ? 0.88 : 1, 6)));
    expect(water.map((p) => p.stone)).toEqual(water.map((p) => (of(p) ? 2 : undefined)));
  });
});

describe("the frame of the bar's door", () => {
  const { u, half, top } = POND.door;

  it("is as wide as between the door's jambs and as high as they stand", () => {
    const jambs = near(koi).blocks.filter((b) => b.part === "portal" && b.y0 < 0);
    expect(jambs).toHaveLength(2);
    const [left, right] = jambs.sort((a, b) => a.u0 - b.u0);
    expect([u - half, u + half]).toEqual([expect.closeTo(left!.u1, 2), expect.closeTo(right!.u0, 2)]);
    for (const j of jambs) expect(top).toBeCloseTo(j.y1, 2);
  });

  it("is dark up to its edges, day and night, and the water starts a centimetre past them", () => {
    const edge = [[u - half, 1.2, -1, 0], [u + half, 1.2, 1, 0], [u - 0.5, top, 0, 1], [u + 0.5, top, 0, 1]] as const;
    for (const night of [0, 1]) for (const [x, y, dx, dy] of edge) {
      const [inside, outside] = [-0.01, 0.01].map((d) => at([x + dx * d, y + dy * d], { night })) as [Seen, Seen];
      expect([inside.mask > 0.5, outside.mask > 0.5]).toEqual([true, true]);
      expect([inside.glow, outside.glow]).toEqual([0, 1]);
      expect(luma(inside.now)).toBeLessThan(0.06);
      expect(luma(outside.now)).toBeGreaterThan(0.15);
    }
  });

  it("is no part of another wall, whose shop goes on there", () => {
    const dark = at([u + 0.4, 1.2]).now;
    for (const night of [0, 1]) expect(luma(at([u + 0.4, 1.2], { meta: PLAIN, night }).now.map((v, i) => Math.abs(v - dark[i]!)))).toBeGreaterThan(0.02);
  });
});

/** Where in each of the seven carp's own frames, its nose at +x, the point x metres along the pane is, the farthest carp first; `slant` = metres along per metre in. */
const own = ((): ((x: number, time: number, id: number, slant?: number) => number[]) => {
  // Each carp's outline is asked for that point: read there instead of drawn.
  let told: number[] = [];
  const asked = glslProgram(`${facade}${helpers}${ROOMS_GLSL}\nfloat pondCarp(vec2 p, float beat) { return told(p); }`, ["FACADE", "NEON", ROOMS], { told: (p) => told.push((p as number[])[0]!) && 1 });
  return (x, time, id, slant = 0) => {
    told = [];
    asked.call("pondWater", [[x, 0], [slant, 0], [5, 3], id, 0.01, 6, 1], { [POND_CLOCK]: time });
    return told;
  };
})();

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

  it("has carp with a pointed fin on the back, half its foot's width or less near its tip, which is under 12 hundredths of the carp's size", () => {
    const wide = (y: number): number => Array.from({ length: 401 }, (_, i) => (i - 200) / 1000).filter((x) => (glsl.call("pondCarp", [[x, y], 0]).value as number) < 0).length / 1000;
    // Over the body itself, which ends at 0.07.
    expect(wide(0.075)).toBeGreaterThan(0.045);
    expect(wide(0.075)).toBeLessThan(0.09);
    expect(wide(0.093) / wide(0.075)).toBeGreaterThan(0.1);
    expect(wide(0.093) / wide(0.075)).toBeLessThan(0.55);
    expect(wide(0.118)).toBe(0);
  });

  it("has bubbles 5.6 to 6 cm across", () => {
    // The rims alone, as `cut` is asked for them, down the middle of a string: two to a bubble, one bubble every 22 cm.
    const rim = glslProgram(`${facade}${helpers}${ROOMS_GLSL}\nfloat cut(float e, float x, float px) { return told(e, x); }`, ["FACADE", "NEON", ROOMS], { told: (e, x) => (e === -0.006 && (x as number) > -0.006 && (hit = true), 0) });
    let hit = false;
    const on = Array.from({ length: 660 }, (_, i) => {
      hit = false;
      rim.call("pondWater", [[0.06, i / 1000], [0, 0], [5, 3], 1, 0.001, 6, 1], { [POND_CLOCK]: 0 });
      return hit;
    });
    const middles: number[] = [];
    for (let i = 1, from = -1; i < on.length; i++) {
      if (on[i] && !on[i - 1]) from = i;
      if (!on[i] && on[i - 1] && from > 0) middles.push((from + i - 1) / 2000);
    }
    const gaps = middles.slice(1).map((m, i) => m - middles[i]!);
    expect(gaps.length).toBeGreaterThan(2);
    const across = Math.min(...gaps);
    expect(across).toBeGreaterThan(0.0555);
    expect(across).toBeLessThan(0.0605);
    expect(across + Math.max(...gaps)).toBeCloseTo(0.22, 2);
  });

  it("has its carp swim nose first, both ways, at 0.18 to 0.38 metres a second", () => {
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

describe("the depth of the water", () => {
  it("has its carp spread along the pane, none more than a third off its even place", () => {
    const lap = 5 + 2 * POND.past;
    for (const id of [0, 1, 2]) {
      const [here, beside] = [own(0, 0, id), own(0.1, 0, id)];
      const middles = here.map((x, i) => -x / ((beside[i]! - x) / 0.1)).sort((a, b) => a - b);
      const gaps = middles.map((m, i) => ((middles[(i + 1) % 7]! - m + lap) % lap) / (lap / 7));
      expect(Math.min(...gaps), `${id}`).toBeGreaterThan(0.6);
      expect(Math.max(...gaps), `${id}`).toBeLessThan(1.4);
    }
  });

  it("shifts each carp at a slant by its own depth, 0.25 m to 1.69 m behind the pane", () => {
    const [here, beside, slant] = [own(0, 7.3, 1), own(0.1, 7.3, 1), own(0, 7.3, 1, 1)];
    here.forEach((x, i) => expect((slant[i]! - x) / ((beside[i]! - x) / 0.1), `${i}`).toBeCloseTo(0.25 + 0.24 * (6 - i), 6));
  });

  it("is given the slant the window is seen at, as the rooms are", () => {
    let told: number[];
    const asked = glslProgram(`${facade}${helpers}${ROOMS_GLSL}\nvec3 pondWater(vec2 q, vec2 s, vec2 size, float id, float px, float dist, float show) { return vec3(told(s)); }`, ["FACADE", "NEON", ROOMS], { told: (s) => ((told = s as number[]), 0) });
    for (const side of [0, 0.5, -1]) {
      const l = Math.hypot(side, 1);
      const v = [-side / l, 0, 1 / l];
      const q = [WIDE + 2.4, 2.4];
      const glass = asked.call("facadeGlass", [q, [...WATER], [0, 0, 1], v, 6, 1, 0], { vWorldPos: BY_THE_BAR });
      told = [];
      asked.call("facadeRoom", [glass.value, [0.3, 0.32, 0.36], q, [...WATER], [0, 0, 1], v, [1, 0, 0], 6, 1, glass.out["glow"] as number], { vWorldPos: BY_THE_BAR, fogColor: [0.1, 0.085, 0.15], [POND_CLOCK]: 7.3 });
      expect(told).toEqual([expect.closeTo(side, 6), expect.closeTo(0, 6)]);
    }
  });
});

describe("the water in the wet street", () => {
  const { x: [x0, x1], y: [y0, y1], z, panes: PANES } = POND.street;
  const trace = glslProgram(wetTraceFragment("high", true), [], { texture: () => [0, 0, 0, 0] });
  const more = (p: readonly number[], c: readonly number[] = [0.1, 0.9, 1]): number => trace.call("pondOn", [[...p], [...c]]).value as number;

  it("is told from the rest by the place of the three windows on their wall", () => {
    const { base } = koi.f.b;
    expect(z).toBe(wall.a.z);
    // The wall runs from its a towards -x.
    expect(x1).toBeLessThan(wall.a.x - 0.05);
    expect(x1).toBeGreaterThan(wall.a.x - 0.3);
    expect(x0).toBeGreaterThan(wall.a.x - POND.panes * WIDE);
    expect(x0).toBeLessThan(wall.a.x - POND.panes * WIDE + 0.3);
    const [foot, head] = [base + 0.45, base + koi.f.ground - 0.79];
    expect([Math.abs(y0 - foot), Math.abs(y1 - head)].every((d) => d < 0.11)).toBe(true);
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2, z];
    for (const [i, lo, hi] of [[0, x0, x1], [1, y0, y1], [2, z - 0.8, z + 0.8]] as const)
      expect([lo - 0.05, lo + 0.05, hi - 0.05, hi + 0.05].map((v) => more(mid.map((m, k) => (k === i ? v : m))))).toEqual([0, 1, 1, 0].map((v) => expect.closeTo(v, 6)));
  });

  it("is what is turquoise there: not the lantern before the windows, nor a grey thing", () => {
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2, z];
    const red = (r: number): number => more(mid, [r, 0.9, 1]);
    expect([red(0.9 * 0.38), red(0.9 * 0.6), red(0.9 * 0.82)]).toEqual([1, 0.5, 0].map((v) => expect.closeTo(v, 6)));
    for (const c of [[1, 0.5, 0.1], [0.4, 0.4, 0.4], [1, 0.1, 0.4]]) expect(more(mid, c)).toBe(0);
    // The water itself has all of it.
    expect(more(mid, light(mean(pane(1).map((s) => s.now))))).toBeCloseTo(1, 6);
  });

  it("shines 0.82 times as bright in the puddles under the windows by night and 3.5 times on mere wet stone, as it is by day, and as bright beside them", () => {
    const TURQUOISE = [0.13, 0.85, 0.95] as const;
    /** The light in a puddle 12 m from a wall that is all of one colour, 2.5 m up it, over the same wall's a street farther off: each over its own bands, the water's fainter ones and the street's. */
    const beside = (x: number, night: number, color: readonly [number, number, number] = TURQUOISE, mark = PUDDLE, off = 0): number => {
      const [here, there] = [z + off, z + off - 40].map((at) => {
        const scene: WetScene = { eye: [x, 1.6, at - 12], boxes: [{ lo: [x - 90, 0, at], hi: [x + 90, 6, at + 1], color }], mark: () => mark, sky: [0, 0, 0, night] };
        const p = streetAt(scene, 0.5, 0.204);
        const roll = band([p[0], p[2]], Math.hypot(1.6, p[2] - at + 12), 1.6);
        const pond = at === z && (color === TURQUOISE ? x > x0 && x < x1 : PANES.some(([a, b]) => x > a && x < b)) ? night : 0;
        const bright = mix(strip(roll), roll > 0.42 ? 1 : 0.85, pond);
        return dot(traced(scene, 0.5, 0.204)!, EYES) / bright;
      }) as [number, number];
      return here / there;
    };
    expect(beside(318, 1)).toBeCloseTo(0.82, 2);
    expect(beside(318, 0.5)).toBeCloseTo((1 + 0.82) / 2, 2);
    const at = streetAt({ eye: [318, 1.6, z - 12], boxes: [] }, 0.5, 0.204);
    expect(film([at[0], at[2]], 0)).toBeLessThan(0.5);
    expect(beside(318, 1, TURQUOISE, STONE)).toBeCloseTo(mix(3.5, 0.82, film([at[0], at[2]], 0)), 1);
    expect(beside(318, 0)).toBeCloseTo(1, 2);
    // And paler: 10% of its way to grey.
    const red = (at: number): number => {
      const scene: WetScene = { eye: [318, 1.6, at - 12], boxes: [{ lo: [228, 0, at], hi: [408, 6, at + 1], color: TURQUOISE }], mark: () => PUDDLE, sky: [0, 0, 0, 1] };
      const c = traced(scene, 0.5, 0.204)!;
      return (dot(c, EYES) - c[0]!) / dot(c, EYES);
    };
    expect(red(z) / red(z - 40)).toBeCloseTo(0.9, 2);
    expect([beside(328, 1), beside(307, 1)]).toEqual([1, 1].map((v) => expect.closeTo(v, 2)));
    // The carp, which are not turquoise, as bright as the water round them at least, or they were dark holes in it; not the wall between the panes, nor a lantern before them.
    const CARP = [0.6, 0.25, 0.2] as const;
    expect(beside(318, 1, CARP)).toBeCloseTo((0.82 * dot(glow(light(CARP)).map((c, i) => c * [1.65, 0.86, 0.65][i]!), EYES)) / dot(glow(light(CARP)), EYES), 2);
    expect(beside(318, 1, CARP, STONE) / beside(318, 1, TURQUOISE, STONE)).toBeGreaterThan(0.9);
    expect(beside(318, 0, CARP, STONE)).toBeCloseTo(1, 2);
    expect([beside(320.5, 1, CARP, STONE), beside(315, 1, CARP, STONE), beside(318, 1, CARP, STONE, 0.5)]).toEqual([1, 1, 1].map((v) => expect.closeTo(v, 2)));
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
    // Nor is it set there as the game runs.
    const plain = nullRenderer({ look: { ...FULL!, rooms: false } });
    const m = parts(plain).materials.get("facade");
    plain.frame(0.1, 0.1, 0.1);
    expect(seconds(m)).toBeUndefined();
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
