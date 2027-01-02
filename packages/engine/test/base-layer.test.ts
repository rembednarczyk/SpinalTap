import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LoadAssetContainerAsync, loadGltfPlugin } from "../src/babylon";
import { GAME_MODEL_FILES, disposeModelScenes, modelScene, readModelFile } from "./game-models";

/** The whole body with its base layer (ADR-0132 E14a) is the adult heroine's alone, one closed surface, and the game does not draw it yet. */

interface Accessor {
  readonly bufferView: number;
  readonly byteOffset?: number;
  readonly componentType: number;
  readonly count: number;
}
interface Primitive {
  readonly attributes: Readonly<Record<"POSITION" | "JOINTS_0" | "WEIGHTS_0", number>>;
  readonly indices: number;
  readonly material: number;
  readonly extras?: { readonly warstwa?: number; readonly czesc?: string; readonly kolejnosc?: number; readonly strefy?: Readonly<Record<string, readonly [first: number, many: number]>> };
}
interface Gltf {
  readonly nodes: { readonly mesh?: number }[];
  readonly meshes: { readonly name: string; readonly primitives: Primitive[] }[];
  readonly accessors: Accessor[];
  readonly bufferViews: { readonly byteOffset?: number; readonly byteStride?: number }[];
  readonly skins: { readonly joints: number[] }[];
  readonly materials: { readonly name: string; readonly doubleSided?: boolean; readonly pbrMetallicRoughness?: { readonly baseColorTexture?: object }; readonly occlusionTexture?: object }[];
}

const chunkOf = (b: Uint8Array): number => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
const gltfOf = (b: Uint8Array): Gltf => JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + chunkOf(b)))) as Gltf;
/** The file with its description changed. */
const withJson = (b: Uint8Array, gltf: object): Uint8Array => {
  const text = new TextEncoder().encode(JSON.stringify(gltf));
  const json = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(32);
  json.set(text);
  const rest = b.subarray(20 + chunkOf(b));
  const out = new Uint8Array(20 + json.length + rest.length);
  out.set(b.subarray(0, 20));
  out.set(json, 20);
  out.set(rest, 20 + json.length);
  const head = new DataView(out.buffer);
  head.setUint32(8, out.length, true);
  head.setUint32(12, json.length, true);
  return out;
};

const SIZES: Readonly<Record<number, number>> = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
/** An accessor's rows of `wide` numbers. */
const rowsOf = (b: Uint8Array, gltf: Gltf, which: number, wide: number): number[][] => {
  const a = gltf.accessors[which]!;
  const at = gltf.bufferViews[a.bufferView]!;
  const size = SIZES[a.componentType]!;
  const data = new DataView(b.buffer, b.byteOffset + 28 + chunkOf(b) + (at.byteOffset ?? 0) + (a.byteOffset ?? 0));
  const read = (o: number): number => (a.componentType === 5126 ? data.getFloat32(o, true) : size === 1 ? data.getUint8(o) : size === 2 ? data.getUint16(o, true) : data.getUint32(o, true));
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: wide }, (_, k) => read(i * (at.byteStride ?? size * wide) + k * size)));
};
const layered = ({ meshes }: Gltf): number[] => meshes.flatMap((m, i) => (m.name === "Cialo.baked" || m.primitives.some((q) => q.extras?.warstwa !== undefined) ? [i] : []));

const file = readModelFile("seki.vrm");
const gltf = gltfOf(file);
const body = gltf.meshes[layered(gltf)[0]!]!.primitives;

/** The skin and the layer as one net: corners in one place are one point. */
const points: number[][] = [];
/** Each point's bones and their shares, by every corner that lies there. */
const hung: Set<string>[] = [];
const triangles = ((): { at: number[]; part: number; zone: string }[] => {
  const known = new Map<string, number>();
  return body.flatMap((q, part) => {
    const [bones, shares] = [rowsOf(file, gltf, q.attributes.JOINTS_0, 4), rowsOf(file, gltf, q.attributes.WEIGHTS_0, 4)];
    const own = rowsOf(file, gltf, q.attributes.POSITION, 3).map((p, i) => {
      const key = p.map((v) => Math.round(v / 2e-6)).join();
      if (!known.has(key)) known.set(key, points.push(p) - 1);
      (hung[known.get(key)!] ??= new Set()).add(bones[i]!.map((bone, k) => `${bone}:${shares[i]![k]!.toFixed(4)}`).sort().join());
      return known.get(key)!;
    });
    const corners = rowsOf(file, gltf, q.indices, 1).map(([i]) => own[i!]!);
    const zones = Object.entries(q.extras!.strefy!);
    return Array.from({ length: corners.length / 3 }, (_, i) => ({ at: corners.slice(i * 3, i * 3 + 3), part, zone: zones.filter(([, [first, many]]) => i >= first && i < first + many).map(([name]) => name).join("+") }));
  });
})();

beforeAll(loadGltfPlugin, 20_000);
afterAll(disposeModelScenes);

