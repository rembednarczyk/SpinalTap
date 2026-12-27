import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { InternalTexture, InternalTextureSource } from "@babylonjs/core/Materials/Textures/internalTexture";
import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type BaseTexture, Constants, RawTexture, Scene } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { DISTRICT_PALETTES, districtAt } from "../src/npr/district-palette";
import { NIGHT_RIG } from "../src/npr/lighting";
import { NEON_FIELD, type NeonField, type NeonSource } from "../src/npr/neon-field";
import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "../src/npr/neon-air";
import { NEON, NEON_SAMPLER } from "../src/npr/neon-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { ToonNeon } from "../src/npr/toon-neon";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { MeshSink } from "../src/renderer/mesh-sink";
import { type MapBuilding, facadeFrame } from "../src/renderer/mapcity/facade-frame";
import { planFarBuilding, planNearBuilding } from "../src/renderer/mapcity/facade-plan";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { planNeonEdges } from "../src/renderer/mapcity/festoon-signs";
import { cellBounds } from "../src/renderer/mapcity/map-index";
import { NEON_POWER, signSources, tubeColour } from "../src/renderer/mapcity/neon-sources";
import { boundsOf, cleanRing } from "../src/renderer/mapcity/polygon";
import { PropHaloMaterial } from "../src/renderer/mapcity/prop-halo";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import { nullRenderer } from "./fixtures/null-renderer";
import { glslProgram } from "./glsl-functions";

/** How the city's lights get into the light in the air and from there to the walls (ADR-0143 P1d-2), without a browser. */

const NEONS: CityLook = { ...TODAY_LOOK, neons: true };
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
/** How strong the light in the air is at a place. */
const at = (f: NeonField, x: number, y: number, z: number): number => {
  const m = (a: number, n: number): number => ((Math.floor(a / f.step) % n) + n) % n;
  return (f.data[4 * ((m(z, f.cells) * f.high + m(y, f.high)) * f.cells + m(x, f.cells)) + 3]! / 255) ** 2 * NEON_FIELD.most;
};
const lamp = (x: number, z: number) => ({ x, y: 4.5, z, color: [1, 0, 0] as const, power: 1, reach: 8 });

