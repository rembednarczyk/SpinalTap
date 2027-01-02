import type { DefaultRenderingPipeline } from "../babylon";
import { type Camera, PostProcess, type Scene, ShaderStore, Viewport } from "../babylon";

/**
 * How a picture with fewer pixels gets its crispness back (ADR-0079 K2, `?piksele=`): `plain` not at all, the browser
 * stretches it as with the player's slider; `sharp` sharpens the small picture, which the browser then stretches;
 * `upscale` draws the small picture onto the canvas of today's size along its edges, and sharpens it there.
 */
export type PixelsWay = "plain" | "sharp" | "upscale";

export interface FewerPixels {
  /** Share of today's number of pixels (not of the picture's sides), 0..1. */
  readonly share: number;
  readonly way: PixelsWay;
}

/** A step of exactly one pixel loses the line round the figures; this much more keeps it whole. */
const WHOLE_STEP = 1.05;

/**
 * The ink's step from ring to ring in pixels, by the picture's height. A smaller picture of the trial keeps the line round
 * the figures where the one with all of its pixels has it: by itself it would fall under the 720 lines where it goes.
 */
export const inkStep = (thickness: number, pixels?: FewerPixels): ((height: number) => number) => {
  const sides = pixels && pixels.way !== "plain" ? Math.sqrt(pixels.share) : 1;
  return (height) => {
    const step = (thickness * height) / 720;
    return Math.max(sides < 1 && step / sides > 1 ? WHOLE_STEP : 1, step);
  };
};

/**
 * How hard each way sharpens. A pixel leaves the range of the ones it is made from only by `PAST`, so however hard it is,
 * the ink gets no bright rim.
 */
export const SHARPEN = { sharp: 1, upscale: 2 } as const;

/**
 * How far past the pixels it is made from a sharpened one may go, as a share of their contrast: darker, so that the ink and
 * the cables keep their weight, than brighter, where it would be a rim along the ink.
 */
const PAST = { dark: 0.25, light: 0.08 } as const;

/** Four neighbours closer than this in every channel have no edge among them: eight reads of the twelve are left out. */
const FLAT = 5 / 255;

const HEAD = /* glsl */ `
precision highp float;
uniform sampler2D textureSampler;
uniform vec2 source;
uniform float amount;
uniform float grainAmount;
uniform float grainSeed;
varying vec2 vUV;
ivec2 last;
vec3 at(ivec2 p) {
  return texelFetch(textureSampler, clamp(p, ivec2(0), last), 0).rgb;
}
vec3 held(vec3 c, vec3 low, vec3 high) {
  vec3 range = high - low;
  return clamp(c, max(low - ${PAST.dark} * range, 0.0), high + ${PAST.light} * range);
}
// The film's grain, which the grading leaves to this pass: in pixels of the canvas, and never sharpened. Babylon's own
// formula, written out: its include comes only with its own grain pass.
vec4 grained(vec3 c) {
  float luminance = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float dust = fract(sin(dot(vUV * grainSeed, vec2(12.9898, 78.233))) * 43758.5453);
  float most = (1.0 - cos(luminance * 6.2831853)) * 0.5;
  return vec4(max(c + mix(-1.0, 1.0, dust) * grainAmount / 255.0 * most, 0.0), 1.0);
}
`;

/** `sharp`: the pixel against the mean of its four neighbours, held within the five of them. Five reads. */
export const SHARP_FRAGMENT = /* glsl */ `${HEAD}
void main(void) {
  last = ivec2(source) - 1;
  ivec2 p = ivec2(vUV * source);
  vec3 e = at(p);
  vec3 a = at(p + ivec2(0, -1));
  vec3 b = at(p + ivec2(-1, 0));
  vec3 c = at(p + ivec2(1, 0));
  vec3 d = at(p + ivec2(0, 1));
  vec3 low = min(e, min(min(a, b), min(c, d)));
  vec3 high = max(e, max(max(a, b), max(c, d)));
  gl_FragColor = grained(held(e + amount * (e - 0.25 * (a + b + c + d)), low, high));
}
`;

