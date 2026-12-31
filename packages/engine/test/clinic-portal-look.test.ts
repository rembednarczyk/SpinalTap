import { describe, expect, it } from "vitest";
import { DOOR_PANES, DOOR_PANES_GLSL, doorPaneColor } from "../src/npr/door-panes";
import { DUSK, DUSK_GLSL, DUSK_WALL_GLSL } from "../src/npr/dusk-look";
import { NEON } from "../src/npr/neon-look";
import { shopLight, shopLine, shopWide, warmFront } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { PANES } from "../src/npr/toon-panes";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { LATTICE, wallLatticeGlsl } from "../src/npr/wall-lattice";
import { WORN } from "../src/npr/wall-wear";
import { onClinicWall } from "../src/npr/worn-mark";
import { CLINIC_DOOR, CLINIC_WALL, planClinicDoor } from "../src/renderer/clinic-door";
import { MeshSink } from "../src/renderer/mesh-sink";
import { planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { seedBin, trimBands } from "../src/renderer/mapcity/facade-frame";
import { NET } from "../src/renderer/mapcity/facade2077/crown";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { openCourse } from "../src/renderer/mapcity/facade2077/portal";
import { shopPanes, shopSources } from "../src/renderer/mapcity/neon-sources";
import { clinicCell } from "./facade2077-fixture";
import { functionText, glslProgram } from "./glsl-functions";

/** What was put right on the clinic's portal before it was let in (ADR-0143 P3a-3, 30.12): one light and one room behind the door and the windows beside it, the old course under the beams, the lattice's line. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const program = (...defines: string[]) => glslProgram(helpers + DUSK_GLSL + parts + DUSK_WALL_GLSL + ROOMS_GLSL + DOOR_PANES_GLSL, ["FACADE", DUSK, ROOMS, PANES, NEON, ...defines]);
const [worn, plain] = [program(WORN), program()];
const { fronts, over } = clinicCell();
const clinic = fronts.find((c) => c.d.id === "w67499277")!;
const wall = clinic.f.walls.find((w) => !w.blind)!;
const META = [...CLINIC_WALL.meta];
const SEED = (Math.floor((META[1]! % 1) * 256) + 0.5) / 256;
const WIDE = Math.round((META[0]! % 1) * 1000) / 100;
const HERE = [321.4, 1.6, -72.5];

describe("the light of the clinic's fronts", () => {
  const LINE = "  float h = hash(vec2(c, seed * 53.0));";
  const roll = (defines: string[], c: number, night: number, at: number[]): number =>
    glslProgram(`${helpers}\nfloat roll(float c, float seed, float night) {\n${shopLine(LINE, "night")}\n  return h;\n}`, defines).call("roll", [c, SEED, night], { vWorldPos: at }).value as number;

  it("is all the first one's by night, by day and in the hours between, with the fronts of 2077 or the neons, and in no other look", () => {
    for (const night of [0, 0.4, 0.5, 0.6, 1]) for (const neon of [[NEON], []]) {
      expect(roll([WORN, ...neon], 0, night, HERE)).toBe(roll(neon, 0, night, HERE));
      for (const c of [1, 2, 3]) expect(roll([WORN, ...neon], c, night, HERE), `${night}`).toBe(roll([WORN, ...neon], 0, night, HERE));
    }
    for (const night of [0, 1]) {
      expect(roll([NEON], 1, night, HERE)).toBe(roll([NEON], 0, night, HERE));
      expect(roll([], 1, night, HERE)).not.toBe(roll([], 0, night, HERE));
    }
  });

  it("is so on its wall alone, from end to end", () => {
    const own = (x: number, z: number): boolean => roll([WORN, NEON], 1, 1, [x, 1.6, z]) === roll([WORN, NEON], 0, 1, HERE);
    for (const [x, z, on] of [[317.72, -72.5, true], [326.98, -72.5, true], [317.6, -72.5, false], [327.1, -72.5, false], [321, -72.1, true], [321, -72.9, true], [321, -72, false], [321, -73, false]] as const) {
      expect(own(x, z), `${x} ${z}`).toBe(on);
      expect(onClinicWall(x, z), `${x} ${z}`).toBe(on);
    }
    expect([wall.a.x, wall.b.x].map((x) => Math.round(x * 10) / 10).sort()).toEqual([317.7, 327]);
  });

  it("is in the glass, in the room and on the wall over it", () => {
    const at = (c: number): number[] => [WIDE * (c + 0.3), 1.6];
    const pane = (c: number, night: number, g: number[] = HERE): number[] => (worn.call("facadeGlass", [at(c), META, [0, 0, -1], [0, 0, -1], 6, night, 0], { duskNow: [night, 0, 0, 0], vWorldPos: g }).value as number[]).slice(0, 3);
    const hue = (c: number[]): number[] => c.map((v) => v / Math.max(...c));
    for (const night of [0, 1]) hue(pane(1, night)).forEach((v, i) => expect(v).toBeCloseTo(hue(pane(0, night))[i]!, 2));
    expect(hue(pane(1, 1, [300, 1.6, -72.5]))[2]).toBeLessThan(0.6);
    const spill = (c: number): number[] => worn.call("shopSpill", [[WIDE * (c + 0.5), 1], META], { duskNow: [1, 0, 0, 0], vWorldPos: HERE }).value as number[];
    spill(1).forEach((v, i) => expect(v).toBeCloseTo(spill(0)[i]!, 5));
  });

  it("goes with it into the air and the wet street, whether the fronts of 2077 stand or not", () => {
    for (const c of [0, 1, 2]) expect(shopLight(SEED, c, true)).toEqual(shopLight(SEED, 0));
    expect(shopLight(SEED, 1)).not.toEqual(shopLight(SEED, 0));
    const hues = (on: boolean): number => new Set(shopPanes([clinic.f], () => on).filter((p) => Math.abs(p.z - wall.a.z) < 0.01).map((p) => p.color.join())).size;
    expect([hues(true), hues(false)]).toEqual([1, 1]);
    const airs = (on: (() => boolean) | null): number => new Set(shopSources([clinic.f], on).map((s) => s.color.join())).size;
    expect(airs(() => true)).toBe(airs(() => false));
    expect(airs(() => true)).toBeLessThan(airs(null));
  });
});

describe("the light of a shop window by night", () => {
  it("is one from its one edge to the other on every wall of the fourteen houses, as the light in the air has it, and pink in two of the Siec's windows alone", () => {
    const line = glslProgram(`${helpers}\nfloat roll(float c, float seed) {\n${shopLine("  float h = hash(vec2(c, seed * 53.0));")}\n  return h;\n}`, [NEON]);
    const pink: string[] = [];
    for (const { d, f } of fronts) for (const w of f.style.shopfront ? f.walls : []) {
      if (w.bay <= 0) continue;
      const seed = seedBin(f.style.seed);
      const wide = w.bay * shopWide(seed);
      for (let c = 0; c * wide < w.length - 0.1; c++) {
        const at = [0, 0.05, 0.3, 0.5, 0.7, 0.95, 1].map((t) => Math.min((c + t) * wide, w.length) / w.length).map((t) => [w.a.x + (w.b.x - w.a.x) * t, 1.6, w.a.z + (w.b.z - w.a.z) * t]);
        const rolls = new Set(at.slice(1, -1).map((p) => line.call("roll", [c, seed], { vWorldPos: p, vNormal: [w.nx, 0, w.nz] }).value as number));
        expect(rolls.size, `${d.id} ${c}`).toBe(1);
        const mid = at[3]!;
        const light = shopLight(seed, c, onClinicWall(mid[0]!, mid[2]!), warmFront(seed, c, mid[0]!, mid[2]!, w.nz));
        const drawn = [...rolls][0]! > 2;
        if (light) expect(light[2] === 0.66, `${d.id} ${c}`).toBe(drawn);
        if (light && drawn) pink.push(`${d.id} ${w.nz < -0.9 ? "street" : "side"} ${c}`);
      }
    }
    expect(pink.filter((p) => /w67499278|w67498732/.test(p))).toEqual(["w67499278 street 0", "w67498732 street 0", "w67498732 street 0"]);
  });
});

describe("the room behind the door's glass", () => {
  const size = { x: CLINIC_DOOR.wide, y: CLINIC_DOOR.high, z: 0.08 };
  const at = { x: CLINIC_DOOR.x, y: 0.8, z: -72.31 };
  const told = (() => {
    const s = planClinicDoor(size, at);
    const i = Array.from({ length: s.vertexCount }, (_, k) => k).find((k) => Math.abs(s.colors[4 * k + 3]! - DOOR_PANES.mark) < DOOR_PANES.slack)!;
    // The door's zero is where the world's nought is along its wall; here the ray's place is told in the wall's metres.
    return [...s.colors.slice(4 * i, 4 * i + 4)];
  })();
  const behind = told[1]!;
  /** What one sees through the wall at (x, y) along a ray that goes sx and sy metres aside to a metre in: in a window there, and in the door's glass further back. */
  const both = (x: number, y: number, sx: number, sy: number, night: number, deeper = 0): [number[], number[]] => {
    const l = Math.hypot(sx, sy, 1);
    const [n, v, along] = [[0, 0, -1], [-sx / l, -sy / l, -1 / l], [1, 0, 0]];
    const g = { vWorldPos: HERE, fogColor: [0.1, 0.09, 0.15], duskNow: [night, 0, 0, 0] };
    const window = worn.call("facadeRoom", [[0.5, 0.5, 0.5, 1], [0.3, 0.3, 0.3], [x, y], META, n, v, along, 6, night, 1], g).value as number[];
    const [u, w] = [x + sx * behind, y + sy * behind];
    const door = worn.call("doorGlass", [9, w, META, [told[0]!, behind + deeper, told[2]!, told[3]!], [wall.a.x + u, w, at.z], n, v, along, 6, night, 0], g).value as number[];
    return [window, door.slice(0, 3)];
  };
  const off = (sx: number, sy: number, night: number, deeper = 0): number => {
    // In the second front's window, off its frame, its bars and the pier in its middle, and under the sheets on its glass: two openings of 1.2 m.
    const [from, to, mid] = [1.05 * WIDE, 1.95 * WIDE, 1.5 * WIDE];
    const clear = (x: number): boolean => [[from, mid - 0.2], [mid + 0.2, to]].some(([a, b]) => x > a! + 0.06 && x < b! - 0.06 && Math.abs(x - (a! + b!) / 2) > 0.06);
    const xs = Array.from({ length: 60 }, (_, i) => WIDE * (1.07 + 0.0145 * i)).filter((x) => clear(x) && clear(x + sx * 0.14));
    return xs.reduce((s, x) => {
      const [a, b] = both(x, 1.15, sx, sy, night, deeper);
      return s + Math.max(...a.map((q, i) => Math.abs(q - b[i]!)));
    }, 0) / xs.length;
  };

  it("is the window's beside it to the centimetre: from in front, from either side at half a right angle, by night and by day", () => {
    for (const night of [1, 0]) for (const [sx, sy] of [[0, 0], [1, 0], [-1, 0], [0.4, -0.12], [-0.7, 0.1]] as const) {
      expect(off(sx, sy, night), `${sx} ${sy} ${night}`).toBeLessThan(0.02);
    }
    // And a glass told to be 5 cm nearer or further back shows another place of it.
    for (const deeper of [-0.05, 0.05]) expect(off(1, 0, 1, deeper)).toBeGreaterThan(0.03);
  });

  it("is told by the glass where it stands", () => {
    expect(told).toEqual([...doorPaneColor(-CLINIC_WALL.x, behind, 1)]);
    expect(behind).toBeCloseTo(0.146, 3);
    expect(plain.call("isDoorPane", [told[3]!]).value).toBe(true);
    for (const a of [DOOR_PANES.mark - 0.008, DOOR_PANES.mark + 0.008]) expect(plain.call("isDoorPane", [a]).value).toBe(true);
    for (const a of [DOOR_PANES.mark - 0.012, DOOR_PANES.mark + 0.012]) expect(plain.call("isDoorPane", [a]).value).toBe(false);
  });
});