describe("the light's texture and its uniform", () => {
  const made = (engine: unknown = {}) => {
    const neon = new ToonNeon({ getEngine: () => engine } as unknown as Scene, true, false);
    let v = { x: 0, y: 0, z: 0, w: 0 };
    neon.apply({ options: { defines: [NEON] }, setVector4: (name: string, to: typeof v) => (expect(name).toBe("neonAt"), (v = to)) } as unknown as ShaderMaterial);
    return { neon, field: neon.field!, now: () => v };
  };

  it("lies round the eye, and comes up from there outwards in 0.4 s, as far as it is written", () => {
    const { neon, now } = made();
    let ms = 0;
    neon.update(0.1, { x: 30, z: -20 }, 0, 0, () => ms++);
    // One block of the window: the light is known as far as its edge, 2 m from the eye.
    expect(now()).toEqual({ x: 30, y: 12, z: -20, w: near(2 / 112) });
    neon.update(0.1, { x: 30, z: -20 }, 0, 1e9, () => ms++);
    expect(now().w).toBeCloseTo(0.25 + 2 / 112, 6);
    neon.update(0.2, { x: 31, z: -20 }, 0, 1e9, () => ms++);
    expect(now()).toEqual({ x: 31, y: 12, z: -20, w: near(0.75 + 2 / 112) });
    neon.update(0.2, { x: 31, z: -20 }, 0, 1e9, () => ms++);
    expect(now().w).toBe(1);
    // A walk leaves it on as far as it is written, a jump has it come up again.
    neon.update(0.1, { x: 60, z: -20 }, 0, 1, () => ms++);
    expect(now().w).toBeCloseTo(100 / 112, 6);
    neon.update(0.1, { x: 160, z: -20 }, 0, 1, () => ms++);
    expect(now().w).toBeCloseTo(16 / 112, 6);
    // A game stepped by hand has all of it at once.
    neon.update(0.01, { x: 560, z: 0 }, 16, Infinity, () => ms++);
    expect(now()).toEqual({ x: 560, y: 28, z: 0, w: 1 });
  });

  it("writes for so many milliseconds a frame, two and a half times as many till the light is up", () => {
    const { neon, field } = made();
    let ms = 0;
    neon.update(0.1, { x: 0, z: 0 }, 0, 5, () => ms++);
    expect(field.pending).toBe(256 - 13);
    neon.update(9, { x: 0, z: 0 }, 0, 1e9, () => ms++);
    field.give("a", [lamp(8, 8)]);
    neon.update(0.1, { x: 0, z: 0 }, 0, 5, () => ms++);
    expect(field.pending).toBe(9 - 2);
  });

  it("takes each block to its place on the graphics card, and leaves the card's settings as they were", () => {
    const f = NEON_FIELD;
    const card = new Uint8Array(4 * f.size * f.tall * f.size);
    const store: Record<number, number> = {};
    const gl = {
      TEXTURE_3D: 1, UNPACK_ALIGNMENT: 2, UNPACK_ROW_LENGTH: 3, UNPACK_IMAGE_HEIGHT: 4, RGBA: 5, UNSIGNED_BYTE: 6,
      pixelStorei: (key: number, v: number) => (store[key] = v),
      texSubImage3D: (_t: number, level: number, x: number, y: number, z: number, w: number, h: number, d: number, _f: number, _b: number, data: Uint8Array, from: number) => {
        expect(level).toBe(0);
        for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) {
          const row = from + 4 * store[3]! * (k * store[4]! + j);
          card.set(data.subarray(row, row + 4 * w), 4 * (((z + k) * f.tall + y + j) * f.size + x));
        }
      },
    };
    const bound: unknown[] = [];
    const engine = { _gl: gl, _bindTextureDirectly: (_: number, t: unknown) => bound.push(t), _unpackFlipY: (flip: boolean) => expect(flip).toBe(false) };
    const neon = new ToonNeon({ getEngine: () => engine } as unknown as Scene, true, false);
    (neon as unknown as { texture: unknown }).texture = { getInternalTexture: () => "held" };
    neon.field!.give("a", [lamp(-40, 100), lamp(70, -3), lamp(3, 7)]);
    neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
    expect(card.some((v) => v > 0)).toBe(true);
    expect(neon.field!.data.findIndex((v, i) => v !== card[i])).toBe(-1);
    expect([store[3], store[4]]).toEqual([0, 0]);
    expect(bound.at(-1)).toBeNull();
  });
});

describe("the neons in the city's programs", () => {
  const materials = (look?: CityLook, quality: "low" | "medium" = "medium") => (nullRenderer(look ? { look } : {}, { quality }) as unknown as { materials: BabylonRenderer["materials"] }).materials;

  it("are in the facades and the ground alone, on a phone too, and the mist before all but the characters, where the grid is the coarser one", () => {
    for (const [quality, step] of [["medium", 1], ["low", 2]] as const) {
      const m = materials(NEONS, quality);
      expect(m.get("facade").options.defines, quality).toContain(NEON);
      expect(m.get("facade").options.samplers).toContain(NEON_SAMPLER);
      expect(m.get("facade").options.uniforms).toContain("neonAt");
      for (const [preset, light, mist] of [["mapGround", true, true], ["mapTerrain", true, true], ["dressing", false, true], ["cyberDark", false, false], ["vendingGlow", false, false], ["importedProp", false, false]] as const) {
        const { defines, samplers } = m.get(preset).options;
        expect([defines.includes(NEON), samplers.includes(NEON_STREET_SAMPLER)], preset).toEqual([light, light]);
        expect([defines.includes(NEON_AIR), samplers.includes(NEON_AIR_SAMPLER)], preset).toEqual([mist, mist]);
      }
      expect(m.neon.field!.step).toBe(step);
    }
  });

  it("are nowhere in the player's game: no define, no texture, no grid", () => {
    const m = materials();
    expect(m.neon.field).toBeNull();
    expect(m.get("facade").options.defines).not.toContain(NEON);
    expect(m.get("facade").options.samplers).not.toContain(NEON_SAMPLER);
    m.neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
  });
});

