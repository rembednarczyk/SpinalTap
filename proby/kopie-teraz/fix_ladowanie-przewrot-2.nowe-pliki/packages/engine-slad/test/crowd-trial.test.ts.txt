// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { BindBonesParameters, Bone, type AbstractMesh, FreeCamera, Matrix, type MeshClass, Scene, Skeleton, Vector3 } from "../src/babylon";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { crowdLook } from "../src/renderer/crowd-look";
import { CrowdViews } from "../src/renderer/crowd-views";
import { CrowdTrial } from "../src/renderer/trial/crowd-trial";
import { AT, FAR_BONES, NEAR_BONES, type TrialLibrary, type TrialPlace, VERTEX_BYTES, readLibrary } from "../src/renderer/trial/library";
import { LEVEL_MARGIN, LEVEL_PIXELS, type Level, NEAR_SLOTS, chooseLevels, levelFor, pixelHeight } from "../src/renderer/trial/lod";
import { MATRICES_PER_ROW, MatrixSkeleton, matrixTextureSize } from "../src/renderer/trial/matrix-skeleton";
import { TrialPerson } from "../src/renderer/trial/people";
import type { TrialMeshOptions } from "../src/renderer/trial/trial-mesh";

/** The feasibility trial of the crowd (T0): people who are all different, in three meshes with one array of bones each. */

const FILE = new URL("../../app/public/crowd-trial/crowd-trial.bin", import.meta.url);
let library: TrialLibrary;
beforeAll(() => {
  const b = (readFileSync as (u: URL) => Uint8Array)(FILE);
  library = readLibrary(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
});

/** The camera of the trial: 2.2 m behind the player on the spot, the game's 80 degrees across at 16:9. */
const EYE = new Vector3(528.8, 1.78, -53.55);
const FOV = 2 * Math.atan((Math.tan((40 * Math.PI) / 180) * 9) / 16);

const crowd = (places: readonly TrialPlace[], outline = true, withShadow = false) => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const shadow = withShadow ? new MoonShadow(scene, NIGHT_RIG, 28, 256) : null;
  const camera = new FreeCamera("eye", EYE, scene);
  camera.fov = FOV;
  camera.setTarget(EYE.add(new Vector3(1, 0, 0)));
  let clock = 0;
  const trial = new CrowdTrial({ scene, materials, shadow, outline, camera, lift: () => 0, now: () => (clock += 2) }, library, places);
  scene.activeCamera = camera;
  return { scene, trial, shadow };
};

/** What one of the crowd's meshes draws now: its vertices, those of them its triangles name, the bones. */
const drawnOf = (trial: CrowdTrial, which: "near" | "middle" | "far") => {
  const { mesh, options } = (trial as unknown as Record<typeof which, { mesh: MeshClass; options: TrialMeshOptions }>)[which];
  const indices = (mesh.getIndices() as Uint32Array).slice(0, mesh.subMeshes[0]!.indexCount);
  return { vertices: options.vertices, used: [...new Set(indices)], matrices: options.skeleton.matrices };
};

/** A vertex of `bytes` through its bones in `matrices`, as the shaders take it. */
const skinned = (bytes: Uint8Array, vertex: number, matrices: Float32Array, shift = 0): [number, number, number] => {
  const v = new DataView(bytes.buffer, bytes.byteOffset + vertex * VERTEX_BYTES, VERTEX_BYTES);
  const p = [0, 4, 8].map((k) => v.getFloat32(AT.position + k, true));
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const w = v.getUint8(AT.weights + i) / 255;
    const m = (v.getUint16(AT.bones + i * 2, true) + shift) * 16;
    for (let r = 0; r < 3; r++) out[r]! += w * (matrices[m + r]! * p[0]! + matrices[m + 4 + r]! * p[1]! + matrices[m + 8 + r]! * p[2]! + matrices[m + 12 + r]!);
  }
  return out;
};

const everyVertex = (person: TrialPerson, level: 0 | 1 | 2 | 3, first: number, matrices: Float32Array, shift = 0) => {
  const l = person.body.levels[level]!;
  const bytes = new Uint8Array(l.vertexCount * VERTEX_BYTES);
  person.write(bytes, 0, l, first);
  return Array.from({ length: l.vertexCount }, (_, v) => skinned(bytes, v, matrices, shift));
};

