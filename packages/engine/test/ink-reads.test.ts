import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { FreeCamera, type GeometryBufferRenderer, Scene, Vector3 } from "../src/babylon";
import { CONTACT_BLUR_FRAGMENT, CONTACT_OCCLUSION_FRAGMENT, CONTACT_SAMPLES, CONTACT_SHADE, CONTACT_SHADE_TINT, SHADE_STEP, shareTarget } from "../src/npr/contact-shade";
import { LINE_ART_FRAGMENT, LineArt } from "../src/npr/line-art";
import { type Value, glslProgram } from "./glsl-functions";

/**
 * What the contact shade's and the line art's passes may leave unread (ADR-0079): only what cannot change the pixel. The
 * passes run on the CPU (`glsl-functions.ts`) over textures drawn up here, every read is counted, and the picture has to come
 * out as from the program without the short cut.
 */

type Texel = readonly number[];
/** A texture as the GPU gives it: clamped at its edges, the nearest texel or the mean of four. */
interface Picture {
  readonly w: number;
  readonly h: number;
  readonly at: (x: number, y: number) => Texel;
  readonly linear: boolean;
}
const texelOf = (t: Picture, x: number, y: number): Texel => t.at(Math.min(Math.max(x, 0), t.w - 1), Math.min(Math.max(y, 0), t.h - 1));
const sample = (t: Picture, [u, v]: readonly number[]): number[] => {
  if (!t.linear) return [...texelOf(t, Math.floor(u! * t.w), Math.floor(v! * t.h))];
  const [x, y] = [u! * t.w - 0.5, v! * t.h - 0.5];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  return [0, 1, 2, 3].map((c) => {
    const of = (dx: number, dy: number) => texelOf(t, i + dx, j + dy)[c] ?? 0;
    return (of(0, 0) * (1 - a) + of(1, 0) * a) * (1 - b) + (of(0, 1) * (1 - a) + of(1, 1) * a) * b;
  });
};

let pictures: Record<string, Picture> = {};
let reads: Record<string, number> = {};
const read = (name: Value): Picture => {
  reads[name as unknown as string] = (reads[name as unknown as string] ?? 0) + 1;
  return pictures[name as unknown as string]!;
};
const EXTERN = {
  inversesqrt: (x: Value) => 1 / Math.sqrt(x as number),
  texture2D: (name: Value, uv: Value) => sample(read(name), uv as number[]),
  texelFetch: (name: Value, at: Value) => {
    const [x, y] = at as [number, number];
    const t = read(name);
    if (x < 0 || y < 0 || x >= t.w || y >= t.h) throw new Error("a fetch outside of the texture");
    return [...t.at(x, y)];
  },
  textureSize: (name: Value) => [pictures[name as unknown as string]!.w, pictures[name as unknown as string]!.h],
};
const SAMPLERS = Object.fromEntries(["textureSampler", "depthSampler", "normalSampler", "colorSampler"].map((n) => [n, n as unknown as Value]));
const program = (glsl: string, defines: readonly string[] = []) => {
  const compiled = glslProgram(glsl, defines, EXTERN);
  return (globals: Record<string, Value>): { color: number[]; reads: Record<string, number> } => {
    reads = {};
    const color = compiled.call("main", [], { ...SAMPLERS, gl_FragColor: [0, 0, 0, 0], gl_FragCoord: [0.5, 0.5, 0, 1], ...globals }).out["gl_FragColor"] as number[];
    return { color, reads };
  };
};