describe("the old string course by the portal", () => {
  const { built } = planFronts2077(fronts.map((c) => c.f), false, over);
  const beams = built.get(clinic.f)!.get(wall)!.filter((b) => b.part === "beam");
  const [from, to] = [Math.min(...beams.map((b) => b.u0)), Math.max(...beams.map((b) => b.u1))];

  it("ends at both ends of its beams, and the cornice goes on", () => {
    const [mine, theirs] = [trimBands(openCourse(clinic.f, built.get(clinic.f)!)), trimBands(clinic.f)];
    const door = CLINIC_DOOR.x - wall.a.x;
    expect(door - from).toBeGreaterThan(1.2);
    expect(to - door).toBeGreaterThan(1.2);
    const gap = mine[0]!.gaps!.find((g) => g.from < door && g.to > door)!;
    // The course's metres begin 12 cm before the wall's, round its corner.
    expect(gap.from).toBeLessThanOrEqual(from + 0.12 - 0.03 + 1e-6);
    expect(gap.to).toBeCloseTo(to + 0.12 + 0.03, 6);
    expect(mine.slice(1)).toEqual(theirs.slice(1));
  });

  it("is as it was on every other front, and wherever the fronts are not drawn", () => {
    for (const c of fronts) if (c !== clinic) expect(openCourse(c.f, built.get(c.f)!)).toBe(c.f);
    const under = (on: boolean): number => {
      const sink = new MeshSink();
      planNearFrames(sink, [clinic.f], false, undefined, () => [], on ? built : null);
      const y = clinic.f.b.base + clinic.f.ground;
      let ends = 0;
      for (let i = 0; i < sink.vertexCount; i++) {
        const [px, py, pz] = [0, 1, 2].map((k) => sink.positions[3 * i + k]!) as [number, number, number];
        if (Math.abs(pz - (wall.a.z - 0.12)) < 1e-3 && Math.abs(py - y) < 1e-3 && Math.abs(px - (wall.a.x + to + 0.03)) < 0.15) ends++;
      }
      return ends;
    };
    expect(under(true)).toBeGreaterThan(0);
    expect(under(false)).toBe(0);
  });
});

