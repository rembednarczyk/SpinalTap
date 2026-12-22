import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type FigurePart, type FigureShape, ModelLibrary, ToonMaterials, figureShape } from "@seki/engine";
import { Scene } from "../../../packages/engine/src/babylon.ts";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { glbJson, partLabels } from "../src/glb.ts";
import { figureReport } from "../src/measure/report.ts";
import { insideOut, shifted, box } from "./shapes.ts";

/** The acceptance of ADR-0132 E2b on a file of the game: each planted fault is found, and the clean file has none. */

const FILE = new URL("../../../packages/app/public/models/ganger.vrm", import.meta.url);
const engine = new NullEngine();
const FACTS = { headHeight: 1.5, hipHeight: 0.96, masculine: true, springs: false, face: [], meshes: 14, triangles: 15112 };
let bind: FigureShape;
let labels: Record<string, string>;

beforeAll(async () => {
  const bytes = readFileSync(FILE);
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(bytes).buffer) }));
  const scene = new Scene(engine);
  const model = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url: "ganger.vrm" }, "m");
  bind = figureShape({ model }, "bind");
  labels = partLabels(glbJson(bytes)!);
});
afterAll(() => {
  engine.dispose();
  vi.unstubAllGlobals();
});

const labelOf = (p: string): string => labels[p] ?? p;
const report = (rest: FigureShape, posed: FigureShape) => figureReport(FACTS, rest, [{ name: "stoi", standing: true, shape: posed }], labelOf);
const changed = (role: string, change: (p: FigurePart) => FigurePart): FigureShape => ({ ...bind, parts: bind.parts.map((p) => (p.role === role ? change(p) : p)) });

describe("the report on ganger.vrm", () => {
  it("finds nothing in the file as it is, and its sizes", () => {
    const r = report(bind, bind);
    expect(r.faults).toEqual([]);
    expect(r.size.height).toBeCloseTo(174.9, 0);
    expect(r.size.withHair).toBeCloseTo(175.7, 0);
    // Measured 22.12; a girth of the file moves only with the file or with the definition of the level.
    const want = { szyja: 34.2, klatka: 75.2, biust: 88.1, talia: 70.8, biodra: 84.8, ramie_l: 40.4, ramie_p: 40.4, udo_l: 51.3, udo_p: 51.3 };
    for (const [k, cm] of Object.entries(want)) expect(r.size.over[k as keyof typeof want], k).toBeCloseTo(cm, 0);
    expect(r.size.skin.talia).toBeCloseTo(60.9, 0);
  });

  it("finds a plate that sinks 8 mm into the shirt in a pose, by the materials' names", () => {
    const shirt = bind.parts.find((p) => p.role === "torso")!;
    // The point of the shirt furthest to the front; the plate rests 2 mm before it.
    let [x, y, z] = [0, 0, -Infinity];
    for (let i = 0; i < shirt.positions.length; i += 3) if (shirt.positions[i + 2]! > z) [x, y, z] = shirt.positions.subarray(i, i + 3) as unknown as [number, number, number];
    const plate = box("Plyta", [x - 0.03, y - 0.03, z + 0.002], [x + 0.03, y + 0.03, z + 0.05], 6, bind.boneNames.indexOf("cchest"));
    const sunk = shifted(plate, [0, 0, -0.01]);
    const { faults } = report({ ...bind, parts: [...bind.parts, plate] }, { ...bind, parts: [...bind.parts, sunk] });
    expect(faults).toEqual([expect.stringMatching(/^stoi: (Plyta wchodzi w M00_001_01_Tops_01_CLOTH|M00_001_01_Tops_01_CLOTH wchodzi w Plyta) na 8\.0 mm przy kości c/)]);
  });

  it("finds the trousers turned inside out, by triangles or by normals", () => {
    const trousers = "M00_001_01_Bottoms_01_CLOTH";
    const whole = changed("legs", (p) => insideOut(p, true));
    expect(report(whole, whole).faults).toEqual([expect.stringMatching(new RegExp(`^${trousers}: część wywrócona`))]);
    const lit = changed("legs", (p) => ({ ...p, normals: p.normals.map((x) => -x) }));
    expect(report(lit, lit).faults).toEqual([`${trousers}: normalne przeciwne do ścian na 100% trójkątów`]);
  });

  it("finds the figure 3 cm over the floor", () => {
    const lifted = { ...bind, parts: bind.parts.map((p) => shifted(p, [0, 0.03, 0])) };
    expect(report(bind, lifted).faults).toEqual([expect.stringMatching(/^stoi: stopy (2\.9|3\.0) cm nad podłogą$/)]);
  });
});

describe("the names of a file's parts", () => {
  it("are its materials, with the node in front where two share one", () => {
    expect(labels.Body_primitive5).toBe("M00_001_01_Accessory_Tie_01_CLOTH");
    const json = { nodes: [{ name: "A", mesh: 0 }, { name: "B", mesh: 1 }, { name: "kosc" }], meshes: [{ primitives: [{ material: 0 }, { material: 1 }] }, { primitives: [{ material: 0 }] }], materials: [{ name: "skóra" }, { name: "stal" }] };
    expect(partLabels(json)).toEqual({ A_primitive0: "A_primitive0: skóra", A_primitive1: "stal", B: "B: skóra" });
    expect(glbJson(new Uint8Array(40))).toBeNull();
  });
});