describe("the contact shade's blur", () => {
  const short = program(CONTACT_BLUR_FRAGMENT, ["WEBGL2"]);
  const whole = program(CONTACT_BLUR_FRAGMENT);
  /** One pixel of a w x h picture, the share's texture half as large, by the program with the short cut and by the one without. */
  const both = (w: number, h: number, share: (x: number, y: number) => number, depth: (x: number, y: number) => number, x: number, y: number) => {
    const half: Picture = { w: Math.floor(w / 2), h: Math.floor(h / 2), at: (i, j) => [share(i, j), 0, 0, 1], linear: false };
    const depths: Picture = { w, h, at: (i, j) => [depth(i, j)], linear: true };
    const globals = { vUV: [(x + 0.5) / w, (y + 0.5) / h], texel: [2 / w, 2 / h] };
    pictures = { textureSampler: { ...half, linear: true }, depthSampler: depths };
    const a = short(globals);
    pictures = { textureSampler: half, depthSampler: depths };
    return { a, b: whole(globals) };
  };

  it("gives each pixel what the whole blur gives, on even and odd pictures and at their edges", () => {
    // Specks of shade, down to one step of the byte, and a post before the ground.
    const speck = (x: number, y: number) => ((x * 7 + y * 13) % 11 === 0 ? 1 / 255 : (x * 5 + y * 3) % 17 === 0 ? 0.6 : 0);
    const post = (x: number, y: number) => (x > 5 && x < 9 ? 3 : y > 11 ? 0 : 10 + y * 0.2);
    for (const [w, h] of [[24, 14], [25, 15]] as const) for (const share of [speck, (x: number, y: number) => (x > 7 ? speck(x, y) : 0)])
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const { a, b } = both(w, h, share, post, x, y);
        expect(a.color[0], `${x}, ${y} of ${w}x${h}`).toBe(b.color[0]);
      }
  });

  it("reads four times where no sample has a share, and sees a share of one step under any of the sixteen", () => {
    const clean = both(24, 14, () => 0, () => 10, 12, 6);
    expect(clean.a.color[0]).toBe(0);
    expect(clean.a.reads).toEqual({ depthSampler: 1, textureSampler: 4 });
    expect(clean.b.reads).toEqual({ depthSampler: 17, textureSampler: 16 });
    // The pixels 12 and 13 lie in texel 6: the first one's samples in 4..7, the other's in 5..8.
    for (const [px, from] of [[12, 4], [13, 5]] as const) for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) {
      const under = i >= 0 && i < 4 && j >= 0 && j < 4;
      const { a, b } = both(24, 14, (x, y) => (x === from + i && y === 1 + j ? 1 / 255 : 0), () => 10, px, 6);
      expect(a.color[0], `texel ${i}, ${j}`).toBe(b.color[0]);
      expect(b.color[0]! > 0).toBe(under);
      expect(a.reads["depthSampler"]).toBe(under ? 17 : 1);
    }
    // The sky has always been one read.
    expect(both(24, 14, () => 1, () => 0, 12, 6).a.reads).toEqual({ depthSampler: 1 });
  });

  it("takes its input as one filtered byte on WebGL2, as Babylon makes it before", () => {
    expect(shareTarget(2)).toEqual({ samplingMode: 2, textureFormat: 6 });
    expect(shareTarget(1)).toEqual({ samplingMode: 1, textureFormat: 5 });
    for (const version of [1, 2]) {
      const engine = new NullEngine();
      Object.defineProperty(engine, "webGLVersion", { value: version });
      const scene = new Scene(engine);
      scene.enableGeometryBufferRenderer = () => ({ getGBuffer: () => ({ textures: [] }), getTextureIndex: () => 0 }) as unknown as GeometryBufferRenderer;
      const camera = new FreeCamera("eye", Vector3.Zero(), scene);
      new LineArt(scene, camera, { contactShade: CONTACT_SHADE });
      const blur = camera._postProcesses.find((p) => p?.name === "contact-blur") as unknown as { renderTargetSamplingMode: number; _textureFormat: number; _options: number };
      expect({ samplingMode: blur.renderTargetSamplingMode, textureFormat: blur._textureFormat }).toEqual(shareTarget(version));
      expect(blur._options).toBe(0.5);
      engine.dispose();
    }
  });
});

const FADE = 70;
const flat = (d: number, n: Texel = [0, 0, -1]): Record<string, Picture> => ({
  depthSampler: { w: 64, h: 64, at: () => [d], linear: true },
  normalSampler: { w: 64, h: 64, at: () => n, linear: true },
});

describe("the contact shade's occlusion", () => {
  const pass = program(CONTACT_OCCLUSION_FRAGMENT);
  /** The floor d metres away with a wall's foot over the pixel. */
  const corner = (d: number) => {
    pictures = { ...flat(d, [0, 1, 0]), depthSampler: { w: 64, h: 64, at: (_, y) => [y > 32 ? d - 0.02 : d], linear: true } };
    const t = 6 / d;
    return pass({ vUV: [32.5 / 64, 32.5 / 64], tanHalf: [t, t], upView: [0, 1, 0], shadeParams: [CONTACT_SHADE.radius, CONTACT_SHADE.strength, CONTACT_SHADE.threshold, FADE] });
  };

  it("samples up to the fade-out distance and not from it on, where the share is 0 anyway", () => {
    for (const d of [5, 36, 60, 69.9]) {
      const { color, reads: of } = corner(d);
      expect(color[0], `${d} m`).toBeGreaterThan(0);
      expect(of).toEqual({ depthSampler: 1 + CONTACT_SAMPLES, normalSampler: 1 });
    }
    // Just before it hardly a step of the target's byte is left of a full share.
    expect(corner(69.9).color[0]).toBeLessThan(0.5 / 255);
    for (const d of [70, 70.1, 200]) expect(corner(d), `${d} m`).toMatchObject({ reads: { depthSampler: 1 } });
    for (const d of [70, 70.1, 200]) expect(corner(d).color[0]).toBe(0);
  });
});

