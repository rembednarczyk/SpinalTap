import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
// @ts-expect-error The engine is typed for the browser; the test reads the packed files off disk.
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GRAFFITI_TABLE, TAG_PAINTS } from "@seki/core";
import { type BaseTexture, Constants, Scene, type ShaderMaterial, Texture } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { GRAFFITI, GRAFFITI_PAINT_GLSL, GRAFFITI_FILE, GRAFFITI_LOW_FILE, GRAFFITI_SAMPLER, PAINT_FROM, SPRAY, graffitiTexture } from "../src/npr/wall-graffiti";
import { GRAFFITI_ATLAS, GRAFFITI_RECTS } from "../src/renderer/mapcity/graffiti-atlas.generated";
import { type ToonPixel, toonPixel } from "./toon-pixel";

/** The graffiti's paint in the street furniture's material (ADR-0143 P3i), its atlas and where its file comes from. */

const RED = [0.8, 0.2, 0.1, 1] as const;
/** A pixel in the middle of a piece two metres off, no lamp nor sun near it: only the wall's shade lights it. */
const DARK = { vUV: [300.25, 200.25], vColor: [0, 0, 0, 1], vWorldPos: [0, 1, 0], cameraPosition: [0, 1, 2], graffitiSampler: 13, baseColor: [1, 1, 1], ambientColor: [0, 0, 0], sunColor: [0, 0, 0], shadeColor: [0, 0, 0], fillColor: [0, 0, 0], rimStrength: 0, wetness: 0, selfLit: 0.5 };
const DEFINES = ["DRESS_FLAGS", "VERTEXCOLOR", "UV1", GRAFFITI];
const pixel = (o: Partial<ToonPixel> = {}, defines: readonly string[] = DEFINES): number[] => toonPixel({ picture: () => RED, ...o, defines, with: { ...DARK, ...o.with } as never }).slice(0, 3);
const light = (c: readonly number[]): number => 0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!;
const paint = (age: number, green: number, blue: number, more: object = {}) => ({ with: { vColor: [age, green, blue, 1], ...more } as never });
const close = (a: readonly number[], b: readonly number[], digits = 6) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, digits));
const NIGHT = { selfLit: 1 };
const isLeft = (p: Partial<ToonPixel>): boolean => {
  try {
    pixel(p);
    return true;
  } catch (e) {
    expect(String(e)).toContain("discard");
    return false;
  }
};

describe("the paint on the wall", () => {
  it("is only where a piece has its place in the atlas; the rest of the furniture is as without it", () => {
    const plain = { with: { vUV: [0, 0], vColor: [0.4, 0.5, 0.6, 1], sunColor: [1, 1, 1] } as never };
    close(pixel(plain), pixel(plain, ["DRESS_FLAGS", "VERTEXCOLOR", "UV1"]), 12);
    const at: number[][] = [];
    pixel({ picture: (uv) => (at.push([...uv]), RED) });
    close(at[0]!, [300.25 / GRAFFITI_ATLAS.width, 200.25 / GRAFFITI_ATLAS.height], 9);
  });

  it("starts over the 1 a box's own uv ends at, so nothing of the metro's pavilions is cut away, and holds from the atlas' first texel of paint", () => {
    const empty = () => [0, 0, 0, 0];
    const box = (u: number, v: number) => ({ picture: empty, with: { vUV: [u, v], vColor: [0.4, 0.5, 0.6, 1], sunColor: [1, 1, 1] } as never });
    for (const [u, v] of [[0.6, 0.2], [1, 0], [1, 1], [PAINT_FROM - 0.1, 1]] as const) close(pixel(box(u, v)), pixel(box(u, v), ["DRESS_FLAGS", "VERTEXCOLOR", "UV1"]), 12);
    const shade = (u: number, selfLit: number) => ({ picture: empty, with: { vUV: [u, 1], vColor: [0.4, 0.5, 0.6, 1], sunColor: [0, 0, 0], selfLit } as never });
    for (const u of [1, PAINT_FROM - 0.1]) for (const lit of [0.6, 1]) close(pixel(shade(u, lit)), pixel(shade(u, lit), ["DRESS_FLAGS", "VERTEXCOLOR", "UV1"]), 12);
    for (const u of [PAINT_FROM + 0.1, 8]) {
      expect(isLeft(box(u, 200))).toBe(false);
      close(pixel({ with: { vUV: [u, 200.25] } as never }), pixel());
    }
    expect(PAINT_FROM).toBe(4);
  });

  it("lets the plaster through where there is none, and more of it the thinner the paint", () => {
    const share = (a: number, n = 400): number => Array.from({ length: n }, (_, i) => isLeft({ picture: () => [0.8, 0.2, 0.1, a], with: { vUV: [300.25 + (i % 20) * 0.5, 200.25 + Math.floor(i / 20) * 0.5] } as never })).filter(Boolean).length / n;
    expect(share(0)).toBe(0);
    expect(share(1)).toBe(1);
    expect(share(0.75)).toBe(1);
    expect(share(0.7)).toBeLessThan(1);
    expect(share(SPRAY.whole / 2)).toBeGreaterThan(0.4);
    expect(share(SPRAY.whole / 2)).toBeLessThan(0.58);
  });

  it("flakes off a faded piece a little, off an old one more, off a fresh one not at all", () => {
    const share = (age: number, n = 1600): number => Array.from({ length: n }, (_, i) => isLeft({ with: { vColor: [age, 0, 0, 1], vUV: [300.25 + (i % 40) * 7, 200.25 + Math.floor(i / 40) * 7] } as never })).filter(Boolean).length / n;
    expect(share(0)).toBe(1);
    expect(1 - share(0.5)).toBeGreaterThan(0.04);
    expect(1 - share(0.5)).toBeLessThan(0.12);
    expect(1 - share(1)).toBeGreaterThan(0.12);
    expect(1 - share(1)).toBeLessThan(0.22);
  });
});