describe("the trial's file", () => {
  it("holds two bodies in four levels at the design's triangles, 48 bytes a vertex, and 128 points", () => {
    expect(library.bodies.map((b) => b.name)).toEqual(["base-female", "ganger"]);
    for (const b of library.bodies) {
      const triangles = b.levels.map((l) => l.indices.length / 3);
      [10_000, 4_000, 1_200, 400].forEach((most, k) => {
        expect(triangles[k]).toBeLessThanOrEqual(most * 1.1);
        expect(triangles[k]).toBeGreaterThan(most * 0.9);
      });
      for (const l of b.levels) expect(Math.max(...l.indices)).toBe(l.vertexCount - 1);
    }
    expect(library.places.people).toHaveLength(128);
  });

  it("is refused when it is another file", () => {
    expect(() => readLibrary(new ArrayBuffer(16))).toThrow(/not a TLUM/);
  });
});

describe("the version of a person by its height on the screen", () => {
  it("changes at each limit, held 7.5% past it both ways", () => {
    LEVEL_PIXELS.forEach((limit, i) => {
      const [near, far] = [i as Level, (i + 1) as Level];
      expect(levelFor(limit + 0.01, null)).toBe(near);
      expect(levelFor(limit - 0.01, null)).toBe(far);
      expect(levelFor(limit * (1 - LEVEL_MARGIN) + 0.01, near)).toBe(near);
      expect(levelFor(limit * (1 - LEVEL_MARGIN) - 0.01, near)).toBe(far);
      expect(levelFor(limit * (1 + LEVEL_MARGIN) - 0.01, far)).toBe(far);
      expect(levelFor(limit * (1 + LEVEL_MARGIN) + 0.01, far)).toBe(near);
    });
    expect(LEVEL_MARGIN * 2).toBeCloseTo(0.15, 6);
  });

  it("counts a person of 1.7 m at 8, 20 and 45 m as the design's 243, 97 and 43 pixels, and a zoom as nearer", () => {
    [8, 20, 45].forEach((d, i) => expect(pixelHeight(1.7, d, FOV)).toBeCloseTo(LEVEL_PIXELS[i]!, 0));
    expect(pixelHeight(1.7, 20, FOV / 2)).toBeGreaterThan(pixelHeight(1.7, 20, FOV) * 2);
  });

  it("gives the bodies of L0 to the eight nearest, the ninth waits in L1", () => {
    const pixels = Array.from({ length: NEAR_SLOTS + 1 }, (_, i) => 300 + i);
    const out: (Level | null)[] = pixels.map(() => null);
    chooseLevels(pixels, out);
    expect(out).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0]);
    const eight: (Level | null)[] = out.slice(1);
    chooseLevels(pixels.slice(1), eight);
    expect(eight.every((l) => l === 0)).toBe(true);
  });
});

describe("the skeleton without bone objects", () => {
  const texturing = () => {
    const engine = new NullEngine();
    Object.assign(engine.getCaps(), { textureFloat: true, maxVertexTextureImageUnits: 4, maxTextureSize: 4096 });
    return new Scene(engine);
  };

  it("sizes its texture for its matrices and one more, on both sides of a full row", () => {
    expect(matrixTextureSize(MATRICES_PER_ROW - 1)).toEqual({ width: 1024, height: 1 });
    expect(matrixTextureSize(MATRICES_PER_ROW)).toEqual({ width: 1024, height: 2 });
    expect(matrixTextureSize(128 * FAR_BONES)).toEqual({ width: 1024, height: 13 });
  });

  it("hands Babylon's binding its own texture and size, the way this version of Babylon asks for them", () => {
    const scene = texturing();
    // Babylon's own skeleton: `_computeTextureSize` sets the size `BindBonesParameters` reads. When this fails after an
    // upgrade, read `Bones/skeleton` again before trusting `MatrixSkeleton`.
    const plain = new Skeleton("plain", "plain", scene);
    for (let i = 0; i < 3; i++) new Bone(`b${i}`, plain, null, Matrix.Identity());
    const size = (plain as unknown as { _computeTextureSize(): number })._computeTextureSize();
    expect([size, plain._textureWidth, plain._textureHeight]).toEqual([4 * 16, 16, 1]);

    const ours = new MatrixSkeleton("ours", 300, scene);
    ours.upload();
    expect(ours.isUsingTextureForMatrices).toBe(true);
    expect(ours.bones).toHaveLength(0);
    const bound: unknown[] = [];
    const effect = { getUniformIndex: () => 0, setTexture: (n: string, t: unknown) => bound.push(n, t), setFloat2: (n: string, a: number, b: number) => bound.push(n, a, b) };
    const mesh = { useBones: true, computeBonesUsingShaders: true, skeleton: ours };
    BindBonesParameters(mesh as never, effect as never);
    expect(bound).toEqual(["boneSampler", ours.getTransformMatrixTexture(mesh as never as AbstractMesh), "boneTextureInfo", 1024, 2]);
    expect(bound[1]).not.toBeNull();
    // Babylon prepares every skeleton before a frame; ours keeps what the crowd wrote.
    ours.matrices[5] = 7;
    ours.prepare();
    expect(ours.getTransformMatrices()[5]).toBe(7);
  });

  it("draws the stopped pose only inside the pass it was stopped for", () => {
    const ours = new MatrixSkeleton("ours", 10, texturing());
    ours.upload();
    const live = ours.getTransformMatrixTexture(null as never);
    const pass = { enter: () => {}, leave: () => {} };
    ours.stopPose({ enter: (run) => (pass.enter = run), leave: (run) => (pass.leave = run) });
    expect(ours.getTransformMatrixTexture(null as never)).toBe(live);
    pass.enter();
    expect(ours.getTransformMatrixTexture(null as never)).not.toBe(live);
    pass.leave();
    expect(ours.getTransformMatrixTexture(null as never)).toBe(live);
  });
});

