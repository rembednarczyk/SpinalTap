import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { FreeCamera, type GeometryBufferRenderer, Scene, Vector3 } from "../src/babylon";
import { CONTACT_BLUR_FRAGMENT, CONTACT_SHADE, SHADE_STEP, shareFormat } from "../src/npr/contact-shade";
import { LINE_ART_FRAGMENT, LineArt } from "../src/npr/line-art";
import { NIGHT_RIG } from "../src/npr/lighting";
import { type InkLight, PAINTED_INK } from "../src/npr/painted-ink";
import { type Value, functionText, glslProgram, preprocess } from "./glsl-functions";

/**
 * What the contact shade's blur and the line art's step of the shade may leave unread (ADR-0079): only what cannot change the
 * pixel. The programs run on the CPU (`glsl-functions.ts`) over textures drawn up here, every read is counted, and the result
 * has to be the one without the short cut.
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

const INK_LIGHT: InkLight = { rig: () => NIGHT_RIG, rim: () => [0, 0, 0, 0] };

let pictures: Record<string, Picture> = {};
let reads: Record<string, number> = {};
/** Where the shares were asked for, in order: the card picks the texel, so the same picture takes the same places (ADR-0079). */
let places: string[] = [];
/** Depths read without the level given: behind a branch their neighbours are undefined on the card, which this CPU does not show. */
let plain = 0;
const read = (name: Value): Picture => {
  reads[name as unknown as string] = (reads[name as unknown as string] ?? 0) + 1;
  return pictures[name as unknown as string]!;
};
const EXTERN = {
  texture2D: (name: Value, uv: Value) => {
    if ((name as unknown as string) === "depthSampler") plain++;
    else if ((name as unknown as string) === "textureSampler") places.push((uv as number[]).join());
    return sample(read(name), uv as number[]);
  },
  textureLod: (name: Value, uv: Value, level: Value) => (level === 0 ? sample(read(name), uv as number[]) : []),
  mat4: (...columns: Value[]) => columns as unknown as Value,
};
const SAMPLERS = Object.fromEntries(["textureSampler", "depthSampler", "reachSampler"].map((n) => [n, n as unknown as Value]));
const program = (glsl: string, defines: readonly string[] = []) => {
  const compiled = glslProgram(glsl, defines, EXTERN);
  return (globals: Record<string, Value>): { color: number[]; reads: Record<string, number> } => {
    reads = {};
    places = [];
    const color = compiled.call("main", [], { ...SAMPLERS, gl_FragColor: [0, 0, 0, 0], gl_FragCoord: [0.5, 0.5, 0, 1], ...globals }).out["gl_FragColor"] as number[];
    return { color, reads };
  };
};

/** The blur as it was before the short cut: what each pixel has to come out as, and where on the shares it has to ask. */
const WHOLE_BLUR = /* glsl */ `
void main(void) {
  float d = textureLod(depthSampler, vUV, 0.0).r;
  if (d <= 0.0) { gl_FragColor = vec4(0.0); return; }
  float sum = 0.0;
  float wsum = 0.0;
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) {
      vec2 uv = vUV + (vec2(float(x), float(y)) - 1.5) * texel;
      float w = exp(-abs(textureLod(depthSampler, uv, 0.0).r - d) / (0.03 * d + 1e-3));
      sum += texture2D(textureSampler, uv).r * w;
      wsum += w;
    }
  }
  gl_FragColor = vec4(sum / max(wsum, 1e-4), 0.0, 0.0, 1.0);
}
`;

