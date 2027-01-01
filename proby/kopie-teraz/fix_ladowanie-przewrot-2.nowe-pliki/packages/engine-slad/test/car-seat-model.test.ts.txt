import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { type CarPose, type Transform, driverSeat, vehicleSpec } from "@seki/core";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, Scene, Vector3, VertexBuffer } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { kitUvs, mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { pickFromPool } from "../src/renderer/model-cast";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { vehicleTemplates } from "../src/renderer/vehicle-models";
import { readModelFile, serveModels } from "./game-models";
import { cropped, depthIn, facesAt, floorUnder, seatCabins, underFloor } from "./seat-cabins";
import { weightsOf } from "./weights-of";

/*
 * Seated at a car on the game's models (ADR-0097). A dressed model hangs on the rig's body with its
 * hips its own legs' length over its feet, so its own hip joints go on the seat (21.11). The car is
 * the street's low sports car, as tall as a Countach: its close-up's floor is 0.21 m over the road
 * and its roof falls from 1.05 m over the seat to under 1.0 m behind it. User's notes of 3.12: her
 * head had gone through the roof, then, the seat lowered to 0.15 m, her legs hung through the floor
 * under the car. The heroine (1.68 m since) sits laid back with her legs out to the pedals: wholly
 * between the floor and the roof, measured on the skinned vertices.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const SEAT = driverSeat(vehicleSpec("hatchback"));

const at = (n: { computeWorldMatrix(force: boolean): { getTranslation(): Vector3 } } | null): Vector3 => n!.computeWorldMatrix(true).getTranslation();

/** The close-up's surfaces over the point (x, z) of its frame, lowest first: the floor, the roof. */
const closeUp = (() => {
  const file = (name: string): ArrayBuffer => {
    const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  };
  const kit = parseCityKit(file("city-kit.glb"));
  const props = mergeCityProps(parseCityProps(file("city-props.glb")), mergeCityProps(parseCityProps(file("vehicle-props.glb")), parseCityProps(file("vehicles/veh-koziol-hi.glb"))));
  return vehicleTemplates(kit, "hatchback", 0, { props: { data: props, uvs: kitUvs(props, kit) }, variant: { key: "veh-koziol", weight: 1 } })!.high!;
})();
const surfacesAt = (x: number, z: number): number[] => {
  const [P, I] = [closeUp.positions, closeUp.indices];
  const ys: number[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!] as const);
    const d = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((x - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (z - a![2])) / d;
    const w = ((b![0] - a![0]) * (z - a![2]) - (x - a![0]) * (b![2] - a![2])) / d;
    if (u >= 0 && w >= 0 && u + w <= 1) ys.push(a![1] + u * (b![1] - a![1]) + w * (c![1] - a![1]));
  }
  return ys.sort((p, q) => p - q);
};

/** The figures' skinned vertices in the world (their pose as drawn). */
const skinned = (meshes: readonly AbstractMesh[]): Vector3[] => {
  const out: Vector3[] = [];
  for (const m of meshes) {
    m.skeleton?.prepare(true);
    const pos = m.getPositionData(true, true);
    if (!pos) continue;
    const wm = m.computeWorldMatrix(true);
    for (let i = 0; i < pos.length; i += 3) out.push(Vector3.TransformCoordinates(new Vector3(pos[i]!, pos[i + 1]!, pos[i + 2]!), wm));
  }
  return out;
};

/** A figure's feet: its skinned vertices round each ankle (`ankles`) and below it, the soles. */
const feetOf = (body: readonly Vector3[], ankles: readonly Vector3[]): Vector3[] =>
  body.filter((v) => ankles.some((a) => Math.hypot(v.x - a.x, v.z - a.z) < 0.25 && v.y < a.y + 0.03));

interface Seated {
  readonly scene: Scene;
  readonly views: CharacterViews;
  readonly seated: Transform;
}

/**
 * Seated scenes a test only read, by act and figures, kept for the next test that seats the same
 * and moves them. Each scene loads its files anew, and the loader skins every vertex of a skinned
 * mesh to bound it: about 0.6 s a figure, most of a test that reads (CI's unit test time, 4.12).
 */
const kept = new Map<string, Promise<Seated>>();
const engines: NullEngine[] = [];
const keyOf = (act: CarPose["act"], who: readonly [number, CharacterDescriptor][]): string => `${act}:${who.map(([id]) => id).join(",")}`;