describe("a person's copy and pose", () => {
  it("person 17 takes the matrices from 17 × 24, and one person off stands elsewhere", () => {
    const people = library.places.people.slice(0, 20).map((p, i) => new TrialPerson(library.bodies, p, i));
    const matrices = new Float32Array(20 * FAR_BONES * 16);
    people.forEach((p, i) => p.pose(matrices, i * FAR_BONES, false, 0));
    const it17 = people[17]!;
    const bytes = new Uint8Array(it17.body.levels[1]!.vertexCount * VERTEX_BYTES);
    it17.write(bytes, 0, it17.body.levels[1]!, 17 * FAR_BONES);
    const view = new DataView(bytes.buffer);
    const bones = Array.from({ length: bytes.length / VERTEX_BYTES }, (_, v) => view.getUint16(v * VERTEX_BYTES + AT.bones, true));
    expect(Math.min(...bones)).toBe(17 * 24);
    expect(Math.max(...bones)).toBeLessThan(18 * 24);
    const far = (shift: number) => Math.max(...everyVertex(it17, 1, 17 * FAR_BONES, matrices, shift).map(([x, , z]) => Math.hypot(x - it17.x, z - it17.z)));
    expect(far(0)).toBeLessThan(1.1);
    expect(far(-FAR_BONES)).toBeGreaterThan(1.3);
    expect(far(FAR_BONES)).toBeGreaterThan(1.3);
  });

  it("stands on its feet at its own height in every version, and sits and cowers lower", () => {
    const at = (act: TrialPlace["act"], index = 1) => new TrialPerson(library.bodies, { x: 10, y: 0, z: 5, yaw: 1, act }, index);
    const span = (person: TrialPerson, level: 0 | 1 | 2 | 3) => {
      const bones = level === 0 ? NEAR_BONES : FAR_BONES;
      const matrices = new Float32Array(bones * 16);
      person.pose(matrices, 0, level === 0, 0);
      const y = everyVertex(person, level, 0, matrices).map((v) => v[1]);
      return { min: Math.min(...y), max: Math.max(...y) };
    };
    for (const index of [0, 1, 2, 3])
      for (const level of [0, 1, 2, 3] as const) {
        const person = at("stand", index);
        const { min, max } = span(person, level);
        expect(Math.abs(min), `person ${index}, L${level}`).toBeLessThan(0.04);
        expect(Math.abs(max - person.height), `person ${index}, L${level}`).toBeLessThan(0.08);
      }
    const [stand, sit, cower] = (["stand", "sit", "cower"] as const).map((act) => span(at(act), 1).max);
    expect(sit!).toBeLessThan(stand! - 0.25);
    expect(cower!).toBeLessThan(stand! - 0.25);
  });

  it("walks its way there and back and never past its ends", () => {
    const p = new TrialPerson(library.bodies, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, act: "walk", d: 6 }, 3);
    const xs = Array.from({ length: 400 }, () => (p.step(0.05), p.x));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(6);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5.8);
  });

  it("walks at a person's pace, about a metre a second", () => {
    const paces = Array.from({ length: 30 }, (_, i) => {
      const p = new TrialPerson(library.bodies, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, act: "walk", d: 1000 }, i);
      const from = p.x;
      p.step(1);
      return Math.abs(p.x - from);
    });
    expect(Math.min(...paces)).toBeGreaterThan(0.9);
    expect(Math.max(...paces)).toBeLessThan(1.4);
  });

  it("wears its look's top: the dye over the atlas's grey is the palette's colour", () => {
    for (const index of [0, 5, 17]) {
      const { top } = crowdLook(7001 + index * 7919).colors;
      const p = new TrialPerson(library.bodies, library.places.people[index]!, index);
      const l = p.body.levels[1]!;
      const slots = Array.from({ length: l.vertexCount }, (_, v) => l.vertices[v * VERTEX_BYTES + AT.color + 3]);
      const bytes = new Uint8Array(l.vertexCount * VERTEX_BYTES);
      p.write(bytes, 0, l, 0);
      const at = slots.indexOf(3) * VERTEX_BYTES + AT.color;
      [1, 3, 5].forEach((k, i) => expect(bytes[at + i]! * 0.72).toBeCloseTo(Math.min(255 * 0.72, parseInt(top.slice(k, k + 2), 16)), -0.5));
    }
  });

  it("differs from the others in height and colours", () => {
    const people = Array.from({ length: 40 }, (_, i) => new TrialPerson(library.bodies, library.places.people[i]!, i));
    expect(new Set(people.map((p) => p.height)).size).toBe(40);
    const colours = people.map((p) => {
      const l = p.body.levels[3]!;
      const bytes = new Uint8Array(l.vertexCount * VERTEX_BYTES);
      p.write(bytes, 0, l, 0);
      return new Set(Array.from({ length: l.vertexCount }, (_, v) => bytes.slice(v * VERTEX_BYTES + AT.color, v * VERTEX_BYTES + AT.color + 3).join())).size;
    });
    expect(Math.min(...colours)).toBeGreaterThan(3);
  });
});