/**
 * `upscale`: the small picture read along the edge under the pixel, by the edge-adaptive upsampling (EASU) of AMD
 * FidelityFX Super Resolution 1.0, and sharpened in the same twelve reads; four where nothing but a plain surface is.
 *
 * FidelityFX Super Resolution 1.0, `ffx_fsr1.h`: Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and
 * this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS
 * PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
 * ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
export const UPSCALE_FRAGMENT = /* glsl */ `${HEAD}
float lumaOf(vec3 c) {
  return c.g + 0.5 * (c.r + c.b);
}
// The slope and how much of an edge it is at one of the four middle pixels: up, left, itself, right, down.
void slope(inout vec2 dir, inout float len, float w, float u, float l, float m, float r, float d) {
  vec2 across = vec2(r - l, d - u);
  vec2 steep = max(vec2(max(abs(r - m), abs(m - l)), max(abs(d - m), abs(m - u))), vec2(1e-5));
  dir += across * w;
  vec2 edge = clamp(abs(across) / steep, 0.0, 1.0);
  len += dot(edge * edge, vec2(w));
}
void tap(inout vec3 sum, inout float weight, vec2 off, vec2 dir, vec2 len, float lobe, float clip, vec3 c) {
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len;
  float d2 = min(dot(v, v), clip);
  float b = 0.4 * d2 - 1.0;
  float a = lobe * d2 - 1.0;
  float w = (1.5625 * b * b - 0.5625) * a * a;
  sum += c * w;
  weight += w;
}
void main(void) {
  last = ivec2(source) - 1;
  vec2 place = vUV * source - 0.5;
  ivec2 p = ivec2(floor(place));
  vec2 s = place - vec2(p);
  //     b c
  //   e f g h
  //   i j k l
  //     n o
  vec3 f = at(p);
  vec3 g = at(p + ivec2(1, 0));
  vec3 j = at(p + ivec2(0, 1));
  vec3 k = at(p + ivec2(1, 1));
  vec3 low = min(min(f, g), min(j, k));
  vec3 high = max(max(f, g), max(j, k));
  vec3 range = high - low;
  vec4 w = vec4((1.0 - s.x) * (1.0 - s.y), s.x * (1.0 - s.y), (1.0 - s.x) * s.y, s.x * s.y);
  if (max(range.r, max(range.g, range.b)) < ${FLAT.toFixed(5)}) {
    gl_FragColor = grained(f * w.x + g * w.y + j * w.z + k * w.w);
    return;
  }
  vec3 b = at(p + ivec2(0, -1));
  vec3 c = at(p + ivec2(1, -1));
  vec3 e = at(p + ivec2(-1, 0));
  vec3 h = at(p + ivec2(2, 0));
  vec3 i = at(p + ivec2(-1, 1));
  vec3 l = at(p + ivec2(2, 1));
  vec3 n = at(p + ivec2(0, 2));
  vec3 o = at(p + ivec2(1, 2));
  float fL = lumaOf(f), gL = lumaOf(g), jL = lumaOf(j), kL = lumaOf(k);
  vec2 dir = vec2(0.0);
  float len = 0.0;
  slope(dir, len, w.x, lumaOf(b), lumaOf(e), fL, gL, jL);
  slope(dir, len, w.y, lumaOf(c), fL, gL, lumaOf(h), kL);
  slope(dir, len, w.z, fL, lumaOf(i), jL, kL, lumaOf(n));
  slope(dir, len, w.w, gL, jL, kL, lumaOf(l), lumaOf(o));
  float size = dot(dir, dir);
  dir = size < 1.0 / 32768.0 ? vec2(1.0, 0.0) : dir / sqrt(size);
  len *= 0.5;
  len *= len;
  float stretch = 1.0 / max(abs(dir.x), abs(dir.y));
  vec2 len2 = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  float lobe = 0.5 - 0.29 * len;
  float clip = 1.0 / lobe;
  vec3 sum = vec3(0.0);
  float weight = 0.0;
  tap(sum, weight, vec2(0.0, -1.0) - s, dir, len2, lobe, clip, b);
  tap(sum, weight, vec2(1.0, -1.0) - s, dir, len2, lobe, clip, c);
  tap(sum, weight, vec2(-1.0, 0.0) - s, dir, len2, lobe, clip, e);
  tap(sum, weight, vec2(0.0, 0.0) - s, dir, len2, lobe, clip, f);
  tap(sum, weight, vec2(1.0, 0.0) - s, dir, len2, lobe, clip, g);
  tap(sum, weight, vec2(2.0, 0.0) - s, dir, len2, lobe, clip, h);
  tap(sum, weight, vec2(-1.0, 1.0) - s, dir, len2, lobe, clip, i);
  tap(sum, weight, vec2(0.0, 1.0) - s, dir, len2, lobe, clip, j);
  tap(sum, weight, vec2(1.0, 1.0) - s, dir, len2, lobe, clip, k);
  tap(sum, weight, vec2(2.0, 1.0) - s, dir, len2, lobe, clip, l);
  tap(sum, weight, vec2(0.0, 2.0) - s, dir, len2, lobe, clip, n);
  tap(sum, weight, vec2(1.0, 2.0) - s, dir, len2, lobe, clip, o);
  vec3 drawn = sum / weight;
  // What lies around the place, from the same reads: the mean of each middle pixel's four neighbours.
  vec3 around = 0.25 * ((b + e + g + j) * w.x + (c + f + h + k) * w.y + (f + i + k + n) * w.z + (g + j + l + o) * w.w);
  gl_FragColor = grained(held(drawn + amount * (drawn - around), low, high));
}
`;

