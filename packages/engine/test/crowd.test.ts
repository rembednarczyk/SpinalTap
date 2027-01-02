import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { INK_MARK_GLSL } from "../src/npr/painted-ink";
import { TOON_VERTEX } from "../src/npr/toon-shader-vertex";
import { preprocess } from "./glsl-functions";
import { describe, expect, it } from "vitest";
import { type Crossing, SIDEWALKS, SIDEWALK_HEIGHT, type Walkway } from "@seki/sim";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { WARM_JACKETS, crowdLook } from "../src/renderer/crowd-look";
import { freshPuppet, gaitJoints, partMatrices, plantedHips, poseParts, puppetPose, setPuppetActivity, stepPuppet } from "../src/renderer/crowd-pose";
import { PART, PART_COUNT, buildPuppet, puppetDims } from "../src/renderer/crowd-puppet";
import { CrowdViews } from "../src/renderer/crowd-views";
import { easeLift, groundLift } from "../src/renderer/ground-lift";
import { MeshSink } from "../src/renderer/mesh-sink";
import { planSidewalks } from "../src/renderer/sidewalk-plan";

const still = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

/** World position of a template vertex at a pose. */
const lowest = (look: number, umbrella: boolean, pose = puppetPose(freshPuppet(), 0, puppetDims(1.7, 1), umbrella)) => {
  const t = buildPuppet(crowdLook(look), umbrella);
  const parts = partMatrices();
  poseParts(parts, t.dims, puppetPose(freshPuppet(), 0, t.dims, umbrella) ?? pose, 0, 0, 0, 0);
  let min = Infinity;
  let max = -Infinity;
  for (let v = 0; v < t.vertexCount; v++) {
    const m = parts[t.parts[v]!]!;
    const y = m[4]! * t.positions[v * 3]! + m[5]! * t.positions[v * 3 + 1]! + m[6]! * t.positions[v * 3 + 2]! + m[7]!;
    min = Math.min(min, y);
    max = Math.max(max, y);
  }
  return { min, max, template: t };
};