describe("the contact shade's blur", () => {
  const short = program(CONTACT_BLUR_FRAGMENT, ["WEBGL2"]);
  const whole = program(WHOLE_BLUR);
  /** One pixel of a w x h picture, the share's texture half as large, by the program with the short cut and by the one without. */
  const both = (w: number, h: number, share: (x: number, y: number) => number, depth: (x: number, y: number) => number, x: number, y: number) => {
    pictures = {
      textureSampler: { w: Math.floor(w / 2), h: Math.floor(h / 2), at: (i, j) => [share(i, j), 0, 0, 1], linear: false },
      depthSampler: { w, h, at: (i, j) => [depth(i, j)], linear: true },
    };
    const globals = { vUV: [(x + 0.5) / w, (y + 0.5) / h], texel: [2 / w, 2 / h] };
    plain = 0;
    const a = { ...short(globals), places };
    if (plain > 0) throw new Error("a depth behind the branch without its level");
    return { a, b: { ...whole(globals), places } };
  };

  it("gives each pixel what the whole blur gives and asks for its shares in the very same places, on even and odd pictures", () => {
    // Specks of shade, down to one step of the byte, and a post before the ground.
    const speck = (x: number, y: number) => ((x * 7 + y * 13) % 11 === 0 ? 1 / 255 : (x * 5 + y * 3) % 17 === 0 ? 0.6 : 0);
    const post = (x: number, y: number) => (x > 5 && x < 9 ? 3 : y > 11 ? 0 : 10 + y * 0.2);
    for (const [w, h] of [[24, 14], [25, 15]] as const) for (const share of [speck, (x: number, y: number) => (x > 7 ? speck(x, y) : 0)])
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const { a, b } = both(w, h, share, post, x, y);
        expect(a.color[0], `${x}, ${y} of ${w}x${h}`).toBe(b.color[0]);
        // On an odd picture a sample lies on the edge of two texels and the card picks one: only the same plain read gets the same.
        expect(a.places).toEqual(b.places);
      }
  });

  it("reads no neighbour's depth where no sample has a share, and sees a share of one step under any of the sixteen", () => {
    const clean = both(24, 14, () => 0, () => 10, 12, 6);
    expect(clean.a.color[0]).toBe(0);
    expect(clean.a.reads).toEqual({ depthSampler: 1, textureSampler: 16 });
    expect(clean.b.reads).toEqual({ depthSampler: 17, textureSampler: 16 });
    // The pixels 12 and 13 lie in texel 6: the first one's samples in 4..7, the other's in 5..8.
    for (const [px, from] of [[12, 4], [13, 5]] as const) for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) {
      const under = i >= 0 && i < 4 && j >= 0 && j < 4;
      const { a, b } = both(24, 14, (x, y) => (x === from + i && y === 1 + j ? 1 / 255 : 0), () => 10, px, 6);
      expect(a.color[0], `texel ${i}, ${j}`).toBe(b.color[0]);
      expect(b.color[0]! > 0).toBe(under);
      expect(a.reads).toEqual({ depthSampler: under ? 17 : 1, textureSampler: 16 });
    }
    // The sky has always been one read.
    expect(both(24, 14, () => 1, () => 0, 12, 6).a.reads).toEqual({ depthSampler: 1 });
  });

  it("before WebGL2 reads the depths plainly, as there is no level to ask for, and gives the whole blur's pixel", () => {
    const old = program(CONTACT_BLUR_FRAGMENT);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) {
      const { b } = both(24, 14, (i, j) => ((i * 7 + j * 13) % 11 === 0 ? 0.6 : 0), (i) => (i > 5 && i < 9 ? 3 : 10), x, y);
      expect(old({ vUV: [(x + 0.5) / 24, (y + 0.5) / 14], texel: [2 / 24, 2 / 14] }).color[0], `${x}, ${y}`).toBe(b.color[0]);
    }
  });

  it("asks one tile of the painted ink's first and reads no share where no floor is near, all of them where one is", () => {
    const painted = program(CONTACT_BLUR_FRAGMENT, ["WEBGL2", PAINTED_INK]);
    // Six by three tiles of four pixels; only the tile 3, 1 has no floor near it, whatever it says of the plane in x.
    const speck = (x: number, y: number) => ((x * 7 + y * 13) % 11 === 0 ? 0.6 : 0.2);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) {
      const { b } = both(24, 14, speck, () => 10, x, y);
      pictures["reachSampler"] = { w: 6, h: 3, at: (i, j) => [i % 2, i === 3 && j === 1 ? 1 : 0, 0, 1], linear: false };
      const got = painted({ vUV: [(x + 0.5) / 24, (y + 0.5) / 14], texel: [2 / 24, 2 / 14], tiles: [6, 3] });
      const none = x >= 12 && x < 16 && y >= 4 && y < 8;
      expect(got.color[0], `${x}, ${y}`).toBe(none ? 0 : b.color[0]);
      expect(got.reads, `${x}, ${y}`).toEqual({ depthSampler: none ? 1 : 17, reachSampler: 1, ...(none ? {} : { textureSampler: 16 }) });
    }
  });

  it("takes its input unfiltered, one byte of it on WebGL2, and is handed all that its program asks for", () => {
    expect([shareFormat(2), shareFormat(1)]).toEqual([6, 5]);
    // `undefined`: an engine that does not say, as WebGPU's.
    for (const version of [1, 2, undefined]) for (const painted of [null, INK_LIGHT]) {
      const engine = new NullEngine();
      Object.defineProperty(engine, "webGLVersion", { value: version });
      const scene = new Scene(engine);
      scene.enableGeometryBufferRenderer = () => ({ getGBuffer: () => ({ textures: [], onAfterUnbindObservable: { add: () => null } }), getTextureIndex: () => 0 }) as unknown as GeometryBufferRenderer;
      const camera = new FreeCamera("eye", Vector3.Zero(), scene);
      new LineArt(scene, camera, { contactShade: CONTACT_SHADE, painted });
      const blur = camera._postProcesses.find((p) => p?.name === "contact-blur") as unknown as { renderTargetSamplingMode: number; _textureFormat: number; _options: number; _parameters: string[]; _samplers: string[] };
      expect({ filter: blur.renderTargetSamplingMode, format: blur._textureFormat, size: blur._options }).toEqual({ filter: 1, format: shareFormat(version ?? 1), size: 0.5 });
      const asks = preprocess(CONTACT_BLUR_FRAGMENT, painted ? [PAINTED_INK] : []);
      expect(asks.includes("reachSampler")).toBe(painted !== null);
      for (const [, type, name] of asks.matchAll(/^uniform (\w+) (\w+);/gm)) expect(type === "sampler2D" ? blur._samplers : blur._parameters).toContain(name);
      engine.dispose();
    }
  });
});