describe("the light's texture on a wall's material", () => {
  /** The facades' material as the renderer has it, over an engine with as much of a graphics card as the texture needs. */
  const facade = () => {
    const engine = new NullEngine();
    const made: { data: unknown; size: number[]; sampling: number }[] = [];
    const blocks: number[][] = [];
    const card = { pixelStorei: () => {}, texSubImage3D: (_t: number, _l: number, ...at: number[]) => blocks.push(at.slice(0, 3)) };
    Object.assign(engine, {
      _gl: card, _bindTextureDirectly: () => true, _unpackFlipY: () => {},
      createRawTexture3D: (data: unknown, w: number, h: number, d: number, _format: number, _generateMipMaps: boolean, _invertY: boolean, sampling: number) => (made.push({ data, size: [w, h, d], sampling }), new InternalTexture(engine, InternalTextureSource.Raw3D, true)),
    });
    const materials = new ToonMaterials(new Scene(engine), NIGHT_RIG, null, NEONS);
    const held = materials.get("facade") as unknown as { _textures: Record<string, BaseTexture | undefined>; _vectors4: Record<string, { x: number; y: number; z: number; w: number } | undefined> };
    return { materials, held, made, blocks };
  };

  it("is there, the grid's own bytes, smooth and going round at the window's edge", () => {
    const { materials, held, made, blocks } = facade();
    const texture = held._textures[NEON_SAMPLER]!;
    expect(texture.name).toBe("neon-field");
    // Kept at its place in the world modulo the window, it is read past its edge; a cell to a metre, it is read between them.
    expect([texture.wrapU, texture.wrapV, texture.wrapR]).toEqual([1, 1, 1].map(() => Constants.TEXTURE_WRAP_ADDRESSMODE));
    expect(made.map(({ size, sampling }) => ({ size, sampling }))).toEqual([{ size: [256, 40, 256], sampling: Constants.TEXTURE_BILINEAR_SAMPLINGMODE }, { size: [64, 10, 64], sampling: Constants.TEXTURE_BILINEAR_SAMPLINGMODE }]);
    expect(made[0]!.data === materials.neon.field!.data).toBe(true);
    materials.neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
    expect(blocks).toHaveLength(2 * 256);
  });

  it("goes with the eye: the wall's own uniform is the one that is written", () => {
    const { materials, held } = facade();
    materials.neon.update(0.1, { x: 30, z: -20 }, 0, Infinity, () => 0);
    expect(held._vectors4["neonAt"]).toEqual({ x: 30, y: 12, z: -20, w: 1 });
  });
});

const box = (x0: number, z0: number, x1: number, z1: number) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const house = (x0: number, x1: number, extra: object = {}): MapView => ({ kind: "building", outline: box(x0, 0, x1, 12), height: 14, levels: 4, use: "residential", look: 3, ...extra });