/** A seated scene to read only: kept for the next test that seats the same. */
const seatToRead = (act: CarPose["act"], who: readonly [number, CharacterDescriptor][]): Promise<Seated> => {
  const key = keyOf(act, who);
  const seated = kept.get(key) ?? seatViews(act, who);
  kept.set(key, seated);
  return seated;
};

/** A seated scene to move: the one a test before only read, else a new one. */
const seatToMove = (act: CarPose["act"], who: readonly [number, CharacterDescriptor][]): Promise<Seated> => {
  const key = keyOf(act, who);
  const seated = kept.get(key);
  kept.delete(key);
  serveModels();
  return seated ?? seatViews(act, who);
};

// The scenes no test keeps go with their engines: Babylon holds every engine, and with it the files' vertex data (G-620).
afterEach(async () => {
  vi.unstubAllGlobals();
  const keep = new Set((await Promise.all(kept.values())).map((s) => s.scene.getEngine()));
  for (const e of engines.splice(0)) {
    if (keep.has(e)) engines.push(e);
    else e.dispose();
  }
});
afterAll(() => {
  kept.clear();
  for (const e of engines.splice(0)) e.dispose();
});

const seatViews = async (act: CarPose["act"], who: readonly [number, CharacterDescriptor][]): Promise<Seated> => {
  serveModels();
  const engine = new NullEngine();
  engines.push(engine);
  const scene = new Scene(engine);
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 1.6, -4) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => 999,
    lift: () => 0,
  });
  views.setCharacterModels(GAME);
  const car: CarPose = { act, t: 0.5, yaw: 0, seat: SEAT, floor: 0 };
  const seated: Transform = { position: { x: SEAT.x, y: 0, z: SEAT.z }, yaw: 0, pitch: 0, speed: 0, car };
  for (const [id, d] of who) views.spawn(id, d, seated);
  for (let i = 0; i < 6000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  for (let i = 0; i < 4; i++) views.update(1 / 30);
  return { scene, views, seated };
};

const bone = (scene: Scene, id: number, name: string) => scene.getTransformNodeByName(`e${id}-m-J_Bip_${name}`);

const HEROINE: readonly [number, CharacterDescriptor][] = [[1, { kind: "heroine" } as CharacterDescriptor]];
/** The heroine and the street's looks 0 and 2 (short-legged), 3 and 4 (long-legged, 1.84 and 1.92 m). */
const STREET: readonly [number, CharacterDescriptor][] = [
  [1, { kind: "heroine" } as CharacterDescriptor],
  ...[0, 2, 3, 4].map((look): [number, CharacterDescriptor] => [100 + look, { kind: "npc", preset: "civilian", look } as CharacterDescriptor]),
];
const CLIP_LENGTH: Readonly<Record<"enter" | "drive" | "exit" | "pulled", number>> = {
  enter: BODY_CLIPS.carEnter.cycle,
  drive: BODY_CLIPS.carDrive.cycle,
  exit: BODY_CLIPS.carExit.cycle,
  pulled: 3.6,
};

/**
 * The close-up's top over (x, z) where the cabin has a roof (the top of two surfaces or more, from 0.85 m
 * up), on a 5 mm grid: its triangles laid on the grid once, as `surfacesAt` finds them at each cell's centre.
 */