describe("the trial's crowd", () => {
  it("draws the design's versions at the spot of the measurement: 8, 34, 38 and 48 of 128, and 5 and 46 of them", () => {
    const levels = (n: number) => {
      const { trial } = crowd(library.places.people.slice(0, n));
      trial.update(0);
      return trial.cost.levels;
    };
    expect(levels(128)).toEqual([8, 34, 38, 48]);
    expect(levels(46)).toEqual([4, 8, 14, 20]);
    expect(levels(5)).toEqual([2, 3, 0, 0]);
  });

  it("draws every person's own copy of the vertices, in its own place: nobody shares them, near or far", () => {
    const { trial } = crowd(library.places.people);
    trial.update(0.016);
    const copies = (levels: readonly Level[]) => {
      const all = trial.people.flatMap((p, i) => (levels.includes(p.level!) ? [{ p, count: new TrialPerson(library.bodies, library.places.people[i]!, i).body.levels[p.level!]!.vertexCount }] : []));
      return { people: all.map(({ p }) => p), vertices: all.reduce((n, { count }) => n + count, 0) };
    };
    for (const [name, levels] of [["near", [0]], ["middle", [1, 2]], ["far", [3]]] as const) {
      const { vertices, used, matrices } = drawnOf(trial, name);
      const { people, vertices: count } = copies(levels);
      // As many vertices drawn as all these people have together: a shared copy would be cheaper than the crowd is.
      expect(used.length, name).toBe(count);
      // And each person's place has somebody's body on it, nobody's lies far from every place.
      const seen = new Set<number>();
      let farthest = 0;
      for (const v of used) {
        const [x, , z] = skinned(vertices, v, matrices);
        let best = Infinity;
        let who = -1;
        people.forEach((p, i) => {
          const d = Math.hypot(p.x - x, p.z - z);
          if (d < best) [best, who] = [d, i];
        });
        seen.add(who);
        farthest = Math.max(farthest, best);
      }
      expect(seen.size, name).toBe(people.length);
      expect(farthest, name).toBeLessThan(1.1);
    }
  });

  it("counts everyone's vertices of the three far versions and the eight near bodies in the buffers", () => {
    const { trial } = crowd(library.places.people);
    trial.update(0.016);
    const people = library.places.people.map((p, i) => new TrialPerson(library.bodies, p, i));
    const own = people.reduce((n, { body }) => n + [1, 2, 3].reduce((m, l) => m + body.levels[l]!.vertexCount, 0), 0);
    const near = NEAR_SLOTS * Math.max(...library.bodies.map((b) => b.levels[0]!.vertexCount));
    const { bufferBytes } = trial.cost;
    expect(bufferBytes).toBeGreaterThan((own + near) * VERTEX_BYTES);
    expect(bufferBytes).toBeLessThan((own + near) * VERTEX_BYTES * 1.35);
    expect(bufferBytes).toBeLessThan(60 * 1024 * 1024);
  });

  it("costs the same draw calls for 6, 46 and 128 people, and one more a mesh for each pass", async () => {
    const all = library.places.people;
    const calls = async (places: readonly TrialPlace[], outline = true, withShadow = false) => {
      const { scene, trial, shadow } = crowd(places, outline, withShadow);
      const drawn = vi.spyOn(scene.getEngine(), "drawElementsType");
      trial.update(0.016);
      // The outline's shader comes in on its own import, some frames after the first.
      return vi.waitFor(() => {
        shadow?.update(EYE);
        drawn.mockClear();
        scene.render();
        expect(drawn.mock.calls.length).toBe(trial.cost.drawCalls);
        return drawn.mock.calls.length;
      });
    };
    // Two of L0, two of L1, one of L2 and one of L3, so every mesh has somebody.
    const six = [all[0]!, all[1]!, all[2]!, all[3]!, all[14]!, all[30]!];
    // Colour of the three meshes, the outline of two, each drawn twice by Babylon.
    expect([await calls(six), await calls(all.slice(0, 46)), await calls(all)]).toEqual([7, 7, 7]);
    expect(await calls(all, false)).toBe(3);
    // The shadow of the near and the middle mesh; the far one casts none.
    expect([await calls(six, true, true), await calls(all, true, true), await calls(all, false, true)]).toEqual([9, 9, 5]);
  });

  it("lists the triangles of the versions drawn and the time of the crowd's clock", () => {
    const { trial } = crowd(library.places.people);
    expect(trial.update(0.016)).toBe(2);
    const { passTriangles, triangles } = trial.cost;
    expect(passTriangles).toBeGreaterThan(270_000);
    expect(passTriangles).toBeLessThan(285_000 * 1.05);
    expect(triangles).toBeGreaterThan(passTriangles * 2.8);
  });

  it("counts the shadow's triangles once more for the near and the middle people, not for the far ones", () => {
    const [plain, cast] = [crowd(library.places.people), crowd(library.places.people, true, true)].map(({ trial }) => {
      trial.update(0.016);
      return trial;
    });
    const far = plain!.people.reduce((n, p, i) => n + (p.level === 3 ? new TrialPerson(library.bodies, library.places.people[i]!, i).body.levels[3]!.indices.length / 3 : 0), 0);
    expect(cast!.cost.triangles - plain!.cost.triangles).toBe(plain!.cost.passTriangles - far);
  });

  it("leaves no mesh, bones or material behind when it goes", () => {
    const { scene, trial } = crowd(library.places.people.slice(0, 46), true, true);
    trial.update(0.016);
    const names = () => scene.materials.map((m) => m.name).filter((name) => !name.startsWith("moon-shadow"));
    expect([scene.meshes.length, scene.skeletons.length, names().length]).toEqual([3, 2, 2]);
    trial.dispose();
    expect([scene.meshes.length, scene.skeletons.length, names()]).toEqual([0, 0, []]);
  });

  it("holds the people still for a picture", () => {
    const { trial } = crowd(library.places.people.slice(0, 46));
    trial.update(1);
    const before = trial.people;
    trial.still = true;
    trial.update(1);
    expect(trial.people).toEqual(before);
    trial.still = false;
    trial.update(1);
    expect(trial.people).not.toEqual(before);
  });

  it("leaves today's crowd undrawn at a distance of 0, the simulation's residents still known", () => {
    const scene = new Scene(new NullEngine());
    const views = (drawDistance: number) => {
      const v = new CrowdViews({ scene, materials: new ToonMaterials(scene), eye: () => ({ x: 0, z: 0 }), drawDistance });
      v.spawn(1 as never, { kind: "crowd", look: 3, umbrella: false }, { position: { x: 1, y: 0, z: 1 }, yaw: 0, pitch: 0, speed: 0 });
      v.update(0.016);
      return v;
    };
    expect([views(0).drawn, views(0).size, views(90).drawn]).toEqual([0, 1, 1]);
  });
});