describe("the hard step of the shade in the line art", () => {
  const SHADED = preprocess(LINE_ART_FRAGMENT, ["WEBGL2", "SHADED"]);
  const stepOf = (glsl: string) => glslProgram(["float depthAt(", "float depthTexel(", "float shareAt(", "float upsampledShade("].map((f) => functionText(glsl, f)).join("\n"), [], EXTERN);
  const upsampled = stepOf(SHADED);
  const painted = stepOf(preprocess(LINE_ART_FRAGMENT, ["WEBGL2", "SHADED", "PAINTED_INK"]));
  /** The share the step gets at a pixel d metres away, from its four corners' shares and depths. */
  const at = (d: number, shares: readonly number[], depths: readonly number[], ink = upsampled, reach: readonly number[] = [0, 0]) => {
    const corner = (x: number, y: number) => (x > 32 ? 1 : 0) + (y > 32 ? 2 : 0);
    pictures = {
      textureSampler: { w: 64, h: 64, at: (x, y) => [shares[corner(x, y)]!], linear: false },
      depthSampler: { w: 64, h: 64, at: (x, y) => [depths[corner(x, y)]!], linear: true },
    };
    reads = {};
    plain = 0;
    const share = ink.call("upsampledShade", [d], { ...SAMPLERS, vUV: [32.5 / 64, 32.5 / 64], texel: [1 / 64, 1 / 64], shadeParams: [0, CONTACT_SHADE.strength, CONTACT_SHADE.threshold, 0], reach: [...reach] }).value as number;
    if (plain > 0) throw new Error("a depth behind the branch without its level");
    return { share, reads, plain };
  };
  const clamped = (v: number) => Math.min(Math.max(v, 0), 1);
  /** How far up the hard step a share is, 0..1. */
  const step = (share: number) => ((t) => t * t * (3 - 2 * t))(clamped((share - CONTACT_SHADE.threshold + 0.03) / 0.06));
  /** The mean weighed by the depths, with no short cut. */
  const mean = (d: number, shares: readonly number[], depths: readonly number[]) => {
    const w = depths.map((z) => Math.exp(-Math.abs(z - d) / (0.02 * d + 1e-3)));
    return shares.reduce((sum, v, i) => sum + v * w[i]!, 0) / (1e-4 + w.reduce((sum, v) => sum + v, 0));
  };

  it("weighs the shares by the depths only where one of the four reaches the step, and comes out on it as without the short cut", () => {
    expect(SHADE_STEP).toBe(0.03);
    // The pass has the step's two ends from the same number.
    expect(SHADED).toContain("smoothstep(shadeParams.z - 0.03, shadeParams.z + 0.03, occ)");
    const foot = CONTACT_SHADE.threshold - SHADE_STEP;
    expect(SHADED.match(/depthTexel\(vUV \+ o\)/g)).toHaveLength(1);
    for (const d of [3, 20, 90]) for (const depths of [[d, d, d, d], [d, d * 1.02, d, 0], [d * 0.5, d, d * 1.01, d * 3]]) {
      for (const one of [0, 1, 2, 3]) for (const [v, rest] of [[foot - 0.001, 0], [foot - 0.001, foot - 0.001], [foot + 0.001, 0], [foot + 0.001, foot + 0.001], [0.2, 0.17], [0.6, 0.1], [1, 1]] as const) {
        const shares = [0, 1, 2, 3].map((i) => (i === one ? v : rest));
        const got = at(d, shares, depths);
        const name = `${d} m, ${shares.join()}, ${depths.join()}`;
        expect(step(got.share), name).toBeCloseTo(step(mean(d, shares, depths)), 9);
        expect(got.reads, name).toEqual(v > foot ? { textureSampler: 4, depthSampler: 4 } : { textureSampler: 4 });
      }
    }
  });

  it("is the same under the painted ink, and reads nothing where its tile says no floor is near", () => {
    const foot = CONTACT_SHADE.threshold - SHADE_STEP;
    for (const [v, depths] of [[0, 0], [foot - 0.001, 0], [foot + 0.001, 4], [0.2, 4], [1, 4]] as const) {
      const got = at(20, [v, 0, v, 0], [20, 20.4, 20, 0], painted);
      expect(got.share).toBe(at(20, [v, 0, v, 0], [20, 20.4, 20, 0]).share);
      expect(got.reads).toEqual({ textureSampler: 4, ...(depths ? { depthSampler: depths } : {}) });
      expect(got.plain).toBe(0);
    }
    expect(at(20, [1, 1, 1, 1], [20, 20, 20, 20], painted, [0, 1])).toEqual({ share: 0, reads: {}, plain: 0 });
    expect(at(20, [1, 1, 1, 1], [20, 20, 20, 20], painted, [9, 0]).share).toBeGreaterThan(0.99);
  });
});