const ROOF_GRID = { cell: 0.005, x0: -1, z0: -2.4, nx: 400, nz: 960 } as const;
let roofGrid: { top: Float32Array; layers: Uint8Array } | null = null;
const roofAt = (x: number, z: number): number | null => {
  const g = ROOF_GRID;
  if (!roofGrid) {
    const [top, layers] = [new Float32Array(g.nx * g.nz).fill(-Infinity), new Uint8Array(g.nx * g.nz)];
    const [P, I] = [closeUp.positions, closeUp.indices];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!] as const);
      const d = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2]);
      if (Math.abs(d) < 1e-12) continue;
      const cells = (lo: number, hi: number, o: number, n: number): [number, number] => [Math.max(0, Math.ceil((lo - o) / g.cell - 0.5)), Math.min(n - 1, Math.floor((hi - o) / g.cell - 0.5))];
      const [i0, i1] = cells(Math.min(a![0], b![0], c![0]), Math.max(a![0], b![0], c![0]), g.x0, g.nx);
      const [k0, k1] = cells(Math.min(a![2], b![2], c![2]), Math.max(a![2], b![2], c![2]), g.z0, g.nz);
      for (let ix = i0; ix <= i1; ix++)
        for (let iz = k0; iz <= k1; iz++) {
          const [px, pz] = [g.x0 + (ix + 0.5) * g.cell, g.z0 + (iz + 0.5) * g.cell];
          const u = ((px - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (pz - a![2])) / d;
          const w = ((b![0] - a![0]) * (pz - a![2]) - (px - a![0]) * (b![2] - a![2])) / d;
          if (u < 0 || w < 0 || u + w > 1) continue;
          const k = ix * g.nz + iz;
          layers[k] = Math.min(255, layers[k]! + 1);
          top[k] = Math.max(top[k]!, a![1] + u * (b![1] - a![1]) + w * (c![1] - a![1]));
        }
    }
    roofGrid = { top, layers };
  }
  const [ix, iz] = [Math.floor((x - g.x0) / g.cell), Math.floor((z - g.z0) / g.cell)];
  if (ix < 0 || iz < 0 || ix >= g.nx || iz >= g.nz) return null;
  const k = ix * g.nz + iz;
  return roofGrid.layers[k]! >= 2 && roofGrid.top[k]! >= 0.85 ? roofGrid.top[k]! : null;
};

/** A skinned mesh's data that do not change from frame to frame, read once. */
interface Skin {
  readonly bind: ArrayLike<number> | null;
  readonly index: ArrayLike<number> | null;
  readonly weight: ArrayLike<number> | null;
  readonly indexExtra: ArrayLike<number> | null;
  readonly weightExtra: ArrayLike<number> | null;
}
const skins = new WeakMap<AbstractMesh, Skin>();
const skinOf = (m: AbstractMesh): Skin => {
  let skin = skins.get(m);
  if (!skin) {
    const extra = m.numBoneInfluencers > 4;
    skin = {
      // A face's shape keys change from frame to frame: read with them each frame.
      bind: m.morphTargetManager ? null : m.getVerticesData(VertexBuffer.PositionKind),
      index: m.getVerticesData(VertexBuffer.MatricesIndicesKind),
      weight: weightsOf(m),
      indexExtra: extra ? m.getVerticesData(VertexBuffer.MatricesIndicesExtraKind) : null,
      weightExtra: extra ? m.getVerticesData(VertexBuffer.MatricesWeightsExtraKind) : null,
    };
    skins.set(m, skin);
  }
  return skin;
};

/**
 * How far the meshes' skinned vertices go over the roof where each is (m, worst; -Infinity under no
 * roof), their pose as drawn. Skinned as Babylon's `getPositionData(true, true)` skins them (its
 * `ApplySkeleton`: the bones' matrices summed by weight, the vertex through the sum), without a copy
 * of the mesh and a matrix object a vertex: those were two thirds of a test's time on CI (4.12).
 */
const blend = new Float64Array(16);
const addBones = (bones: Float32Array, index: ArrayLike<number>, weight: ArrayLike<number>, k: number): void => {
  for (let j = 0; j < 4; j++) {
    const wt = weight[k + j]!;
    if (!(wt > 0)) continue;
    const o = Math.floor(index[k + j]!) * 16;
    for (let e = 0; e < 16; e++) blend[e]! += bones[o + e]! * wt;
  }
};
const overRoof = (meshes: readonly AbstractMesh[]): number => {
  let worst = -Infinity;
  for (const m of meshes) {
    const skin = skinOf(m);
    const pos = skin.bind ?? m.getPositionData(false, true);
    if (!pos) continue;
    m.skeleton?.prepare(true);
    const bones = m.skeleton && skin.index && skin.weight ? m.skeleton.getTransformMatrices(m) : null;
    const w = m.computeWorldMatrix(true).m;
    for (let i = 0, k = 0; i < pos.length; i += 3, k += 4) {
      let x = pos[i]!;
      let y = pos[i + 1]!;
      let z = pos[i + 2]!;
      if (bones) {
        blend.fill(0);
        addBones(bones, skin.index!, skin.weight!, k);
        if (skin.indexExtra && skin.weightExtra) addBones(bones, skin.indexExtra, skin.weightExtra, k);
        const b = blend;
        const r = x * b[3]! + y * b[7]! + z * b[11]! + b[15]!;
        const bx = (x * b[0]! + y * b[4]! + z * b[8]! + b[12]!) / r;
        const by = (x * b[1]! + y * b[5]! + z * b[9]! + b[13]!) / r;
        z = (x * b[2]! + y * b[6]! + z * b[10]! + b[14]!) / r;
        x = bx;
        y = by;
      }
      const h = x * w[3]! + y * w[7]! + z * w[11]! + w[15]!;
      const wy = (x * w[1]! + y * w[5]! + z * w[9]! + w[13]!) / h;
      if (wy < 0.8) continue;
      const roof = roofAt((x * w[0]! + y * w[4]! + z * w[8]! + w[12]!) / h, (x * w[2]! + y * w[6]! + z * w[10]! + w[14]!) / h);
      if (roof !== null) worst = Math.max(worst, wy - roof);
    }
  }
  return worst;
};