describe("the base layer of the body (ADR-0132 E14a)", () => {
  it("no file but the heroine's has it", () => {
    expect(GAME_MODEL_FILES).toContain("seki.vrm");
    expect(GAME_MODEL_FILES.filter((name) => layered(gltfOf(readModelFile(name))).length > 0)).toEqual(["seki.vrm"]);
  });

  it("no node of her file uses it, nor of the one with textures for the card", () => {
    for (const name of ["seki.vrm", "ktx2/seki.vrm"]) {
      const of = gltfOf(readModelFile(name));
      const [mesh, ...more] = layered(of);
      expect([name, more]).toEqual([name, []]);
      expect([name, of.nodes.filter((n) => n.mesh === mesh)]).toEqual([name, []]);
    }
  });

  it("is the first of what she wears, on the bones of her skeleton", () => {
    expect(body.map((q) => q.extras!.warstwa)).toEqual([undefined, 0]);
    const bones = new Set(body.flatMap((q) => rowsOf(file, gltf, q.attributes.JOINTS_0, 4).flat()));
    expect(Math.max(...bones)).toBeLessThan(gltf.skins[0]!.joints.length);
  });

  it("is one surface with the skin, open only at the neck: no place has both, so neither goes through the other in any pose", () => {
    const sides = new Map<string, number>();
    for (const { at } of triangles) for (let i = 0; i < 3; i++) {
      const edge = [at[i]!, at[(i + 1) % 3]!].sort((a, b) => a - b).join();
      sides.set(edge, (sides.get(edge) ?? 0) + 1);
    }
    expect([...sides.values()].filter((n) => n > 2)).toEqual([]);
    const open = [...sides].filter(([, n]) => n === 1).flatMap(([edge]) => edge.split(",").map((i) => points[Number(i)]!));
    expect(open).toHaveLength(2 * 18);
    for (const [x, y] of open) expect([Math.abs(x!) < 0.07, y! > 1.33]).toEqual([true, true]);
    // Skin and layer hang on the same bones along their common edge, so no pose opens it.
    expect(hung.filter((by) => by.size > 1)).toEqual([]);
    expect(new Set(triangles.map(({ at }) => [...at].sort((a, b) => a - b).join())).size).toBe(triangles.length);
  });

  it("every triangle of the body is in one zone of the plan's 24, and every zone has some", () => {
    const names = ["bark", "ramie", "przedramie", "dlon", "udo", "kolano", "lydka", "stopa"].flatMap((n) => [`${n}-L`, `${n}-P`]);
    expect([...new Set(triangles.map((t) => t.zone))].sort()).toEqual(["szyja", "kark", "klatka", "plecy", "brzuch", "ledzwie", "biodra-przod", "biodra-tyl", ...names].sort());
    // Left is the side of the left arm's bones, and a pair is the same on both sides but for the cuts of the layer's edge.
    const middle = (zone: string): number => {
      const own = triangles.filter((t) => t.zone === zone).flatMap((t) => t.at.map((i) => points[i]![0]!));
      return own.reduce((a, b) => a + b, 0) / own.length;
    };
    for (const n of names.filter((name) => name.endsWith("-L"))) expect(middle(n) + middle(n.replace("-L", "-P")), n).toBeCloseTo(0, 2);
    expect(Math.sign(middle("dlon-L"))).not.toBe(Math.sign(middle("dlon-P")));
  });

  it("the game makes no mesh of it or of a whole garment and sends none of them to the card: the same as of a file without them", async () => {
    const sent = async (b: Uint8Array): Promise<{ bytes: number; meshes: string[] }> => {
      const scene = modelScene();
      const engine = scene.getEngine();
      let bytes = 0;
      for (const kind of ["createVertexBuffer", "createDynamicVertexBuffer", "createIndexBuffer"] as const) {
        const real = engine[kind].bind(engine) as (data: unknown, ...more: unknown[]) => never;
        vi.spyOn(engine, kind).mockImplementation(((data: ArrayLike<number> & { byteLength?: number }, ...more: unknown[]) => {
          bytes += data.byteLength ?? data.length * 4;
          return real(data, ...more);
        }) as never);
      }
      const { meshes } = await LoadAssetContainerAsync(b, scene, { pluginExtension: ".glb" });
      return { bytes, meshes: meshes.filter((m) => m.getTotalVertices() > 0).map((m) => m.name).sort() };
    };
    const mesh = layered(gltf)[0]!;
    const without = { ...gltf, meshes: gltf.meshes.filter((m) => m.primitives.every((q) => q.extras?.strefy === undefined)) };
    expect(without.meshes).toHaveLength(gltf.meshes.length - 5);
    expect(mesh).toBe(gltf.meshes.length - 1);
    const now = await sent(file);
    expect(now.bytes).toBeGreaterThan(100_000);
    expect(now).toEqual(await sent(withJson(file, without)));
    const drawn = { ...gltf, nodes: gltf.nodes.map((n, i) => (i === gltf.nodes.findIndex((m) => m.mesh !== undefined) ? { ...n, mesh } : n)) };
    expect((await sent(withJson(file, drawn))).bytes).not.toBe(now.bytes);
  });
});

