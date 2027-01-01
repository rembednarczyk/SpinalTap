import { beforeAll, describe, expect, it } from "vitest";
import { PLATE_MARK, plateMark } from "../src/npr/super-skin";
import { PANE_MARK, SUPER_MARK } from "../src/npr/toon-panes";
import { WORN_MARK, WORN_TOP, muralMark } from "../src/npr/worn-mark";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { designOf } from "../src/renderer/mapcity/facade2077/assigned";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { MeshSink } from "../src/renderer/mesh-sink";
import { cityFrames, clinicCell } from "./facade2077-fixture";
import { glslProgram } from "./glsl-functions";

/**
 * What the shader reads from the walls of the whole city with the fronts of 2077 (ADR-0143 P3a-3), near, on a phone and from afar:
 * between a face's corners the mark and the alpha must not change, or it reads every style on the way, and nothing but the
 * picture on the clinic may have the picture's mark, or there is a hole in its place.
 */
describe("the marks on the whole city", () => {
  const sinks: Record<string, MeshSink> = {};
  beforeAll(() => {
    const frames = cityFrames();
    for (const lite of [false, true]) {
      const { sink, built } = planFronts2077(frames, lite, clinicCell().over);
      planNearFrames(sink, frames, lite, undefined, () => [], built);
      sinks[lite ? "phone" : "near"] = sink;
    }
    planFarSolids((sinks["far"] = new MeshSink()), frames, true);
    expect(frames.length).toBeGreaterThan(1100);
    expect(frames.filter((f) => designOf(f)).length).toBe(14);
  });
  const markOf = (s: MeshSink, i: number): number => (s.uvs2[2 * i + 1]! < WORN_TOP ? Math.floor(s.uvs2[2 * i + 1]! / WORN_MARK) : -1);

  it.each(["near", "phone", "far"])("are one mark and one alpha to a triangle: %s", (name) => {
    const s = sinks[name]!;
    let marked = 0;
    const torn: string[] = [];
    for (let t = 0; t < s.indices.length; t += 3) {
      const [a, b, c] = [s.indices[t]!, s.indices[t + 1]!, s.indices[t + 2]!];
      const mark = markOf(s, a);
      if (mark > 0) marked++;
      const one = (i: number): boolean => markOf(s, i) === mark && s.colors[4 * i + 3] === s.colors[4 * a + 3];
      if (!one(b) || !one(c)) torn.push([a, b, c].map((i) => `${s.positions[3 * i]!.toFixed(1)} ${s.positions[3 * i + 2]!.toFixed(1)}: ${markOf(s, i)}`).join(" | "));
    }
    expect(torn).toEqual([]);
    expect(marked).toBeGreaterThan(5000);
  });

  it.each(["near", "phone", "far"])("are the picture's on the clinic alone: %s", (name) => {
    const s = sinks[name]!;
    const is = glslProgram(`bool own(vec2 meta) {\n  return ${muralMark("meta")};\n}\n`);
    const known = new Map<string, boolean>();
    const own = (i: number): boolean => {
      const [x, y, a] = [s.uvs2[2 * i]!, s.uvs2[2 * i + 1]!, s.colors[4 * i + 3]!];
      const key = `${x} ${y} ${a}`;
      if (!known.has(key)) known.set(key, is.call("own", [[x, y]], { vColor: [1, 1, 1, a] }).value as boolean);
      return known.get(key)!;
    };
    const at = Array.from({ length: s.vertexCount }, (_, i) => i).filter(own);
    // The clinic's wall over its door, from afar without the picture (`facade2077/mural.ts`).
    if (name !== "far") expect(at.length).toBeGreaterThan(3);
    else expect(at).toEqual([]);
    for (const i of at) expect(Math.hypot(s.positions[3 * i]! - 324, s.positions[3 * i + 2]! + 72.6), `${s.positions[3 * i]} ${s.positions[3 * i + 2]}`).toBeLessThan(4);
  });

  it.each(["near", "phone", "far"])("are one row of plates to a triangle of a superstructure, on the superstructures alone: %s", (name) => {
    const s = sinks[name]!;
    const plated = (i: number): boolean => Math.abs(s.colors[4 * i + 3]! - SUPER_MARK) < 0.05 && s.uvs2[2 * i]! > 0.25 && s.uvs2[2 * i]! < 0.75 && s.uvs2[2 * i + 1]! < PANE_MARK;
    const torn: string[] = [];
    let [plates, gear] = [0, 0];
    for (let t = 0; t < s.indices.length; t += 3) {
      const at = [s.indices[t]!, s.indices[t + 1]!, s.indices[t + 2]!];
      if (!at.some(plated)) continue;
      plates++;
      const marks = at.map((i) => s.uvs2[2 * i]!);
      const code = (marks[0]! - PLATE_MARK.from) / PLATE_MARK.step;
      if (code > PLATE_MARK.gear - 0.5) gear++;
      if (!at.every(plated) || new Set(marks).size > 1 || Math.abs(code - Math.round(code)) > 0.05) torn.push(marks.join());
      // The row told is over the triangle's own highest corner, or there is none.
      const top = Math.round(code) % PLATE_MARK.gear;
      if (marks[0]! !== Math.fround(plateMark()) && top < PLATE_MARK.gear - 1 && Math.max(...at.map((i) => s.uvs[2 * i + 1]!)) > top * 1.7 + 0.01) torn.push(`${top}`);
    }
    expect(torn).toEqual([]);
    expect(plates).toBeGreaterThan(name === "near" ? 200 : 100);
    expect(gear).toBeGreaterThan(10);
  });
});