describe("the colour of the paint", () => {
  /** The colour of a piece lit by nothing but the wall's own shade, back as the paint was. */
  const own = (p: Partial<ToonPixel>): number[] => pixel(p).map((v, i) => v / (SPRAY.paint * SPRAY.shade.day * SPRAY.shade.hue[i]!));

  it("is the picture's, and an old one's goes to chalk", () => {
    close(own({}), RED.slice(0, 3));
    const [grey, k] = [0.8 * light(RED) + 0.12, 0.42];
    for (let i = 0, found = 0; found < 3 && i < 200; i++) {
      const at = { vUV: [300.25 + i * 7, 200.25] };
      if (!isLeft(paint(1, 0, 0, at))) continue;
      close(own(paint(1, 0, 0, at)), RED.slice(0, 3).map((c) => c * (1 - k) + grey * k));
      found++;
    }
  });

  it("turns round the wheel by eighths with its light kept, a tag's is its can's", () => {
    const soft = () => [0.55, 0.45, 0.4, 1];
    const turned = Array.from({ length: 8 }, (_, h) => own({ picture: soft, ...paint(0, h / 16, 0) }));
    close(turned[0]!, soft().slice(0, 3));
    for (const c of turned) expect(light(c)).toBeCloseTo(light(soft()), 6);
    expect(new Set(turned.map((c) => c.map((v) => v.toFixed(3)).join())).size).toBe(8);
    TAG_PAINTS.forEach((hex, i) => close(own({ picture: soft, ...paint(0, (8 + i) / 16, 0) }), [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255), 2));
  });
});

