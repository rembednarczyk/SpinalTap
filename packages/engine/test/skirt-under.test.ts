import { beforeAll, describe, expect, it } from "vitest";
import { type Camera, FreeCamera, type Mesh, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { DENT_FLAG, DENT_SCALE } from "../src/npr/cloth-dent";
import { CharacterModels } from "../src/renderer/character-models";
import type { CharacterRig } from "../src/renderer/character-rig";
import { buildCivilian } from "../src/renderer/characters";
import { Skin, middleOf } from "../src/renderer/cloth-room";
import { Loadouts } from "../src/renderer/loadout";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { UnderSkirt } from "../src/renderer/skirt-under";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { GAME } from "./boots-cast";
import { type On, clothBones, clothScene, tube } from "./cloth-figure";
import { modelScene, serveModels } from "./game-models";
import { until } from "./two-hand-cast";

/* The file's own short skirt under an older figure's long one (G-2110): not drawn on her, drawn on all others. */

type Who = keyof NonNullable<typeof GAME.cast>;
const LONG: readonly Who[] = ["ume", "sachiko", "kiku", "setsuko"];

const stage = () => {
  serveModels();
  const scene = modelScene();
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const models = new CharacterModels({ library, loadouts: new Loadouts(scene, materials, new WeaponMounts(library, {}), () => {}), addCaster: () => {}, scene, materials });
  models.setManifest(GAME);
  let count = 0;
  const dress = async (who: Who): Promise<CharacterRig> => {
    const rig = buildCivilian(scene, materials, `${who}-${count++}`);
    models.dress(rig, { fallback: "civilian", cast: who }, rig.root.name);
    await until(() => models.loadingCount === 0);
    return rig;
  };
  const meshes = (rig: CharacterRig): Mesh[] => (models.of(rig)!.model.meshes as Mesh[]).filter((m) => m.getTotalIndices() > 0);
  return { scene, models, dress, meshes, frame: () => scene.onBeforeRenderObservable.notifyObservers(scene) };
};

const partOf = (m: Mesh) => toonSourceOf(m)?.source.part ?? "";
/** The triangles a mesh draws, by its own sub-meshes. */
const drawn = (m: Mesh): string[] => {
  const ix = m.getIndices()!;
  return m.subMeshes.flatMap((s) => Array.from({ length: s.indexCount / 3 }, (_, i) => [0, 1, 2].map((k) => ix[s.indexStart + i * 3 + k]!).join()));
};
const allOf = (m: Mesh): string[] => Array.from({ length: m.getTotalIndices() / 3 }, (_, i) => Array.from(m.getIndices()!.slice(i * 3, i * 3 + 3)).join()).sort();
const heights = (m: Mesh, triangle: string): number[] => triangle.split(",").map((v) => m.getVerticesData(VertexBuffer.PositionKind)![Number(v) * 3 + 1]!);
const whole = (meshes: Mesh[]): boolean => meshes.every((m) => drawn(m).length === m.getTotalIndices() / 3);

describe("the file's short skirt under a long one", () => {
  const s = stage();
  let file: Map<string, string[]>;
  let plain: CharacterRig;
  const old = new Map<Who, CharacterRig>();
  beforeAll(async () => {
    // The same file without a long skirt, dressed first: what it draws is the file's.
    plain = await s.dress("archivist");
    file = new Map(s.meshes(plain).map((m) => [m.name.replace(/^.*?-m-/, ""), allOf(m)]));
    for (const who of LONG) old.set(who, await s.dress(who));
    s.frame();
  }, 20_000);

  it.each(LONG)("%s draws neither the skirt nor the thighs under it, and her legs from its hem down", (who) => {
    const meshes = s.meshes(old.get(who)!);
    const legs = meshes.find((m) => partOf(m) === "legs")!;
    const all = allOf(legs).flatMap((t) => heights(legs, t));
    const [hem, belt] = [all.reduce((a, b) => Math.min(a, b)), all.reduce((a, b) => Math.max(a, b))];
    const left = drawn(legs);
    // The belt stays, under the top's hem: the long skirt begins there.
    expect(left.length).toBeGreaterThan(0);
    expect(left.length).toBeLessThan(allOf(legs).length / 2);
    // ... and nothing of it comes down to the top's hem, where it would show.
    const top = meshes.filter((m) => partOf(m) === "torso").flatMap((m) => allOf(m).flatMap((t) => heights(m, t))).reduce((a, b) => Math.min(a, b));
    for (const t of left) expect(Math.min(...heights(legs, t))).toBeGreaterThan(top + 0.015);
    const skin = meshes.find((m) => partOf(m) === "skin" && drawn(m).length < m.getTotalIndices() / 3)!;
    const on = new Set(drawn(skin));
    const gone = allOf(skin).filter((t) => !on.has(t));
    expect(gone.length).toBeGreaterThan(100);
    // None that goes on under the hem of the short skirt, none over the long one's waist.
    for (const t of gone) {
      expect(Math.min(...heights(skin, t))).toBeGreaterThanOrEqual(hem);
      expect(Math.min(...heights(skin, t))).toBeLessThan(belt - 0.05);
    }
    expect(meshes.filter((m) => !["legs", "skin"].includes(partOf(m))).every((m) => drawn(m).length === m.getTotalIndices() / 3)).toBe(true);
  });

  it("leaves the file's geometry whole, and who shares it draws all of it", () => {
    const own = s.meshes(plain);
    expect(own.some((m) => m.geometry === s.meshes(old.get("ume")!).find((o) => partOf(o) === "legs")!.geometry)).toBe(true);
    expect(whole(own)).toBe(true);
    for (const m of own) expect(drawn(m).sort()).toEqual(file.get(m.name.replace(/^.*?-m-/, "")));
  });

  it("is drawn while the long skirt is off, seated or falling, and gone when she is up again", () => {
    const rig = old.get("kiku")!;
    const seen = (): boolean => (s.frame(), whole(s.meshes(rig)));
    expect(seen()).toBe(false);
    rig.doing = ["sit"];
    expect(seen()).toBe(true);
    rig.doing = [];
    expect(seen()).toBe(false);
    rig.knockout = 1;
    expect(seen()).toBe(true);
    rig.knockout = 0;
    expect(seen()).toBe(false);
  });

  it("goes whole into her shadow, which the long skirt does not cast, and not into the picture after it", () => {
    s.frame();
    const under = s.meshes(old.get("sachiko")!).filter((m) => !whole([m]));
    expect(under.length).toBe(2);
    const moon = new FreeCamera("moon-camera", Vector3.Zero(), s.scene, false);
    const picture = s.scene.activeCamera;
    const drawnAt = (camera: Camera | null): boolean[] => {
      s.scene.activeCamera = camera;
      return under.map((m) => {
        m.onBeforeRenderObservable.notifyObservers(m);
        const is = whole([m]);
        m.onAfterRenderObservable.notifyObservers(m);
        return is;
      });
    };
    expect(drawnAt(moon)).toEqual([true, true]);
    expect(under.some((m) => whole([m]))).toBe(false);
    expect(drawnAt(picture)).toEqual([false, false]);
    moon.dispose();
    s.scene.activeCamera = picture;
  });

  it.each(LONG)("%s has the end of her top under the long skirt also where an arm presses that in", (who) => {
    const rig = old.get(who)!;
    const { model, retarget, worn } = s.models.of(rig)!;
    const skirt = worn.skirt!;
    const size = rig.upper!.bare.arm.upper / rig.reach!.upper;
    const top = (model.meshes as Mesh[]).filter((m) => partOf(m) === "torso");
    const middle = middleOf(top[0]!.skeleton!);
    const [at, weights] = [VertexBuffer.PositionKind, VertexBuffer.MatricesWeightsKind].map((k) => skirt.getVerticesData(k)!) as [Float32Array, Float32Array];
    const [rest, pressed] = [new Float32Array(at.length), new Float32Array(at.length)];
    const rooms: [height: number, room: number, ahead: number][] = [];
    const p = new Vector3();
    for (let i = 0; i < at.length / 3; i++) {
      retarget.toModel(p.set(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!).scaleInPlace(size), p);
      p.toArray(rest, i * 3);
      const room = ((weights[i * 4]! - DENT_FLAG) / DENT_SCALE) * size;
      rooms.push([p.y, room, middle[1] - p.z]);
      const long = Math.hypot(p.x - middle[0], p.z - middle[1]);
      p.x -= ((p.x - middle[0]) / long) * room;
      p.z -= ((p.z - middle[1]) / long) * room;
      p.toArray(pressed, i * 3);
    }
    const [still, dented] = [rest, pressed].map((points) => {
      const cloth = new Skin();
      cloth.add({ at: points, bones: [], weights: [], triangles: skirt.getIndices()! });
      return cloth;
    }) as [Skin, Skin];
    const waist = Math.max(...rooms.map(([y]) => y));
    let under = 0;
    for (const m of [...top, ...worn.shells]) {
      const points = m.getVerticesData(VertexBuffer.PositionKind)!;
      for (const v of new Set(m.getIndices()!)) {
        const [x, y, z] = [points[v * 3]!, points[v * 3 + 1]!, points[v * 3 + 2]!];
        const long = Math.hypot(x - middle[0], z - middle[1]);
        // A shell's inner side goes in to the middle, and in front the top hangs over the skirt.
        if (y >= waist || long < 0.05 || z < middle[1]) continue;
        const [dx, dz] = [(x - middle[0]) / long, (z - middle[1]) / long];
        // Some of it at the sides too: `from` still takes 5 mm out through the skirt for under it.
        if (still.from(x + dx * 0.005, y, z + dz * 0.005, dx, dz, 1) > 0.5) continue;
        under++;
        expect(dented.from(x, y, z, dx, dz, 1)).toBeLessThan(0.5);
      }
    }
    expect(under).toBeGreaterThan(10);
    // In front it goes in with the top that hangs over it: kept out there, it cut the hem to steps.
    expect(Math.min(...rooms.filter(([y, , ahead]) => y > waist - 0.07 && ahead > 0.1).map(([, room]) => room))).toBeGreaterThan(0.01);
    // Under the top's end the skirt gives way to the hands as before.
    expect(Math.max(...rooms.filter(([y]) => y < waist - 0.12).map(([, room]) => room))).toBeGreaterThan(0.03);
  });

  it("is drawn again when the look is taken off", () => {
    const rig = old.get("setsuko")!;
    const meshes = s.meshes(rig);
    expect(whole(meshes)).toBe(false);
    s.models.release(rig);
    expect(whole(meshes)).toBe(true);
    s.frame();
    expect(whole(meshes)).toBe(true);
  });

  it("leaves what goes on under the hem alone, as trousers do", () => {
    const meshes = s.meshes(plain);
    const head = 1.388;
    const hem = Math.min(...allOf(meshes.find((m) => partOf(m) === "legs")!).flatMap((t) => heights(meshes.find((m) => partOf(m) === "legs")!, t)));
    const under = (over: number): boolean => {
      const u = new UnderSkirt(meshes, { waist: 0.936, hem: hem - over, head });
      u.sync(true);
      const cut = !whole(meshes);
      u.undo();
      return cut;
    };
    expect(under(0.055)).toBe(true);
    expect(under(0.045)).toBe(false);
  });
});

describe("what counts as under the long skirt, on plain tubes", () => {
  /** A long skirt from 93 cm down to 20, on a figure whose head's bone is at 1.4 m; its short one ends at 60 cm. */
  const drawnFrom = (on: On = { J_Bip_C_Hips: 1 }): { legs: number; skin: number; gone: number } => {
    const scene = clothScene();
    const bones = clothBones(scene);
    const legs = tube(bones, "legs", { from: 0.6, to: 1.1, radius: 0.12 });
    const skin = tube(bones, "skin", { from: 0.3, to: 1.2, radius: 0.1, on: () => on });
    const under = new UnderSkirt([legs, skin], { waist: 0.93, hem: 0.2, head: 1.4 });
    under.sync(true);
    const lowest = (m: Mesh): number => Math.min(...drawn(m).map((t) => Math.min(...heights(m, t))));
    const all = drawn(skin);
    const out = { legs: lowest(legs), skin: all.filter((t) => Math.min(...heights(skin, t)) >= 0.6).length, gone: skin.getTotalIndices() / 3 - all.length };
    scene.getEngine().dispose();
    return out;
  };
  it("the short skirt from 2 cm under the long one's waist, and the skin with it, no lower than the short one's hem", () => {
    const { legs, gone } = drawnFrom();
    expect(legs).toBeCloseTo(0.91, 5);
    // From 60 cm to 91, a row of 72 triangles a centimetre.
    expect(gone).toBe(31 * 72);
  });
  it("not a hand beside the hips: more than a twentieth of its weight on an arm", () => {
    expect(drawnFrom({ J_Bip_C_Hips: 0.96, J_Bip_L_Hand: 0.04 }).gone).toBe(31 * 72);
    expect(drawnFrom({ J_Bip_C_Hips: 0.94, J_Bip_L_Hand: 0.06 }).gone).toBe(0);
  });
});