describe("the crowd in the sheet shading (ADR-0142)", () => {
  it("has its hair marked for the light on its edges, and nothing else", () => {
    const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    for (const seed of [1, 2, 3, 5, 8]) {
      const look = crowdLook(seed), { colors } = buildPuppet(look, false, true), hair = hex(look.colors.hair);
      const flags = (own: boolean) => new Set(Array.from({ length: colors.length / 4 }, (_, i) => i).filter((i) => hair.every((v, k) => Math.abs(colors[4 * i + k]! - v) < 1e-6) === own).map((i) => Math.round(colors[4 * i + 3]! * 100) / 100));
      expect([...flags(true)]).toEqual([0.9]);
      expect([...flags(false)].every((a) => a === 0 || a === 1)).toBe(true);
    }
  });
  it("has them lean outwards, and not at all on what is a few centimetres thin", () => {
    const look = Array.from({ length: 40 }, (_, i) => crowdLook(i)).find((l) => l.trim)!;
    const [flat, round] = [buildPuppet(look, false), buildPuppet(look, false, true)];
    const at = (a: Float32Array, i: number) => [0, 1, 2].map((k) => a[3 * i + k]!);
    let thin = 0;
    for (let i = 0; i < flat.vertexCount; i++) if (flat.colors[4 * i + 3] === 0) { thin++; expect(at(round.normals, i)).toEqual(at(flat.normals, i)); }
    expect(thin).toBeGreaterThan(20);
    for (let q = 0; q + 3 < flat.vertexCount && flat.parts[q] !== PART.head; q += 4) {
      const middle = [0, 1, 2].map((k) => [0, 1, 2, 3].reduce((sum, j) => sum + flat.positions[3 * (q + j) + k]! / 4, 0));
      for (let i = q; i < q + 4; i++) expect(at(round.normals, i).reduce((sum, n, k) => sum + (n - flat.normals[3 * i + k]!) * (flat.positions[3 * i + k]! - middle[k]!), 0)).toBeGreaterThan(-1e-3);
    }
  });
  it("has them run evenly over a wall that widens: whole at its widest corner, shorter at the narrow one, and the program leaves them so", () => {
    const { normals } = buildPuppet(crowdLook(5), false, true);
    const long = Array.from({ length: normals.length / 3 }, (_, i) => Math.hypot(...normals.slice(3 * i, 3 * i + 3)));
    expect(Math.max(...long)).toBeCloseTo(1, 5);
    expect(long.filter((l) => l < 0.99).length).toBeGreaterThan(40);
    expect(Math.min(...long)).toBeGreaterThan(0.7);
    const end = (defines: string[]) => /vNormal = (.*);/.exec(preprocess(TOON_VERTEX, defines))![1];
    expect([end(["SHEET", "SHEET_VERTEX_TONE"]), end(["SHEET"]), end([])]).toEqual(["nw", "normalize(nw)", "normalize(nw)"]);
  });
  it("has none short enough, anywhere on a wall, for the ink to take it for a gleam, whose own are", () => {
    const gleam = Number(/dot\(vNormal, vNormal\) < ([\d.]+)\)/.exec(INK_MARK_GLSL)![1]);
    let least = 1;
    for (let seed = 0; seed < 40; seed++) {
      const { normals, indices } = buildPuppet(crowdLook(seed), seed % 2 === 1, true);
      const at = (i: number) => [0, 1, 2].map((k) => normals[3 * indices[i]! + k]!);
      for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [at(t), at(t + 1), at(t + 2)] as const;
        // Across a triangle they are mixed: its corners, the middles of its sides and its own.
        for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]] as const) least = Math.min(least, a.reduce((sum, n, k) => sum + (n * u + b[k]! * v + c[k]! * w) ** 2, 0));
      }
    }
    expect(least).toBeGreaterThan(gleam);
    expect(least).toBeLessThan(gleam * 1.2);
    // The vertex shader halves a gleam's.
    expect(gleam).toBeGreaterThan(0.25);
  });
  it("has the normals of its boxes lean round at their corners, and the same shape", () => {
    const [flat, round] = [buildPuppet(crowdLook(5), false), buildPuppet(crowdLook(5), false, true)];
    expect([round.positions, round.colors]).toEqual([flat.positions, flat.colors]);
    const turn = Array.from({ length: flat.vertexCount }, (_, i) => [0, 1, 2].reduce((sum, k) => sum + flat.normals[3 * i + k]! * round.normals[3 * i + k]!, 0) / Math.hypot(...round.normals.slice(3 * i, 3 * i + 3)));
    // Flat in the middle would be 1: a wall's corner leans by 0.8 to its side.
    expect(Math.min(...turn)).toBeGreaterThan(0.6);
    expect(turn.filter((t) => t < 0.95).length).toBeGreaterThan(flat.vertexCount / 3);
    expect(turn.some((t) => t > 0.999)).toBe(true);
  });
});