describe("today's line", () => {
  const SCENE = [0.8, 0.7, 0.6, 1];
  const INK = [0.04, 0.06, 0.09];
  const LINE = [1, 0.035, 0.35, FADE];
  /** A pixel d metres away, on the left edge of the sky or not, with these shares at its four corners. */
  const pixel = (d: number, edge: boolean, shares?: readonly number[]) => {
    const scene: Picture = { w: 64, h: 64, at: () => SCENE, linear: false };
    pictures = { ...flat(d), depthSampler: { w: 64, h: 64, at: (x) => [edge && x > 32 ? 0 : d], linear: true }, ...(shares ? { colorSampler: scene, textureSampler: { ...scene, at: (x, y) => [shares[(x > 32 ? 1 : 0) + (y > 32 ? 2 : 0)]!] } } : { textureSampler: scene }) };
    return (shares ? SHADED : PLAIN)({
      vUV: [32.5 / 64, 32.5 / 64], texel: [1 / 64, 1 / 64], lineParams: LINE, inkColor: INK, inkStrength: 0.92, shadeTint: [...CONTACT_SHADE_TINT],
      shadeParams: [0, shares ? CONTACT_SHADE.strength : 0, CONTACT_SHADE.threshold, 0],
    });
  };
  const PLAIN = program(LINE_ART_FRAGMENT);
  const SHADED = program(LINE_ART_FRAGMENT, ["SHADED"]);
  const smooth = (lo: number, hi: number, v: number) => ((t) => t * t * (3 - 2 * t))(Math.min(Math.max((v - lo) / (hi - lo), 0), 1));
  /** The picture without a short cut: the share weighed over the four corners, all of them on the pixel's own surface. */
  const wanted = (d: number, edge: boolean, shares: readonly number[] = [0, 0, 0, 0]) => {
    const w = shares.map((_, i) => (edge && i % 2 ? Math.exp(-d / (0.02 * d + 1e-3)) : 1));
    const occ = shares.reduce((s, v, i) => s + v * w[i]!, 0) / (1e-4 + w.reduce((s, v) => s + v, 0));
    const shade = CONTACT_SHADE.strength * smooth(CONTACT_SHADE.threshold - 0.03, CONTACT_SHADE.threshold + 0.03, occ);
    const line = (edge ? 1 : 0) * (1 - smooth(FADE * 0.55, FADE, d)) * 0.92;
    return [0, 1, 2].map((c) => ((shaded) => shaded + (INK[c]! * shaded + INK[c]! * 0.15 - shaded) * line)(SCENE[c]! * (1 + (CONTACT_SHADE_TINT[c]! - 1) * shade)));
  };
  const same = (d: number, edge: boolean, shares?: readonly number[]) => {
    const got = pixel(d, edge, shares);
    wanted(d, edge, shares).forEach((v, c) => expect(got.color[c], `${d} m, ${edge ? "edge" : "flat"}, ${shares?.join()}`).toBeCloseTo(v, 9));
    return got.reads;
  };

  it("looks round the pixel up to the fade-out distance and not from it on, and paints the same", () => {
    const near = { textureSampler: 1, depthSampler: 5, normalSampler: 5 };
    for (const edge of [true, false]) {
      for (const d of [2, 30, 36, 60, 69.9]) expect(same(d, edge), `${d} m`).toEqual(near);
      for (const d of [70, 70.1, 200]) expect(same(d, edge), `${d} m`).toEqual({ textureSampler: 1, depthSampler: 1 });
    }
    // Beside the sky a pixel of a wall is inked, and the sky's own stays bare.
    expect(pixel(30, true).color[0]).toBeLessThan(0.2);
    expect(pixel(0, false)).toEqual({ color: SCENE, reads: { textureSampler: 1, depthSampler: 1 } });
  });

  it("weighs the shade by the depths only where one of the four corners reaches the hard step", () => {
    expect(SHADE_STEP).toBe(0.03);
    const from = CONTACT_SHADE.threshold - SHADE_STEP;
    for (const d of [5, 80]) {
      const own = d < FADE ? 5 : 1;
      for (const at of [0, 1, 2, 3]) {
        const corner = (v: number, rest: number) => [0, 1, 2, 3].map((i) => (i === at ? v : rest));
        expect(same(d, false, corner(from - 0.001, 0))["depthSampler"], `corner ${at}`).toBe(own);
        expect(same(d, false, corner(from + 0.001, 0))["depthSampler"], `corner ${at}`).toBe(own + 4);
        // Over the step by one corner alone, and with all of them.
        same(d, false, corner(1, 0));
        same(d, false, corner(0.24, from));
        same(d, true, corner(0.3, 0.1));
      }
      expect(pixel(d, false, [1, 1, 1, 1]).color[0]).toBeLessThan(SCENE[0]! * 0.7);
    }
  });
});