/**
 * How far the figures' skinned vertices go over the roof where each is (m, worst), every `step` s of the
 * act's clip from `from` s (seated anew there) to `to` s.
 */
const worstOverRoof = async (act: "drive" | "pulled", who: readonly [number, CharacterDescriptor][], step: number, from = 0, to = CLIP_LENGTH[act]): Promise<number> => {
  const { scene, views, seated } = await seatToMove(act, who);
  let worst = -Infinity;
  for (let k = Math.round(from / step); k * step <= to + 1e-6; k++) {
    const t = k * step;
    for (const [id] of who) views.move(id, { ...seated, car: { ...seated.car!, t } });
    views.update(1 / 30);
    for (const [id] of who) worst = Math.max(worst, overRoof(scene.meshes.filter((m) => m.name.startsWith(`e${id}-`) && m.getTotalVertices() > 0 && m.isEnabled())));
  }
  return worst;
};

describe("a dressed model at a car's wheel (ADR-0097)", () => {
  it.each(["drive", "pulled"] as const)("%s: its hip joints on the seat, the heroine's and the street's short and tall", { timeout: 60000 }, async (act) => {
    // Read only: the scene goes on to the test that moves the same figures in the same act.
    const { scene } = await seatToRead(act, STREET);
    for (const [id] of STREET) {
      expect(bone(scene, id, "C_Head"), `e${id} dressed`).not.toBeNull();
      const hips = (at(bone(scene, id, "L_UpperLeg")).y + at(bone(scene, id, "R_UpperLeg")).y) / 2;
      expect(hips, `e${id}'s hip joints`).toBeCloseTo(SEAT.y, 1);
    }
  });

  it("never throws a head across the car: the heroine's and the street's, getting in, at the wheel, getting out, pulled out (verifier, 3.12)", { timeout: 240000 }, async () => {
    // Held under the roof by turning the torso the nearer way, a pulled driver's head went over the top in
    // one frame, 0.6-0.7 m. The clips themselves move a head up to 0.16 m in 0.05 s (main, 3.12).
    const { scene, views, seated } = await seatToMove("drive", STREET);
    for (const act of ["enter", "drive", "exit", "pulled"] as const) {
      const last = new Map<number, Vector3>();
      let worst = 0;
      for (let t = 0; t <= CLIP_LENGTH[act] + 1e-6; t += 0.05) {
        for (const [id] of STREET) views.move(id, { ...seated, car: { ...seated.car!, act, t } });
        views.update(1 / 30);
        for (const [id] of STREET) {
          const head = at(bone(scene, id, "C_Head"));
          const before = last.get(id);
          if (before) worst = Math.max(worst, head.subtract(before).length());
          last.set(id, head);
        }
      }
      expect(worst, act).toBeLessThan(0.2);
    }
  });

  it("pulled: the driver bent no further back than the head half the torso over the hips, its head no faster than the clip's, frame by frame (verifier, 3.12)", { timeout: 120000 }, async () => {
    // Out by the door the limit fell under the hips: the street's bent back over the road (look 3's head
    // 7 mm over it) and their heads ran 0.12-0.24 m a frame. Off the clip alone (main): heads 0.25-0.35 m
    // over the hips at the lowest, at most 0.054 m a frame.
    const { scene, views, seated } = await seatToMove("pulled", STREET);
    const last = new Map<number, Vector3>();
    let [step, low] = [0, Infinity];
    for (let t = 0; t <= CLIP_LENGTH.pulled + 1e-6; t += 1 / 60) {
      for (const [id] of STREET) views.move(id, { ...seated, car: { ...seated.car!, t } });
      views.update(1 / 60);
      for (const [id] of STREET) {
        const head = at(bone(scene, id, "C_Head"));
        low = Math.min(low, head.y - at(bone(scene, id, "C_Hips")).y);
        const before = last.get(id);
        if (before) step = Math.max(step, head.subtract(before).length());
        last.set(id, head);
      }
    }
    expect(low).toBeGreaterThan(0.2);
    expect(step).toBeLessThan(0.065);
  });

  // Only the short drive the low sports car, as in a Countach: the tallest of the street (1.84, 1.92 m)
  // went 3.2 cm through its roof at the wheel and 5.1 cm through the door's top pulled out.
  const drivers = (): [number, CharacterDescriptor][] => {
    const pool = GAME.pools?.driver ?? [];
    expect(pool.length).toBeGreaterThan(0);
    return pool.map((spec, k): [number, CharacterDescriptor] => {
      const look = Array.from({ length: 1000 }, (_, i) => i).find((i) => pickFromPool(pool, i)?.url === spec.url);
      expect(look, spec.url).toBeDefined();
      return [200 + k, { kind: "npc", preset: "civilian", driver: true, look } as CharacterDescriptor];
    });
  };

  it("drive: a street car's driver, whichever file of the drivers' pool, wholly under the roof (ADR-0097, user's decision of 3.12, G-1093)", { timeout: 120000 }, async () => {
    expect(await worstOverRoof("drive", drivers(), 0.1)).toBeLessThan(0);
  });

  // Pulled out, in two halves of the clip, each seated anew at its start: the pose at a time of the clip
  // is the same whichever frames came before it (seated anew at 1.8 s, the same to the bit; at 0.9 s,
  // within 0.1 mm, the hair's springs), and the whole clip in one test was over half its time on CI
  // (13 s at main's pace, 4.12).
  it.each([
    ["first", 0, CLIP_LENGTH.pulled / 2 - 0.025],
    ["second", CLIP_LENGTH.pulled / 2, CLIP_LENGTH.pulled],
  ] as const)("pulled: a street car's driver, whichever file of the drivers' pool, wholly under the roof and the door's top, the clip's %s half (ADR-0097, 3.12, G-1093)", { timeout: 120000 }, async (_, from, to) => {
    expect(await worstOverRoof("pulled", drivers(), 0.05, from, to)).toBeLessThan(0);
  });

  it("drive: the heroine wholly over the floor under her feet and under her roof, her heel 15-20 cm under her hips, her seat 5-7 cm over the floor (G-1557)", { timeout: 60000 }, async () => {
    // Read only: the scene goes on to the test of the whole clip below.
    const { scene } = await seatToRead("drive", HEROINE);
    const body = skinned(scene.meshes.filter((m) => m.name.startsWith("e1-") && m.getTotalVertices() > 0 && m.isEnabled()));
    expect(body.length).toBeGreaterThan(1000);
    const hips = (at(bone(scene, 1, "L_UpperLeg")).y + at(bone(scene, 1, "R_UpperLeg")).y) / 2;
    // The user's decision of 18.12: the shins laid down to the heels 15-20 cm under the hips (the pose of 3.12: 7.8 cm),
    // the thighs as they were; the floor under her feet 0.13-0.15 m, her seat 0.19-0.20 m (the floor under her
    // hips was 0.21 m, the cushion lying on it).
    for (const side of ["L", "R"]) {
      const [ankle, knee] = [at(bone(scene, 1, `${side}_Foot`)), at(bone(scene, 1, `${side}_LowerLeg`))];
      const sole = feetOf(body, [ankle]).reduce((a, v) => (v.y < a.y ? v : a));
      expect(hips - sole.y, side).toBeGreaterThan(0.15);
      expect(hips - sole.y, side).toBeLessThan(0.2);
      expect(knee.y - hips, side).toBeCloseTo(0.062, 2);
      expect(knee.z - SEAT.z, side).toBeCloseTo(0.364, 2);
      expect(ankle.z - SEAT.z, side).toBeGreaterThan(0.6);
      // The floor under her sole read from over it (a sole under the floor's top read the face under it, verifier of
      // 19.12), her sole on it: 2.6 cm over it, its lowest vertex.
      const floor = floorUnder(closeUp, sole.x, sole.z, sole.y + 0.05)!;
      expect(floor, side).toBeGreaterThan(0.1295);
      expect(floor, side).toBeLessThan(0.1505);
      expect(sole.y - floor, side).toBeGreaterThan(0);
      expect(sole.y - floor, side).toBeLessThan(0.035);
      // Nothing of her under the floor where her feet are.
      expect(Math.min(...body.map((v) => v.y))).toBeGreaterThan(floor);
    }
    const seat = facesAt(closeUp, SEAT.x, SEAT.z).filter((f) => f.y < SEAT.y - 0.08).at(-1)!.y;
    expect(seat).toBeGreaterThan(0.1895);
    expect(seat).toBeLessThan(0.2005);
    expect(seat - floorUnder(closeUp, SEAT.x, SEAT.z + 0.85, 0.3)!).toBeGreaterThan(0.04);
    // Her head under the roof where it is.
    const top = body.reduce((a, v) => (v.y > a.y ? v : a));
    const roof = surfacesAt(top.x, top.z).at(-1)!;
    expect(top.y).toBeLessThan(roof);
  });

  // G-1557: her heel 17.5 cm under her hips stood 3.8 cm in the Kozioł's toe board and 8 cm in the Porsche's, 2-8 cm under
  // the floors of the Kozioł and the Datsun (0.21 m). Every cabin on its own body, its height over a car's (`rise`).
  it("drive: the heroine's and a hijacked car's driver's feet over the floor of every cabin she drives, ahead of its toe board, their knees out of its dashboard (G-1557)", { timeout: 60000 }, async () => {
    const who = [...HEROINE, ...drivers()];
    const { scene } = await seatToRead("drive", who);
    const cabins = seatCabins();
    const found: string[] = [];
    for (const [id] of who) {
      const body = skinned(scene.meshes.filter((m) => m.name.startsWith(`e${id}-`) && m.getTotalVertices() > 0 && m.isEnabled()));
      const feet = feetOf(body, ["L", "R"].map((s) => at(bone(scene, id, `${s}_Foot`))));
      const knees = ["L", "R"].map((s) => at(bone(scene, id, `${s}_LowerLeg`)));
      const legs = body.filter((v) => knees.some((k) => Vector3.Distance(v, k) < 0.15));
      for (const { name, template, seat, rise } of cabins) {
        // The cabin's faces round her legs, from her knees to her toes.
        const near = cropped(template, seat.x - 0.4, seat.x + 0.4, seat.z + 0.1, seat.z + 1.3);
        const deepest = (vs: Vector3[], depth: typeof depthIn, reach: number) => Math.max(0, ...vs.map((v) => depth(near, v.x - SEAT.x + seat.x, v.y + rise, v.z - SEAT.z + seat.z, reach)));
        // A foot under the floor or in the toe board, whatever faces down on the way (the cyber's floor sheet); a knee in
        // the dashboard is under its top, its underside 0.3 m under it at most.
        const [inFloor, inDash] = [deepest(feet, underFloor, 0.12), deepest(legs, depthIn, 0.4)];
        if (inFloor > 0 || inDash > 0) found.push(`e${id} ${name}: feet ${inFloor.toFixed(3)}, knees ${inDash.toFixed(3)} deep`);
      }
    }
    expect(found).toEqual([]);
    // Their floors and seats as the decision's: 0.13-0.15 m under her feet, 0.19-0.20 m under her hips.
    for (const { name, template, seat, rise } of cabins) {
      const floor = floorUnder(template, seat.x, seat.z + 0.85, rise + 0.3)! - rise;
      const cushion = facesAt(template, seat.x, seat.z).filter((f) => f.y < seat.y - 0.08).at(-1)!.y - rise;
      expect([name, floor > 0.1295 && floor < 0.1505, cushion > 0.1895 && cushion < 0.2005]).toEqual([name, true, true]);
    }
  });

  it("drive: the heroine wholly under the roof, every vertex where it is, the whole clip through (verifier, 3.12)", { timeout: 120000 }, async () => {
    // Laid back, the back of her head went 1.9 cm through the roof falling to the rear window.
    // At the wheel her head moves under 5 mm in 0.05 s (the continuity test above), so every 0.1 s will do.
    expect(await worstOverRoof("drive", HEROINE, 0.1)).toBeLessThan(0);
  });

});
