import { AssetContainer } from "@babylonjs/core/assetContainer";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, FreeCamera, type Mesh, Quaternion, type Scene, Texture, Vector3, VertexBuffer } from "../src/babylon";
import { BASE_FOV } from "../src/camera/camera-rig";
import { fileRetriesOf } from "../src/file-retry";
import { PRESETS } from "../src/npr/presets";
import { ToonMaterials } from "../src/npr/toon-material";
import { PACK_LEVELS, PACK_URL, type PackBody, PackShelf, type WornPack, packBodyOf, packLevelAt, packRowOf, packShelfOf } from "../src/renderer/backpack";
import { BAGS, PACK_COLOURS } from "../src/renderer/crowd-look";
import { type ModelInstance, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { disposeModelScenes, modelScene, serveModels } from "./game-models";

/* The backpack from the generator (G-2149): which piece of its file a character wears, when it comes, and what its wearers share. */

const [BLACK, , CHERRY] = PACK_COLOURS;

interface Stage {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly library: ModelLibrary;
  readonly shelf: PackShelf;
  readonly eye: FreeCamera;
}
let s: Stage;
let warned: string[] = [];

/** The pack's file is lost `fails` times; the asks for it. */
const serve = (fails = 0): { asked: number } => {
  serveModels();
  const disk = globalThis.fetch;
  const net = { asked: 0 };
  vi.stubGlobal("fetch", (url: string) => {
    if (url !== PACK_URL) return disk(url);
    net.asked++;
    return fails-- > 0 ? Promise.reject(new TypeError("Failed to fetch")) : disk(url);
  });
  return net;
};

const settle = async (): Promise<void> => {
  for (let i = 0; i < 30; i++) await new Promise((ok) => setTimeout(ok, 0));
};

beforeEach(() => {
  warned = [];
  vi.spyOn(console, "warn").mockImplementation((...a: unknown[]) => void warned.push(a.join(" ")));
  serve();
  const scene = modelScene();
  const materials = new ToonMaterials(scene);
  const eye = new FreeCamera("eye", new Vector3(0, 1, -3), scene);
  scene.activeCamera = eye;
  s = { scene, materials, library: new ModelLibrary(scene, materials), shelf: new PackShelf(scene), eye };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(disposeModelScenes);

let made = 0;
const model = (url: string): Promise<ModelInstance> => s.library.instantiate({ url }, `m${++made}`);
const wear = (on: ModelInstance, body: PackBody = "civilian", color: string = CHERRY): { pack: WornPack; came: Mesh[] } => {
  const came: Mesh[] = [];
  return { pack: s.shelf.wear(s.materials, { name: `p${made}`, meshes: on.meshes, body, color, onMesh: (m) => came.push(m) }), came };
};
const from = (metres: number, pack: WornPack): number => {
  s.eye.position = pack.mesh!.getAbsolutePosition().add(new Vector3(metres, 0, 0));
  s.eye.computeWorldMatrix();
  pack.follow();
  return pack.mesh!.getTotalIndices() / 3;
};
const skinOf = (on: ModelInstance): AbstractMesh => on.meshes.find((m) => toonSourceOf(m)?.source.part === "skin" && /body/i.test(m.name))!;
const dataOf = (mesh: AbstractMesh, kind: string): number[] => [...mesh.getVerticesData(kind)!];

describe("which piece is worn", () => {
  it("a body has its own, any other woman's file the civilian's, any other man's the ganger's, a child the child's", () => {
    const of = (url: string, child = false): PackBody => packBodyOf(url, child);
    expect(["ganger", "kaito", "civilian", "mori", "base-female", "seki"].map((f) => of(`./models/${f}.vrm`))).toEqual(["ganger", "kaito", "civilian", "civilian", "civilian", "civilian"]);
    expect([of("kurosawa.vrm"), of(""), of("kaito.vrm?v=2"), of("ktx2/seki.vrm#a")]).toEqual(["ganger", "ganger", "kaito", "civilian"]);
    expect([of("civilian.vrm", true), of("ganger.vrm", true)]).toEqual(["child", "child"]);
  });

  it("a model written into its address, as the tests load them, is read at once", () => {
    const [url, start] = [`data:model/gltf-binary;base64,${"AbC9".repeat(20_000)}`, performance.now()];
    expect(packBodyOf(url, false)).toBe("ganger");
    // Under 1 ms; a pattern tried from every letter took some seconds.
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it("the level changes at 14, 32 and 63 m, not a centimetre sooner", () => {
    expect(PACK_LEVELS).toEqual([14, 32, 63]);
    expect([0, 13.99, 14, 31.99, 32, 62.99, 63, 500].map(packLevelAt)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it("a colour has its row; one the picture has not takes the nearest", () => {
    expect(PACK_COLOURS.map(packRowOf)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(["#1b1c22", "#3c3026", "#502030", "#2a3a5a", "#4a4a50", "#ffffff"].map(packRowOf)).toEqual([0, 1, 2, 3, 4, 5]);
    // The city's people draw from five; the graphite is Nao's.
    expect(BAGS).toEqual(["#1a1c21", "#3b2f25", "#5a1f2a", "#2a3a4a", "#7a4a2a"]);
  });

  it("on the picture each colour lies 80 of its 512 rows under the last, within them", async () => {
    await s.shelf.load();
    const on = await model("civilian.vrm");
    const rows = PACK_COLOURS.map((c) => dataOf(wear(on, "civilian", c).pack.mesh!, VertexBuffer.UVKind));
    rows.forEach((uv, row) => {
      const v = uv.filter((_, i) => i % 2).map((x) => x * 512);
      expect(Math.min(...v)).toBeGreaterThanOrEqual(row * 80);
      expect(Math.max(...v)).toBeLessThanOrEqual((row + 1) * 80);
      expect(uv.filter((_, i) => i % 2 === 0)).toEqual(rows[0]!.filter((_, i) => i % 2 === 0));
    });
    expect(rows[1]![1]! - rows[0]![1]!).toBeCloseTo(80 / 512, 6);
    expect(rows[5]![1]! - rows[0]![1]!).toBeCloseTo(400 / 512, 6);
  });
});

describe("how far off it is seen from", () => {
  it("counts from the camera to the pack, nearer through a sight's narrow field, and starts on the right level", async () => {
    await s.shelf.load();
    const on = await model("civilian.vrm");
    on.root.position.set(100, 0, 50);
    on.root.computeWorldMatrix(true);
    for (const m of on.meshes) m.computeWorldMatrix(true);
    s.eye.position.set(140, 0, 50);
    s.eye.computeWorldMatrix();
    const { pack } = wear(on);
    pack.mesh!.computeWorldMatrix(true);
    const far = pack.mesh!.getTotalIndices() / 3;
    const levels = [5, 20, 40, 90].map((m) => from(m, pack));
    expect(levels[0]).toBeGreaterThan(levels[1]!);
    expect(levels[1]).toBeGreaterThan(levels[2]!);
    expect(levels[2]).toBeGreaterThan(levels[3]!);
    expect(far).toBe(levels[2]);
    s.eye.fov = 2 * Math.atan(Math.tan(BASE_FOV / 2) / 4);
    // Four times as big in the picture: 40 m look like 10.
    expect([from(40, pack), from(60, pack)]).toEqual([levels[0], levels[1]]);
    s.scene.activeCamera = null;
    pack.follow();
    expect(pack.mesh!.getTotalIndices() / 3).toBe(levels[0]);
  });

  it("changes its buffers with the level alone, and keeps its box", async () => {
    await s.shelf.load();
    const { pack } = wear(await model("ganger.vrm"), "ganger");
    from(5, pack);
    const mesh = pack.mesh!;
    const [geometry, box] = [mesh.geometry, mesh.getBoundingInfo().boundingBox.minimum.clone()];
    from(13, pack);
    expect(mesh.geometry).toBe(geometry);
    from(70, pack);
    expect(mesh.geometry).not.toBe(geometry);
    expect(mesh.getBoundingInfo().boundingBox.minimum.asArray()).toEqual(box.asArray());
  });
});

describe("the pack on a figure", () => {
  it("hangs on the skeleton and at the place of the skin, by four bones a point, not to be clicked", async () => {
    await s.shelf.load();
    const on = await model("civilian.vrm");
    const body = skinOf(on);
    body.position.set(0.5, 0.25, -0.125);
    body.rotation.set(0.1, 0.2, 0.3);
    body.scaling.set(1, 2, 3);
    const { pack, came } = wear(on);
    const mesh = pack.mesh!;
    expect(came).toEqual([mesh]);
    expect([mesh.skeleton, mesh.parent, mesh.numBoneInfluencers, mesh.isPickable, mesh.sideOrientation]).toEqual([body.skeleton, body.parent, 4, false, (body as Mesh).sideOrientation]);
    for (const k of ["position", "rotation", "scaling"] as const) expect(mesh[k].asArray(), k).toEqual(body[k].asArray());
    expect(mesh.rotationQuaternion?.asArray()).toEqual(body.rotationQuaternion?.asArray());
    // Painted with the file's picture, whose rows are the colours, over white: another base would tint them all.
    const { texture } = (s.shelf as unknown as { file: { texture: Texture } }).file;
    expect(mesh.material!.name.split(":").slice(0, 4)).toEqual(["toon-imp", "pack", "#FFFFFF", String(texture.uniqueId)]);
    expect(mesh.material!.getActiveTextures()).toContain(texture);
    // The figure's light on edges, a tenth or so of it: from the front the flap is edge-on whole, and was white (G-2149).
    expect(PRESETS.pack).toEqual({ ...PRESETS.importedCharacter, rimStrength: 0.05 });
    // As the loader leaves it, turned by a quaternion.
    body.rotationQuaternion = Quaternion.FromEulerAngles(0.3, 0.2, 0.1);
    const turned = wear(on).pack.mesh!.rotationQuaternion!;
    expect(turned.asArray()).toEqual(body.rotationQuaternion.asArray());
    expect(turned).not.toBe(body.rotationQuaternion);
    pack.takeOff();
    expect([mesh.isDisposed(), pack.mesh]).toEqual([true, null]);
  });

  it("has room in its box to lean with the figure", async () => {
    await s.shelf.load();
    const { pack } = wear(await model("civilian.vrm"));
    const at = dataOf(pack.mesh!, VertexBuffer.PositionKind);
    const lowest = Math.min(...at.filter((_, i) => i % 3 === 1));
    expect(pack.mesh!.getBoundingInfo().boundingBox.minimum.y).toBeLessThan(lowest - 0.05);
  });

  it("keeps the file's normals and weights, and each point the bone it was given by name", async () => {
    await s.shelf.load();
    const pieces = (s.shelf as unknown as { file: { pieces: ReadonlyMap<string, { normals: Float32Array; weights: Float32Array; joints: ArrayLike<number>; bones: readonly string[]; positions: Float32Array }> } }).file.pieces;
    expect([...pieces.keys()].sort()).toEqual(["child", "civilian", "ganger", "kaito"].flatMap((b) => [0, 1, 2, 3].map((l) => `${b}-L${l}`)));
    const bare = (n: string): string => n.replace(/^.*(?=J_(Bip|Sec|Adj)_)/, "");
    const own = pieces.get("kaito-L0")!;
    const mesh = wear(await model("kaito.vrm"), "kaito").pack.mesh!;
    expect(dataOf(mesh, VertexBuffer.NormalKind)).toEqual([...own.normals]);
    expect(dataOf(mesh, VertexBuffer.MatricesWeightsKind)).toEqual([...own.weights]);
    const [on, was] = [dataOf(mesh, VertexBuffer.MatricesIndicesKind).map((j) => bare(mesh.skeleton!.bones[j]!.name)), Array.from(own.joints, (j) => bare(own.bones[j]!))];
    own.weights.forEach((w, i) => w > 0 && expect(on[i]).toBe(was[i]));
    // Fitted to this very file: no point is moved.
    dataOf(mesh, VertexBuffer.PositionKind).forEach((v, i) => expect(Math.abs(v - own.positions[i]!)).toBeLessThan(1e-4));
  });

  it.each([["base-female.vrm", 0], ["kaito.vrm", 1]])("on a body it is not fitted to, %s, goes with the bones it hangs on; one the body has not leaves its points to the chest", async (file, lacks) => {
    await s.shelf.load();
    const { pieces } = (s.shelf as unknown as { file: { pieces: ReadonlyMap<string, { positions: Float32Array; bones: readonly string[]; bind: readonly (readonly number[])[]; joints: ArrayLike<number>; weights: Float32Array }> } }).file;
    const own = pieces.get("civilian-L0")!;
    const on = await model(file);
    const mesh = wear(on, "civilian").pack.mesh!;
    const at = dataOf(mesh, VertexBuffer.PositionKind);
    const { bones } = mesh.skeleton!;
    const chest = bones.findIndex((b) => b.name.endsWith("J_Bip_C_UpperChest"));
    const bindOf = (i: number): Vector3 => bones[i]!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
    const joints = dataOf(mesh, VertexBuffer.MatricesIndicesKind);
    let moved = 0;
    const none = new Set<string>();
    for (let v = 0; v < at.length / 3; v++) {
      const want = [0, 1, 2].map((k) => own.positions[v * 3 + k]!);
      for (let w = 0; w < 4; w++) {
        const i = v * 4 + w;
        const bone = own.bones[own.joints[i]!]!.replace(/^.*(?=J_(Bip|Sec|Adj)_)/, "");
        if (own.weights[i] === 0) continue;
        const to = bones.findIndex((b) => b.name.endsWith(bone));
        expect(joints[i]).toBe(to < 0 ? chest : to);
        if (to < 0) none.add(bone);
        if (to < 0) continue;
        const by = bindOf(to).asArray();
        for (const k of [0, 1, 2]) want[k]! += (by[k]! - own.bind[own.joints[i]!]![k]!) * own.weights[i]!;
      }
      for (const k of [0, 1, 2]) expect(Math.abs(at[v * 3 + k]! - want[k]!)).toBeLessThan(1e-4);
      moved = Math.max(moved, Math.hypot(...[0, 1, 2].map((k) => at[v * 3 + k]! - own.positions[v * 3 + k]!)));
    }
    expect(moved).toBeGreaterThan(0.01);
    expect(none.size > 0).toBe(lacks > 0);
  });

  it("shares its buffers with the others of the same file, body and colour, and with no one else", async () => {
    await s.shelf.load();
    const [a, b, other] = [await model("civilian.vrm"), await model("civilian.vrm"), await model("base-female.vrm")];
    const of = (on: ModelInstance, body: PackBody, colour: string): WornPack => wear(on, body, colour).pack;
    const [one, two] = [of(a, "civilian", CHERRY), of(b, "civilian", CHERRY)];
    expect(two.mesh!.geometry).toBe(one.mesh!.geometry);
    for (const p of [of(b, "civilian", BLACK), of(b, "child", CHERRY), of(other, "civilian", CHERRY)]) expect(p.mesh!.geometry).not.toBe(one.mesh!.geometry);
    expect(two.mesh!.material).toBe(one.mesh!.material);
    // The last of them off, the buffers are let go of: the next wearer's are made again.
    const gone = one.mesh!.geometry!;
    one.takeOff();
    two.takeOff();
    expect(gone.isDisposed()).toBe(true);
    const next = of(a, "civilian", CHERRY).mesh!;
    expect(next.geometry!.isDisposed()).toBe(false);
    expect(next.getTotalIndices()).toBeGreaterThan(0);
  });
});

describe("the pack's file", () => {
  it("is read once for everyone, leaves its picture with its smaller copies, and nothing else", async () => {
    const net = serve();
    const [meshes, materials] = [s.scene.meshes.length, s.scene.materials.length];
    expect(s.shelf.ready).toBe(false);
    const letGo = vi.spyOn(AssetContainer.prototype, "dispose");
    const [one, two] = [s.shelf.load(), s.shelf.load()];
    expect(two).toBe(one);
    await one;
    expect(letGo).toHaveBeenCalledTimes(1);
    await s.shelf.load();
    expect([s.shelf.ready, net.asked]).toEqual([true, 1]);
    expect([s.scene.meshes.length, s.scene.materials.length]).toEqual([meshes, materials]);
    const { texture } = (s.shelf as unknown as { file: { texture: Texture } }).file;
    expect(texture.getInternalTexture()).not.toBeNull();
    expect([texture.noMipmap, texture.samplingMode]).toEqual([false, Texture.TRILINEAR_SAMPLINGMODE]);
  });

  it("lost twice: its wearer stands without it, then wears it; whoever else comes meanwhile asks for nothing", async () => {
    const net = serve(2);
    const on = await model("civilian.vrm");
    const { pack, came } = wear(on);
    await settle();
    expect([pack.mesh, net.asked, s.shelf.ready]).toEqual([null, 1, false]);
    expect(warned.join()).toContain(PACK_URL);
    expect(() => pack.follow()).not.toThrow();
    // The clock of the file is everyone's (G-1940).
    await s.shelf.load();
    expect(net.asked).toBe(1);
    const retries = fileRetriesOf(s.scene.getEngine());
    for (let i = 0; i < 12 && !pack.mesh; i++) {
      retries.update(2);
      await settle();
    }
    expect(net.asked).toBe(3);
    expect(came).toEqual([pack.mesh]);
    expect(retries.lost(PACK_URL)).toBe(false);
  });

  it("comes to nobody who took it off, or whose body has gone, meanwhile", async () => {
    const [a, b] = [await model("civilian.vrm"), await model("civilian.vrm")];
    const [off, gone] = [wear(a), wear(b)];
    off.pack.takeOff();
    skinOf(b).dispose();
    await s.shelf.load();
    await settle();
    expect([off.pack.mesh, gone.pack.mesh, off.came.length + gone.came.length]).toEqual([null, null, 0]);
  });

  it("is one for a scene: another scene has its own", () => {
    expect(packShelfOf(s.scene)).toBe(packShelfOf(s.scene));
    expect(packShelfOf(modelScene())).not.toBe(packShelfOf(s.scene));
  });
});