describe("residents' looks and figures (ADR-0041)", () => {
  it("a look is a pure function of its seed, and the seeds give a varied crowd", () => {
    expect(crowdLook(42)).toEqual(crowdLook(42));
    const looks = Array.from({ length: 300 }, (_, i) => crowdLook(i * 7919));
    expect(new Set(looks.map((l) => l.hair)).size).toBe(5);
    expect(new Set(looks.map((l) => l.garment)).size).toBe(2);
    expect(new Set(looks.map((l) => l.colors.top)).size).toBeGreaterThan(10);
    for (const l of looks) {
      expect(l.height).toBeGreaterThanOrEqual(1.5);
      expect(l.height).toBeLessThanOrEqual(1.9);
    }
  });

  it("nobody wears a coat: the torso's cloth ends at the hips, a third in warm jackets, skirts on two women in seven (user 20.11)", () => {
    const seeds = Array.from({ length: 2000 }, (_, i) => i);
    let lowestTorso = Infinity;
    for (const seed of seeds) {
      const t = buildPuppet(crowdLook(seed), false);
      // Torso parts are laid out from the hip pivot: nothing of the top hangs below it.
      for (let v = 0; v < t.vertexCount; v++) if (t.parts[v] === PART.torso) lowestTorso = Math.min(lowestTorso, t.positions[v * 3 + 1]!);
    }
    expect(lowestTorso).toBeGreaterThanOrEqual(0);
    const looks = seeds.map(crowdLook);
    const women = looks.filter((l) => l.female);
    const share = (n: number, of: number) => n / of;
    expect(share(women.filter((l) => l.garment === "skirt").length, women.length)).toBeCloseTo(2 / 7, 1);
    expect(looks.filter((l) => !l.female).every((l) => l.garment === "jacket")).toBe(true);
    expect(share(looks.filter((l) => (WARM_JACKETS as readonly string[]).includes(l.colors.top)).length, looks.length)).toBeGreaterThan(0.25);
  });

  it("a figure stands on the ground at its height; an umbrella rises above the head", () => {
    for (const seed of [1, 99, 12345, 777777]) {
      const plain = lowest(seed, false);
      expect(plain.min).toBeGreaterThan(-0.03);
      expect(plain.min).toBeLessThan(0.03);
      expect(plain.max).toBeGreaterThan(crowdLook(seed).height - 0.12);
      expect(plain.max).toBeLessThan(crowdLook(seed).height + 0.12);
      expect(lowest(seed, true).max).toBeGreaterThan(1.95);
      const t = plain.template;
      expect(t.vertexCount).toBeLessThan(800);
      for (const i of t.indices) expect(i).toBeLessThan(t.vertexCount);
      for (const p of t.parts) expect(p).toBeLessThan(PART_COUNT);
      expect(t.colors.length).toBe(t.vertexCount * 4);
    }
  });

  it("walking swings the legs against each other; standing still does not", () => {
    const step = gaitJoints(Math.PI / 2, 1.3);
    expect(step.legLX).toBeCloseTo(-step.legRX);
    expect(Math.abs(step.legLX)).toBeGreaterThan(0.4);
    expect(gaitJoints(Math.PI / 2, 0).legLX).toBe(0);
    // Running leans forward and bends the elbows.
    expect(gaitJoints(1, 3.4).lean).toBeGreaterThan(0.1);
  });

  it("an activity and a cower blend in; seated and cowering figures drop their hips, the umbrella arm holds", () => {
    const d = puppetDims(1.7, 1);
    const s = freshPuppet();
    setPuppetActivity(s, "sit");
    for (let i = 0; i < 30; i++) stepPuppet(s, 0, 0, 1 / 30);
    expect(puppetPose(s, 0, d, false).dropY).toBeLessThan(-0.3);
    const c = freshPuppet();
    for (let i = 0; i < 30; i++) stepPuppet(c, 0, 1, 1 / 30);
    const down = puppetPose(c, 0, d, true);
    expect(down.dropY).toBeLessThan(-0.3);
    expect(down.armLX - down.lean).toBeCloseTo(-0.55);
    expect(plantedHips(d, 0, 0.04).y).toBeCloseTo(0);
  });

  it("a spread opens the feet: the knees go out from under the hips (G-511)", () => {
    const t = buildPuppet(crowdLook(5), false);
    const parts = partMatrices();
    const pose = puppetPose(freshPuppet(), 0, t.dims, false);
    poseParts(parts, t.dims, pose, 0, 0, 0, 0);
    const [l, r] = [parts[PART.shinL]![3]!, parts[PART.shinR]![3]!];
    poseParts(parts, t.dims, { ...pose, spread: 0.2 }, 0, 0, 0, 0);
    // The figure's left is -X.
    expect(parts[PART.shinL]![3]).toBeLessThan(l - 0.05);
    expect(parts[PART.shinR]![3]).toBeGreaterThan(r + 0.05);
  });

  it("the hands pass beside the hips and the skirt, not through them and not wide of them (G-2011)", () => {
    const looks = Array.from({ length: 40 }, (_, i) => crowdLook(i * 7919));
    expect(new Set(looks.map((l) => l.garment))).toContain("skirt");
    for (const look of looks) {
      const t = buildPuppet(look, false);
      const parts = partMatrices();
      const verts = (part: number): [number, number, number][] => {
        const m = parts[part]!;
        const at = (v: number, r: number): number => m[r]! * t.positions[v * 3]! + m[r + 1]! * t.positions[v * 3 + 1]! + m[r + 2]! * t.positions[v * 3 + 2]! + m[r + 3]!;
        return [...t.parts].flatMap((p, v) => (p === part ? [[at(v, 0), at(v, 4), at(v, 8)] as [number, number, number]] : []));
      };
      for (const [speed, activity] of [[0, null], [1.4, null], [3.4, null], [0, "idle"]] as const) {
        const state = freshPuppet();
        setPuppetActivity(state, activity);
        for (let i = 0; i < 30; i++) stepPuppet(state, speed, 0, 1 / 30);
        const near = [Infinity, Infinity];
        for (let k = 0; k < 8; k++) {
          state.phase = (k * Math.PI) / 4;
          poseParts(parts, t.dims, puppetPose(state, speed, t.dims, false), 0, 0, 0, 0);
          const hips = verts(PART.pelvis);
          for (const [part, side] of [[PART.foreL, -1], [PART.foreR, 1]] as const) {
            for (const [x, y] of verts(part)) {
              // The widest of the hips and the skirt from the next edge down.
              const under = hips.filter((h) => h[1] <= y).map((h) => h[1]);
              const wide = under.length === 0 ? 0 : Math.max(...hips.filter((h) => h[1] >= Math.max(...under) - 1e-6 && h[1] <= y + 0.05).map((h) => Math.abs(h[0])));
              expect(x * side, `look ${look.garment}, ${speed} m/s, ${activity}, phase ${k}`).toBeGreaterThan(wide);
              const s = side === -1 ? 0 : 1;
              near[s] = Math.min(near[s]!, x * side - wide);
            }
          }
        }
        // Under a palm's breadth (8 cm), as the figures near by (`arm-room.test.ts`).
        for (const n of near) expect(n, `look ${look.garment}, ${speed} m/s, ${activity}: off the hips`).toBeLessThan(0.075);
      }
    }
  });

  it("a hand at the phone, a cup, a broom or a cigarette is not in the body (G-2094)", () => {
    for (let n = 0; n < 40; n++) {
      const look = crowdLook(n * 7919);
      const t = buildPuppet(look, false);
      const parts = partMatrices();
      const verts = (part: number): [number, number, number][] => {
        const m = parts[part]!;
        const at = (v: number, r: number): number => m[r]! * t.positions[v * 3]! + m[r + 1]! * t.positions[v * 3 + 1]! + m[r + 2]! * t.positions[v * 3 + 2]! + m[r + 3]!;
        return [...t.parts].flatMap((p, v) => (p === part ? [[at(v, 0), at(v, 4), at(v, 8)] as [number, number, number]] : []));
      };
      for (const activity of ["phone", "drink", "sweep", "smoke"] as const) {
        const state = freshPuppet();
        setPuppetActivity(state, activity);
        for (let i = 0; i < 260; i++) {
          stepPuppet(state, 0, 0, 1 / 30);
          if (i < 30 || i % 10 > 0) continue;
          poseParts(parts, t.dims, puppetPose(state, 0, t.dims, false), 0, 0, 0, 0);
          for (const [part, side] of [[PART.foreL, -1], [PART.foreR, 1]] as const) {
            const hand = verts(part);
            for (const body of [PART.pelvis, PART.torso]) {
              const box = verts(body);
              const [front, back] = [Math.max(...box.map((v) => v[2])), Math.min(...box.map((v) => v[2]))];
              for (const [x, y, z] of hand) {
                const [over, under] = [box.filter((v) => v[1] >= y), box.filter((v) => v[1] <= y)];
                if (over.length === 0 || under.length === 0 || z > front || z < back) continue;
                // As wide as its rows over and under the point are, the nearer the more.
                const [top, low] = [Math.min(...over.map((v) => v[1])), Math.max(...under.map((v) => v[1]))];
                const wideAt = (row: number): number => Math.max(...box.filter((v) => Math.abs(v[1] - row) < 1e-4).map((v) => Math.abs(v[0])));
                const wide = top === low ? wideAt(low) : wideAt(low) + ((wideAt(top) - wideAt(low)) * (y - low)) / (top - low);
                // On its own side past the belly, or before it.
                expect(Math.min(wide - x * side, front - z), `look ${n}, ${activity}, frame ${i}, ${side < 0 ? "left" : "right"}`).toBeLessThan(0.03);
              }
            }
          }
        }
      }
    }
  });

  it("the pelvis follows the position and the facing", () => {
    const t = buildPuppet(crowdLook(5), false);
    const parts = partMatrices();
    poseParts(parts, t.dims, puppetPose(freshPuppet(), 0, t.dims, false), 3, 0.12, -4, Math.PI / 2);
    const pelvis = parts[PART.pelvis]!;
    expect(pelvis[3]).toBeCloseTo(3);
    expect(pelvis[7]).toBeCloseTo(0.12 + t.dims.hipY, 1);
    expect(pelvis[11]).toBeCloseTo(-4);
    // Facing +X: the local forward axis (z) turns into world x.
    expect(pelvis[2]).toBeCloseTo(1);
  });
});