/** The canvas's own size, where it is larger than the picture. */
export interface CanvasSize {
  readonly canvas: { readonly canvasSize: { readonly width: number; readonly height: number } } | null;
}

/**
 * The last pass of the camera, in place of the grading's own sharpening and grain: those would be drawn in the small
 * picture, and stretched and sharpened with it.
 */
export class FewerPixelsPass {
  readonly postProcess: PostProcess;

  constructor(scene: Scene, camera: Camera, way: Exclude<PixelsWay, "plain">, grading: Pick<DefaultRenderingPipeline, "grain">, canvas: CanvasSize["canvas"], animated: boolean) {
    ShaderStore.ShadersStore["sekiSharpFragmentShader"] = SHARP_FRAGMENT;
    ShaderStore.ShadersStore["sekiUpscaleFragmentShader"] = UPSCALE_FRAGMENT;
    const pass = new PostProcess("fewer-pixels", way === "sharp" ? "sekiSharp" : "sekiUpscale", ["source", "amount", "grainAmount", "grainSeed"], null, 1, camera);
    this.postProcess = pass;
    const engine = scene.getEngine();
    const whole = new Viewport(0, 0, 1, 1);
    pass.onApply = (effect) => {
      const size = canvas?.canvasSize;
      if (size) engine.setViewport(whole, size.width, size.height);
      effect.setFloat2("source", pass.width, pass.height);
      effect.setFloat("amount", SHARPEN[way]);
      effect.setFloat("grainAmount", animated ? grading.grain.intensity : 0);
      effect.setFloat("grainSeed", Math.random() + 1);
    };
    // The scanner's pass and a rebuilt grading put themselves at the end of the chain: this one goes behind them.
    scene.onBeforeRenderObservable.add(() => {
      const chain = camera._postProcesses;
      let end = chain.length - 1;
      while (end > 0 && !chain[end]) end--;
      if (chain[end] === pass) return;
      camera.detachPostProcess(pass);
      camera.attachPostProcess(pass);
    });
  }
}