describe("the line along the top of the clinic's lattice", () => {
  const hs = [4.6, LATTICE.high / 2];
  const p = glslProgram(`vec4 wearGlow = vec4(0.0);\n${wallLatticeGlsl("tex")}\nvec4 glow(vec2 p) {\n  wearLattice(p, vec2(${hs[0]}, ${hs[1]}), vec3(0.2, 0.9, 0.8), vec2(0.0, 1.0), 0.002, vec2(0.002, 0.0), vec2(0.0, 0.002), 1.0);\n  return wearGlow;\n}`, [], { textureGrad: () => [0, 0, 0, 0] });
  const green = (x: number, under: number): number => (p.call("glow", [[x, hs[1]! - under]], { tex: 1, fogColor: [0.1, 0.09, 0.15] }).value as number[])[1]!;

  it("is one, 5 to 6 cm wide, from end to end, in a rail of 10 cm", () => {
    const line = green(0, LATTICE.core);
    const lit = Array.from({ length: 200 }, (_, i) => i * 0.001).filter((u) => green(0, u) > line - 0.01).length / 1000;
    expect(lit).toBeGreaterThan(0.05);
    expect(lit).toBeLessThan(0.06);
    for (let x = -4.55; x < 4.6; x += 0.25) expect(green(x, LATTICE.core)).toBeCloseTo(line, 5);
    // None along its foot, and the ground begins past the rail.
    expect(green(0, LATTICE.high - LATTICE.core)).toBeLessThan(line - 0.05);
    expect(green(0, 0.095)).toBeGreaterThan(green(0, 0.105) + 0.05);
  });

  it("has the comb's rail right behind it and over it, so the ink of the edge is not drawn on it, near and on a phone", () => {
    for (const lite of [false, true]) {
      const blocks = planFronts2077([clinic.f], lite, over).built.get(clinic.f)!.get(wall)!;
      const top = Math.max(...blocks.filter((b) => b.part === "crown-net").map((b) => b.y1));
      const rails = blocks.filter((b) => b.part === "crown-rail");
      expect(rails.length).toBe(3);
      for (const r of rails) {
        expect(r.y0).toBeLessThan(top);
        expect(r.y1).toBeGreaterThan(top + 0.1);
        expect(NET.out - r.to).toBeGreaterThan(0.005);
        expect(NET.out - r.to).toBeLessThan(0.02);
      }
    }
  });
});