describe("the drawing on the body (ADR-0132 E14a2)", () => {
  it("the skin has a material of its own with a colour and a shade map, seen from both sides; nothing drawn uses it, in both files", () => {
    for (const name of ["seki.vrm", "ktx2/seki.vrm"]) {
      const of = gltfOf(readModelFile(name));
      const [skin, layer] = of.meshes[layered(of)[0]!]!.primitives;
      const own = of.materials[skin!.material]!;
      expect([name, own.name.startsWith("Cialo_"), own.doubleSided]).toEqual([name, true, true]);
      expect(own.pbrMetallicRoughness?.baseColorTexture).toBeDefined();
      expect(own.occlusionTexture).toBeDefined();
      expect(of.meshes.flatMap((m) => m.primitives).filter((q) => q.material === skin!.material)).toHaveLength(1);
      // No other skin of hers has a shade map: on the face's material the hair would throw no shade on the face (`fringe-shade.ts`).
      expect(of.materials.filter((m) => m.occlusionTexture !== undefined)).toEqual([own]);
      expect(of.materials[layer!.material]!.occlusionTexture).toBeUndefined();
    }
  });

  it("its two pictures do not go to the card while nothing draws the body", async () => {
    const pictures = async (b: Uint8Array): Promise<number> => (await LoadAssetContainerAsync(b, modelScene(), { pluginExtension: ".glb" })).textures.length;
    const mesh = layered(gltf)[0]!;
    const now = await pictures(file);
    expect(now).toBeGreaterThan(3);
    const drawn = { ...gltf, nodes: gltf.nodes.map((n, i) => (i === gltf.nodes.findIndex((m) => m.mesh !== undefined) ? { ...n, mesh } : n)) };
    const body = { ...gltf, nodes: [...gltf.nodes.map((n) => ({ ...n, mesh: undefined })), { mesh }], scenes: [{ nodes: [gltf.nodes.length] }] };
    expect(await pictures(withJson(file, drawn))).toBe(now + 2);
    expect(await pictures(withJson(file, body))).toBe(3);
  });
});

describe("the four whole garments of her dress (ADR-0132 E14b)", () => {
  const garments = ({ meshes }: Gltf): { name: string; at: number; primitives: Primitive[] }[] =>
    meshes.flatMap(({ name, primitives }, at) => (primitives.some((q) => q.extras?.czesc !== undefined) ? [{ name, at, primitives }] : []));

  it("are in both files in the order she puts them on, and no node uses them", () => {
    for (const name of ["seki.vrm", "ktx2/seki.vrm"]) {
      const of = gltfOf(readModelFile(name));
      expect(garments(of).map((m) => [m.name, ...new Set(m.primitives.map((q) => `${q.extras!.czesc} ${q.extras!.kolejnosc}`))])).toEqual([
        ["Bluzka.baked", "bluzka 10"], ["Spodnie.baked", "spodnie 20"], ["Buty.baked", "buty 25"], ["Kurtka.baked", "kurtka 40"],
      ]);
      const meshes = new Set(garments(of).map((m) => m.at));
      expect(of.nodes.filter((n) => n.mesh !== undefined && meshes.has(n.mesh))).toEqual([]);
    }
  });

  it("bring no material of their own", () => {
    const drawn = new Set(gltf.nodes.flatMap((n) => (n.mesh === undefined ? [] : gltf.meshes[n.mesh]!.primitives.map((q) => q.material))));
    for (const { primitives } of garments(gltf)) for (const q of primitives) expect(drawn).toContain(q.material);
  });

  it("have every triangle in one zone of the body, and each covers what its name says", () => {
    const covers: Record<string, readonly string[]> = { bluzka: ["klatka", "plecy", "brzuch", "ledzwie", "ramie-L", "ramie-P"], spodnie: ["biodra-przod", "biodra-tyl", "udo-L", "udo-P", "lydka-L", "lydka-P"], buty: ["lydka-L", "lydka-P", "stopa-L", "stopa-P"], kurtka: ["klatka", "plecy", "bark-L", "bark-P", "przedramie-L", "przedramie-P"] };
    for (const { primitives } of garments(gltf)) {
      for (const q of primitives) {
        const runs = Object.values(q.extras!.strefy!).sort(([a], [b]) => a - b);
        let first = 0;
        for (const [at, many] of runs) {
          expect(at).toBe(first);
          first += many;
        }
        expect(first * 3).toBe(gltf.accessors[q.indices]!.count);
      }
      for (const zone of covers[primitives[0]!.extras!.czesc!]!) expect(primitives.flatMap((q) => Object.keys(q.extras!.strefy!))).toContain(zone);
    }
  });
});