describe("crowd views (ADR-0041)", () => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);

  it("draws everyone in one mesh, leaves out the far ones and lays the buffers out again on a change", () => {
    const eye = { x: 0, z: 0 };
    const crowd = new CrowdViews({ scene, materials, eye: () => eye, drawDistance: 30 });
    crowd.spawn(1, { kind: "crowd", look: 11, umbrella: false }, still);
    crowd.spawn(2, { kind: "crowd", look: 12, umbrella: true }, { ...still, position: { x: 2, y: 0, z: 1 }, speed: 1.2 });
    crowd.spawn(3, { kind: "crowd", look: 13, umbrella: false }, { ...still, position: { x: 80, y: 0, z: 0 } });
    crowd.update(1 / 60);
    const mesh = crowd.meshOrNull!;
    expect(scene.meshes.filter((m) => m.name === "crowd")).toHaveLength(1);
    expect(crowd.size).toBe(3);
    expect(crowd.drawn).toBe(2);
    expect(mesh.isEnabled()).toBe(true);
    expect(mesh.renderOutline).toBe(true);
    const verts = mesh.getTotalVertices();
    crowd.setActivity(1, "phone");
    expect(crowd.move(2, { ...still, position: { x: 3, y: 0, z: 1 }, speed: 1.2 })).toBe(true);
    expect(crowd.move(9, still)).toBe(false);
    crowd.despawn(3);
    crowd.update(1 / 60);
    expect(mesh.getTotalVertices()).toBeLessThan(verts);
    crowd.clear();
    crowd.update(1 / 60);
    expect(mesh.isEnabled()).toBe(false);
  });
});