describe("the paint by day and by night", () => {
  const share = (p: Partial<ToonPixel>): number => pixel(p)[1]! / (RED[1] * SPRAY.paint * SPRAY.shade.hue[1]);

  it("is never a black hole in the shade: a wall's share of its colour by day and by night, a mural's more by night alone", () => {
    expect([share({}), share(paint(0, 0, 0, NIGHT)), share(paint(0, 0, 0.5, NIGHT)), share(paint(0, 0, 0.5))]).toEqual([0.295, 0.5, 0.74, 0.295].map((v) => expect.closeTo(v, 6)));
    // The plinth's paint is no mural's, nor is the shining one's.
    expect(share(paint(0, 0, 0.125, NIGHT))).toBeCloseTo(0.5, 6);
  });

  it("gives that light up where the lamps and the sun give more: gone at 1.6 times its own", () => {
    /** What the shade adds where the wall's own light is `s` of the paint. */
    const added = (s: number): number => {
      const sky = { ambientColor: [s, s, s], shadeColor: [1, 1, 1] };
      const c = pixel(paint(0, 0, 0, sky));
      const base = pixel({ with: { ...sky, vUV: [0, 0], vColor: [RED[0] * SPRAY.paint, RED[1] * SPRAY.paint, RED[2] * SPRAY.paint, 1] } as never });
      return light(c) - light(base);
    };
    const paintOf = light(RED.map((v) => v * SPRAY.paint));
    /** The wall's own light where the sky's is `s`. */
    const lit = (s: number): number => light(pixel({ with: { ambientColor: [s, s, s], shadeColor: [1, 1, 1], vUV: [0, 0], vColor: [RED[0] * SPRAY.paint, RED[1] * SPRAY.paint, RED[2] * SPRAY.paint, 1] } as never })) / paintOf;
    // A fifth of the paint's own light is under 0.472 (0.295 times 1.6), three times it over.
    const s = 0.2;
    expect(lit(s)).toBeGreaterThan(0.05);
    expect(lit(s)).toBeLessThan(0.472);
    expect(added(s) / added(0)).toBeCloseTo(1 - lit(s) / (0.295 * 1.6), 5);
    expect(added(3)).toBeCloseTo(0, 6);
  });

  it("keeps 0.6 of its own colour under a lamp of another", () => {
    const blue = { ambientColor: [1, 1, 30], shadeColor: [1, 1, 1] };
    const c = pixel(paint(0, 0, 0, blue));
    const bare = pixel({ with: { ...blue, vUV: [0, 0], vColor: [RED[0] * SPRAY.paint, RED[1] * SPRAY.paint, RED[2] * SPRAY.paint, 1] } as never });
    const lit = light(bare) / light(RED.map((v) => v * SPRAY.paint));
    close(c, bare.map((v, i) => v * (1 - SPRAY.keep) + RED[i]! * SPRAY.paint * lit * SPRAY.keep), 5);
    expect(SPRAY.keep).toBe(0.6);
  });

  it("shines in the shining paint by night alone, with little: 0.37 of its colour", () => {
    const glow = pixel(paint(0, 0, 1, NIGHT));
    const plain = pixel(paint(0, 0, 0, NIGHT));
    close(glow, plain.map((v, i) => v * (1 - 0.37) + RED[i]! * 0.37));
    close(pixel(paint(0, 0, 1)), pixel(paint(0, 0, 0)));
  });
});

const BASE = "https://x.pl/gra/textures/";
const settle = () => new Promise((ok) => setTimeout(ok, 0));
type Create = NullEngine["createTexture"];
/** An engine whose atlas fails `fails` times, and what it was asked for. */
const stage = (fails: number) => {
  const engine = new NullEngine();
  const asked: string[] = [];
  const real = engine.createTexture.bind(engine) as Create;
  engine.createTexture = ((...args: Parameters<Create>) => {
    const url = String(args[0]);
    if (!url.includes("graffiti")) return real(...args);
    asked.push(url);
    if (fails-- <= 0) return real(...args);
    const texture = real(args[0], args[1], args[2], args[3], args[4]);
    texture.isReady = false;
    setTimeout(() => args[6]?.("offline", undefined), 0);
    return texture;
  }) as Create;
  const cache = engine.getLoadedTexturesCache();
  engine._releaseTexture = (texture) => void (cache.includes(texture) && cache.splice(cache.indexOf(texture), 1));
  return { engine, scene: new Scene(engine), asked };
};
afterEach(() => void vi.restoreAllMocks());

describe("the atlas' file", () => {
  it("is the phone's or the desk's, with its mipmaps, still at its edges", async () => {
    for (const [low, file] of [[true, GRAFFITI_LOW_FILE], [false, GRAFFITI_FILE]] as const) {
      const s = stage(0);
      const got: Texture[] = [];
      graffitiTexture(s.scene, BASE, low, (t) => got.push(t));
      await settle();
      expect(s.asked).toEqual([BASE + file]);
      const [t] = got;
      expect([t!.noMipmap, t!.invertY, t!.samplingMode, t!.wrapU, t!.wrapV, t!.anisotropicFilteringLevel]).toEqual([false, false, Texture.TRILINEAR_SAMPLINGMODE, Constants.TEXTURE_CLAMP_ADDRESSMODE, Constants.TEXTURE_CLAMP_ADDRESSMODE, 8]);
    }
  });

  it("is asked for again after it failed, not for a city that is gone", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const gone of [false, true]) {
      const s = stage(1);
      const got: Texture[] = [];
      graffitiTexture(s.scene, BASE, false, (t) => got.push(t));
      await settle();
      await settle();
      expect([got.length, s.asked.length]).toEqual([0, 1]);
      if (gone) s.scene.dispose();
      fileRetriesOf(s.engine).update(5);
      await settle();
      await settle();
      expect([got.length, s.asked.length]).toEqual(gone ? [0, 1] : [1, 2]);
    }
  });

  it("reaches the street furniture's material, in the full look and without it, and no other; till then nothing is painted", async () => {
    const sampler = (m: ShaderMaterial) => (m as unknown as { _textures: Record<string, BaseTexture> })._textures[GRAFFITI_SAMPLER];
    for (const look of [TODAY_LOOK, { ...TODAY_LOOK, facades: true }]) for (const desk of [true, false]) {
      const s = stage(0);
      const materials = new ToonMaterials(s.scene, undefined, BASE, look, desk);
      expect(sampler(materials.get("facade"))).toBeUndefined();
      const street = materials.get("streetProp");
      expect(sampler(street)!.getSize()).toEqual({ width: 1, height: 1 });
      await settle();
      const file = BASE + (desk ? GRAFFITI_FILE : GRAFFITI_LOW_FILE);
      expect([s.asked, (sampler(street) as Texture).url]).toEqual([[file], file]);
      expect(street.options.samplers).toContain(GRAFFITI_SAMPLER);
      expect(street.options.defines.filter((d) => d.endsWith(GRAFFITI) || d.endsWith("UV1"))).toHaveLength(2);
      expect(street.options.attributes).toContain("uv");
      // No other material has its code, its uv nor its picture, also once that has come.
      expect(sampler(materials.get("facade"))).toBeUndefined();
      expect(materials.get("facade").options.attributes).toContain("uv2");
      expect([street.options.attributes, materials.get("pole").options.attributes]).toEqual([["position", "normal", "uv"], ["position", "normal"]]);
      expect(materials.get("pole").options.defines.join()).not.toContain(GRAFFITI);
      expect(materials.get("pole").options.samplers).not.toContain(GRAFFITI_SAMPLER);
    }
  });

  it("is as big in the shader as it is, in numbers with a point", () => {
    expect(GRAFFITI_PAINT_GLSL).toContain(`vUV / vec2(${GRAFFITI_ATLAS.width}.0, ${GRAFFITI_ATLAS.height}.0)`);
  });
});