describe("the city's lights in the air", () => {
  const cityOf = (look: CityLook = NEONS, now?: () => number) => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, look);
    const city = new MapCity({ scene, materials, shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene), ...(now ? { now } : {}) });
    return { city, scene, materials, field: materials.neon.field! };
  };
  const EYE = { x: 30, y: 2, z: -20 };

  it("come from the shop fronts of its houses, and go with them", () => {
    const { city, field } = cityOf();
    city.stepped = true;
    city.spawn(1, house(20, 40, { shopfront: true }), { x: 0, y: 0, z: 0 });
    city.flush();
    city.update(0.016, EYE, false);
    expect(at(field, 30, 2, -1)).toBeGreaterThan(0.1);
    // Behind it there is none.
    expect(at(field, 30, 2, 5)).toBe(0);
    city.despawn(1);
    city.flush();
    city.update(0.016, EYE, false);
    expect(at(field, 30, 2, -1)).toBe(0);
  });

  it("stop at a house that comes in between and go through where it stood", () => {
    const { city, field } = cityOf();
    city.stepped = true;
    city.update(0.016, EYE, false);
    field.give("sign", [{ ...lamp(10.5, 6.5), power: 4 }]);
    const beyond = () => (city.flush(), city.update(0.016, EYE, false), at(field, 16, 4, 6));
    const open = beyond();
    expect(open).toBeGreaterThan(0);
    city.spawn(1, house(12, 15), { x: 0, y: 0, z: 0 });
    expect(beyond()).toBe(0);
    city.despawn(1);
    expect(beyond()).toBe(open);
  });

  it.each([["along x", box(-60, 8, 30, 11), [10, 4, 13]], ["along z", box(12, -60, 15, 12), [16, 4, 6]]] as const)("stop at a house over many blocks, %s, wherever its corner is", (_, outline, [x, y, z]) => {
    const { city, field } = cityOf();
    city.stepped = true;
    city.update(0.016, EYE, false);
    field.give("sign", [{ ...lamp(10.5, 6.5), power: 4 }]);
    const beyond = () => (city.flush(), city.update(0.016, EYE, false), at(field, x, y, z));
    const open = beyond();
    expect(open).toBeGreaterThan(0);
    city.spawn(1, { ...house(0, 1), outline } as MapView, { x: 0, y: 0, z: 0 });
    expect(beyond()).toBe(0);
    city.despawn(1);
    expect(beyond()).toBe(open);
  });

  it("are written for 3 ms a frame, 7.5 till they are up, and the player waits for none of it", () => {
    let ms = 0;
    const { city, field } = cityOf(NEONS, () => ms++);
    city.update(0.016, EYE, false);
    expect(field.pending).toBe(256 - 8);
    expect(city.waiting).toBe(256 - 8);
    expect(city.waitingInReach).toBe(0);
    city.stepped = true;
    city.update(0.016, EYE, false);
    expect(city.waiting).toBe(0);
  });

  it("wait for the cells they hang on", () => {
    const { city, field } = cityOf(NEONS, () => 0);
    city.stepped = true;
    city.spawn(1, house(20, 40, { shopfront: true }), { x: 0, y: 0, z: 0 });
    field.give("sign", [lamp(30.5, -10.5)]);
    (city as unknown as { queue: { pending: number } }).queue.pending = 1;
    city.update(0.016, EYE, false);
    // Not even the light that is there already.
    expect(at(field, 30, 4, -11)).toBe(0);
    city.flush();
    city.update(0.016, EYE, false);
    expect(at(field, 30, 4, -11)).toBeGreaterThan(0.1);
    expect(at(field, 30, 2, -1)).toBeGreaterThan(0.1);
  });

  it("lie over the street the eye is over", () => {
    const { city, field } = cityOf();
    city.stepped = true;
    city.spawn(1, { kind: "terrain", grid: { originX: 0, originZ: -40, cell: 10, cols: 9, rows: 9, heights: Array.from({ length: 81 }, () => 27) } }, { x: 0, y: 0, z: 0 });
    city.flush();
    city.update(0.016, { x: 30, y: 29, z: -20 }, false);
    expect(field.floor).toBe(16);
  });

  /** What a cell with one house gives. */
  const givenBy = (look: CityLook, view: MapView, at = { x: 0, y: 0, z: 0 }): readonly NeonSource[] => {
    const { city, field } = cityOf(look);
    const given = new Map<string, readonly NeonSource[]>();
    field.give = (owner, sources) => void given.set(owner, sources);
    city.spawn(1, view, at);
    city.flush();
    return [...given.values()].flat();
  };
  const shops = (all: readonly NeonSource[]) => all.filter((s) => s.reach === NEON_POWER.shop.reach);
  const tubes = (all: readonly NeonSource[]) => all.filter((s) => s.reach === NEON_POWER.tube.reach);

  it("are a cell's signs and tubes, the tubes in the dusk's colour of the district, and its shop fronts besides", () => {
    const view = house(20, 40, { shopfront: true, look: 1 });
    const today = givenBy(NEONS, view);
    // One house of 20 by 12 m: a light every 3 m of its open shop fronts on all four sides, and its boards and the tube under its eaves.
    expect(shops(today)).toHaveLength(12);
    expect(tubes(today).length).toBeGreaterThan(5);
    expect(today.filter((s) => s.reach === NEON_POWER.sign.reach).length).toBeGreaterThan(0);
    const dusk = givenBy({ ...NEONS, dusk: true }, view);
    expect(tubes(dusk)).toHaveLength(tubes(today).length);
    const linear = (c: readonly number[]) => c.map((x) => near(x ** 2.2));
    const drawn = tubes(today)[0]!.color.map((x) => x ** (1 / 2.2)) as [number, number, number];
    expect(tubes(dusk)[0]!.color).toEqual(linear(tubeColour(drawn, DISTRICT_PALETTES["shinsekai-7"].neon)));
    expect(tubes(dusk)[0]!.color).not.toEqual(tubes(today)[0]!.color.map((x) => near(x, 2)));
  });

  it("have the tubes in the neon of the district the cell's middle lies in", () => {
    // The middle of the cell is the canal's, its corner is of none, and with x and z changed over it is of another one.
    const { minX, minZ, maxX, maxZ } = cellBounds("4:-2");
    const [x, z] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
    expect([districtAt(x, z), districtAt(minX, minZ), districtAt(z, x)]).toEqual(["kanal", null, "niecala"]);
    const [today, dusk] = [NEONS, { ...NEONS, dusk: true }].map((look) => tubes(givenBy(look, house(20, 40, { shopfront: true, look: 1 }), { x: minX, y: 0, z: minZ + 20 }))) as [NeonSource[], NeonSource[]];
    expect(today.length).toBeGreaterThan(5);
    const own = today.map((s) => s.color.map((c) => c ** (1 / 2.2)) as [number, number, number]);
    expect(dusk.map((s) => s.color)).toEqual(own.map((c) => tubeColour(c, DISTRICT_PALETTES.kanal.neon).map((v) => near(v ** 2.2))));
  });

  it("are the strips along the canopies of a market too, which are drawn after all else", () => {
    // The stalls of Plac Zamkowy.
    const bounds = cellBounds("5:1");
    const strips = new MeshSink();
    expect(planNeonEdges(strips, bounds)).toBeGreaterThan(0);
    const key = (s: NeonSource) => [s.x, s.y, s.z, ...s.color, s.power].map((v) => v.toFixed(3)).join();
    const given = new Set(givenBy(NEONS, house(20, 40), { x: bounds.minX, y: 0, z: bounds.minZ + 20 }).map(key));
    expect(signSources(strips, null).map(key).filter((k) => !given.has(k))).toEqual([]);
  });

  it("come from the street lamps", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, NEONS);
    const props = new StreetProps({ scene, materials, quality: "high", now: () => 0 });
    const lit = () => {
      props.flush();
      materials.neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
      return Math.max(...[2, 3, 4, 5, 6, 7, 8].map((y) => at(materials.neon.field!, 5, y, 5)));
    };
    props.spawn(1, [{ prop: "lamp-park", x: 5, y: 0, z: 5, yaw: 0, variant: 0 }], { x: 0, y: 0, z: 0 });
    expect(lit()).toBeGreaterThan(0.05);
    props.despawn(1);
    expect(lit()).toBe(0);
  });
});