describe("sidewalks in the picture (ADR-0041)", () => {
  /** A strip of the game's own along a street (Lublin's come from the map, ADR-0045). */
  const WALK: Walkway = { chunk: "test", minX: 0, maxX: 20, minZ: 0, maxZ: 3, kerbs: ["z+"] };
  const CROSS: Crossing = { chunk: "test", minX: 8, maxX: 11, minZ: 3, maxZ: 10, along: "z" };

  it("lift nobody when the content has no strips of its own; ease a lift like a step", () => {
    expect(SIDEWALKS).toHaveLength(0);
    expect(groundLift(0, 0, 0)).toBe(0);
    expect(easeLift(0, SIDEWALK_HEIGHT, 1 / 60)).toBeGreaterThan(0);
    expect(easeLift(0, SIDEWALK_HEIGHT, 1)).toBe(SIDEWALK_HEIGHT);
    expect(easeLift(SIDEWALK_HEIGHT, 0, 1)).toBe(0);
  });

  it("bake slabs, kerbs, joints and crossings into a chunk's dressing, nothing for a chunk without", () => {
    const sink = new MeshSink();
    planSidewalks(sink, "test", [WALK], [CROSS]);
    expect(sink.vertexCount).toBeGreaterThan(100);
    const top = Math.max(...sink.positions.filter((_, i) => i % 3 === 1));
    expect(top).toBeCloseTo(SIDEWALK_HEIGHT + 0.012, 3);
    const none = new MeshSink();
    planSidewalks(none, "nowhere", [WALK], [CROSS]);
    expect(none.empty).toBe(true);
  });
});