describe("the atlas and its tables", () => {
  const root = new URL("../../../", import.meta.url);
  /** A WebP's width and height, from its VP8X header. */
  const sizeOf = (file: string): readonly [number, number] => {
    const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`packages/app/public/textures/${file}`, root));
    const [word, size] = [(at: number): string => String.fromCharCode(...b.slice(at, at + 4)), (at: number): number => b[at]! + 256 * b[at + 1]! + 65536 * b[at + 2]! + 1];
    expect([word(0), word(12)]).toEqual(["RIFF", "VP8X"]);
    return [size(24), size(27)];
  };

  it("are the generator's: its designs in its order, kinds and widths, the picture as big as the table says, the phone's half of it", () => {
    const code = (readFileSync as (url: URL, enc: "utf8") => string)(new URL("tools/graffiti/graffiti.py", root), "utf8");
    const list = code.slice(code.indexOf("SPIS = {"), code.indexOf("\n}\n", code.indexOf("SPIS = {")));
    const rows = [...list.matchAll(/"([\w-]+)": \("(\w+)", (\d+), ([\d.]+), ([\d.]+)\)/g)];
    expect(rows.map((r) => [r[1], r[2], Number(r[4]), Number(r[5])])).toEqual(GRAFFITI_TABLE.map((d) => [d.name, d.kind, d.from, d.to]));
    expect(rows.map((r) => Number(r[3]))).toEqual(GRAFFITI_RECTS.map((r) => r[2]));
    expect(GRAFFITI_TABLE.length).toBeGreaterThanOrEqual(28);
    expect((existsSync as (url: URL) => boolean)(new URL("tools/graffiti/README.md", root))).toBe(true);
    expect([sizeOf(GRAFFITI_FILE), sizeOf(GRAFFITI_LOW_FILE)]).toEqual([[GRAFFITI_ATLAS.width, GRAFFITI_ATLAS.height], [GRAFFITI_ATLAS.width / 2, GRAFFITI_ATLAS.height / 2]]);
  });

  it("keep every design in its own proportions, inside the picture, 8 texels at least from the next one", () => {
    GRAFFITI_RECTS.forEach(([x, y, w, h], i) => {
      expect(w / h, GRAFFITI_TABLE[i]!.name).toBeCloseTo(GRAFFITI_TABLE[i]!.aspect, 3);
      expect(x >= 8 && y >= 8 && x + w <= GRAFFITI_ATLAS.width - 8 && y + h <= GRAFFITI_ATLAS.height).toBe(true);
      GRAFFITI_RECTS.slice(i + 1).forEach(([p, q, r, s], k) => {
        const [dx, dy] = [Math.max(p - x - w, x - p - r), Math.max(q - y - h, y - q - s)];
        expect(Math.max(dx, dy), `${GRAFFITI_TABLE[i]!.name}, ${GRAFFITI_TABLE[i + 1 + k]!.name}`).toBeGreaterThanOrEqual(8);
      });
    });
  });
});