describe("what is in the light's way", () => {
  it("is a house to 60 cm over its height, and none that is lifted", () => {
    const entries = new MapEntries();
    const add = (id: number, x: number, view: object) => {
      const ring = cleanRing(box(x, 0, x + 10, 10));
      entries.addBuilding(id, { ring, view: { height: 12, ...view }, at: { x, y: 3, z: 0 }, base: 3, bounds: boundsOf(ring), cell: "0:0", landmark: null } as never);
    };
    add(1, 0, {});
    add(2, 20, { soffit: 5 });
    expect(entries.solidsIn(2, 2, 25, 8)).toEqual([{ ring: cleanRing(box(0, 0, 10, 10)), top: near(15.6) }]);
    expect(entries.solidsIn(200, 2, 225, 8)).toEqual([]);
  });
});

describe("the light of the game's own signs", () => {
  const sign: ViewDescriptor = { kind: "neon", size: { x: 2, y: 1, z: 0.1 }, color: "#ffb000", facing: "z-" };
  const made = () => {
    const r = nullRenderer({ look: NEONS });
    const { materials, stage } = r as unknown as { materials: BabylonRenderer["materials"]; stage: { scene: Scene } };
    const lit = (x: number, y: number, z: number) => {
      materials.neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
      return at(materials.neon.field!, x, y, z);
    };
    const spawn = (y: number) => r.spawn(7 as EntityId, sign, { position: { x: 0.5, y, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    const ground = () => r.spawn(8 as EntityId, { kind: "terrain", grid: { originX: -20, originZ: -20, cell: 5, cols: 9, rows: 9, heights: Array.from({ length: 81 }, () => 0) } }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    return { r, stage, lit, spawn, ground };
  };

  it("comes and goes with the sign", () => {
    const { r, lit, spawn } = made();
    spawn(3.5);
    expect(lit(0, 3, -1)).toBeGreaterThan(1);
    r.despawn(7 as EntityId);
    expect(lit(0, 3, -1)).toBe(0);
  });

  it("is none of a sign under the street, whether the street or the sign came first", () => {
    const after = made();
    after.ground();
    after.spawn(-4.5);
    expect(after.lit(0, -5, -1)).toBe(0);
    const before = made();
    before.spawn(-4.5);
    expect(before.lit(0, -5, -1)).toBeGreaterThan(1);
    before.ground();
    expect(before.lit(0, -5, -1)).toBe(0);
    // One over it stays.
    const over = made();
    over.spawn(3.5);
    over.ground();
    expect(over.lit(0, 3, -1)).toBeGreaterThan(1);
  });
});

describe("a street lamp's glow among the neons", () => {
  it("is 30% wide light and the core as it was, its pool on the ground and the player's game untouched", () => {
    const scene = new Scene(new NullEngine());
    const glow = (soft: boolean, kind: number, r: number): number => {
      const { fragment, fragmentSource } = new PropHaloMaterial(scene, soft).material.shaderPath as { fragment?: string; fragmentSource?: string };
      return (glslProgram(fragmentSource ?? fragment!, []).call("main", [], { vUV: [r, 0], vColor: [1, 1, 1], vKind: kind, vDist: 0, intensity: 1, fogDensity: 0, gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as number[])[3]!;
    };
    for (const r of [0, 0.2, 0.5, 0.9]) {
      expect(glow(true, 0, r)).toBeCloseTo(0.3 * (1 - r) ** 2.2 + 0.7 * (1 - r) ** 9, 6);
      expect(glow(false, 0, r)).toBeCloseTo(0.85 * (1 - r) ** 2.2 + 0.7 * (1 - r) ** 9, 6);
      expect(glow(true, 1, r)).toBe(glow(false, 1, r));
    }
    for (const [look, soft] of [[NEONS, true], [TODAY_LOOK, false]] as const) {
      const props = new StreetProps({ scene, materials: new ToonMaterials(scene, NIGHT_RIG, null, look), quality: "high", now: () => 0 });
      props.spawn(1, [{ prop: "lamp-road", x: 5, y: 0, z: 5, yaw: 0, variant: 0 }], { x: 0, y: 0, z: 0 });
      props.flush();
      const m = props.meshes.find((x) => x.name === "props-halo")!.material as ShaderMaterial;
      expect((m.shaderPath as { fragmentSource: string }).fragmentSource.includes("0.3 *"), String(soft)).toBe(soft);
    }
  });
});

describe("the windows of the floors over a doorway", () => {
  const ring = cleanRing(box(0, 0, 18, 12));
  const b: MapBuilding = { id: 1, ring, base: 0, foot: 0, height: 16, levels: 4, use: "residential", look: 1235, roof: 4, shopfront: true, doorways: [{ x: 7, z: 0, width: 1.6, bottom: 0, top: 2.6 }] };
  const f = facadeFrame(b, () => null);
  const wall = f.walls.find((w) => w.nz < -0.9)!;
  /** Along the wall and up it, and what the shader takes for the way along it. */
  const corners = (sink: MeshSink) => Array.from({ length: sink.vertexCount }, (_, v) => ({ z: sink.positions[3 * v + 2]!, nz: sink.normals[3 * v + 2]!, y: sink.positions[3 * v + 1]!, u: Math.abs(sink.positions[3 * v]! - wall.a.x), to: sink.uvs[2 * v]!, meta: sink.uvs2[2 * v]! }))
    .filter((c) => Math.abs(c.z) < 1e-6 && c.nz < -0.9 && c.meta > 1);
  const quads = (sink: MeshSink) => { const c = corners(sink); return Array.from({ length: c.length / 4 }, (_, i) => c.slice(4 * i, 4 * i + 4)); };

  it.each([["near", planNearBuilding], ["far", planFarBuilding]] as const)("run on past it from the wall's start, %s, and the shops beside it stay as they are", (_, plan) => {
    const [today, upper] = [new MeshSink(), new MeshSink()];
    plan(today, f);
    plan(upper, f, "upper");
    // Two pieces of the wall go on over the ground floor: over the doorway and after it.
    const [before, now] = [quads(today), quads(upper)];
    expect(now.length).toBe(before.length + 2);
    for (const q of now) {
      const [low, start] = [Math.min(...q.map((c) => c.y)), Math.min(...q.map((c) => c.u))];
      const from = low >= f.ground - 1e-6 ? 0 : start;
      for (const c of q) expect(c.to).toBeCloseTo(c.u - from, 5);
      // None goes over the edge of the floor but the piece the wall begins with.
      if (start > 1e-6) expect(low >= f.ground - 1e-6 || Math.max(...q.map((c) => c.y)) <= f.ground + 1e-6).toBe(true);
    }
    const area = (all: ReturnType<typeof quads>) => all.reduce((s, q) => s + (Math.max(...q.map((c) => c.u)) - Math.min(...q.map((c) => c.u))) * (Math.max(...q.map((c) => c.y)) - Math.min(...q.map((c) => c.y))), 0);
    expect(area(now)).toBeCloseTo(area(before), 5);
  });

  it("run on in the cells of a city with the neons, and in no other", () => {
    const planned = (plan: (sink: MeshSink, runOn?: boolean) => void) => [false, undefined, true].map((on) => { const s = new MeshSink(); plan(s, on); return s.vertexCount; });
    for (const [a, b, c] of [planned((s, on) => planFarSolids(s, [f], false, on)), planned((s, on) => planNearFrames(s, [f], false, undefined, () => [], null, on))]) {
      expect(b).toBe(a);
      expect(c).toBe(a! + 8);
    }
    const drawn = (look: CityLook) => {
      const scene = new Scene(new NullEngine());
      const city = new MapCity({ scene, materials: new ToonMaterials(scene, NIGHT_RIG, null, look), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
      city.spawn(1, { kind: "building", outline: box(0, 0, 18, 12), height: 16, levels: 4, use: "residential", look: 1235, shopfront: true, doorways: [{ at: { x: 7, z: 0 }, width: 1.6, bottom: 0, top: 2.6 }] } as ViewDescriptor as MapView, { x: 0, y: 0, z: 0 });
      city.flush();
      city.update(0.016, { x: 9, y: 2, z: -20 }, false);
      return ["map-far", "map-near"].map((name) => city.meshes.find((m) => m.name.startsWith(name))!.getTotalVertices());
    };
    const [today, neons] = [drawn(TODAY_LOOK), drawn(NEONS)];
    expect(neons).toEqual(today.map((n) => n + 8));
  });
});
