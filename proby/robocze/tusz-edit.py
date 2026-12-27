import re
p='packages/engine/src/npr/contact-shade.ts'; t=open(p).read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
r('''  float d = depthAt(vUV);
  if (d <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 n''','''  float d = depthAt(vUV);
  // The sky, and from the fade-out distance on, where the share is 0 whatever the samples say.
  if (d <= 0.0 || d >= shadeParams.w) { gl_FragColor = vec4(0.0); return; }
  vec3 n''')
i=t.index('''/**
 * Pass 2 (half resolution)'''); t=t[:i]+'''/**
 * Pass 2: a 4x4 box blur of the half-resolution share (one period of the occlusion pass's rotation pattern), drawn at full
 * resolution into the line art's input. It keeps to one surface (weights fall with the relative depth difference), so the
 * shade's edge comes out smooth for the hard step without bleeding across a silhouette.
 *
 * Most of the picture has no shade under any of the sixteen samples, and their mean is 0 then whatever the depths say: on
 * WebGL2 four reads between the texels, whose filter takes in all sixteen, tell that ahead (ADR-0079). The target is
 * filtered for them (`shareTarget`), so the samples themselves fetch their texel as the unfiltered target gave it.
 */
export const CONTACT_BLUR_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthSampler;
uniform vec2 texel;
#ifdef WEBGL2
float shareAt(vec2 uv) {
  ivec2 size = textureSize(textureSampler, 0);
  return texelFetch(textureSampler, clamp(ivec2(floor(uv * vec2(size))), ivec2(0), size - 1), 0).r;
}

/** Whether any of the 4x4 texels under the samples holds a share: each read lies at the corner of four of them. */
bool anyShare() {
  vec2 size = vec2(textureSize(textureSampler, 0));
  vec2 first = floor((vUV - 1.5 * texel) * size);
  vec2 a = (first + 1.0) / size;
  vec2 b = (first + 3.0) / size;
  return texture2D(textureSampler, a).r + texture2D(textureSampler, vec2(b.x, a.y)).r + texture2D(textureSampler, vec2(a.x, b.y)).r + texture2D(textureSampler, b).r > 0.0;
}
#else
float shareAt(vec2 uv) { return texture2D(textureSampler, uv).r; }
bool anyShare() { return true; }
#endif

void main(void) {
  float d = texture2D(depthSampler, vUV).r;
  if (d <= 0.0 || !anyShare()) { gl_FragColor = vec4(0.0); return; }
  float sum = 0.0;
  float wsum = 0.0;
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) {
      vec2 uv = vUV + (vec2(float(x), float(y)) - 1.5) * texel;
      float sd = texture2D(depthSampler, uv).r;
      // Equal weights over the period, times staying on the same surface (relative depth difference).
      float w = exp(-abs(sd - d) / (0.03 * d + 1e-3));
      sum += shareAt(uv) * w;
      wsum += w;
    }
  }
  gl_FragColor = vec4(sum / max(wsum, 1e-4), 0.0, 0.0, 1.0);
}
`;

/** The occlusion pass's target: one filtered byte on WebGL2, Babylon's default (RGBA, unfiltered) before it. */
export const shareTarget = (webGLVersion: number): { readonly samplingMode: number; readonly textureFormat: number } =>
  webGLVersion >= 2 ? { samplingMode: 2, textureFormat: GB_FORMAT.r } : { samplingMode: 1, textureFormat: GB_FORMAT.rgba };
'''
r('import { NORMAL_DECODE_GLSL }','import { GB_FORMAT, NORMAL_DECODE_GLSL }')
r(''' * It is computed in the line-art pass from the same geometry buffer (linear view depth and
 * view-space normals), so it costs no pass and no draw call of its own: twenty-four depth reads per
 * pixel around a disc whose radius is a fixed distance in the world.
''',''' * It is computed in front of the line art from the same geometry buffer (linear view depth and view-space normals): twelve
 * depth reads per half-resolution pixel of a floor, around a disc whose radius is a fixed distance in the world, then a blur.
''')
open(p,'w').write(t)
p='packages/engine/src/npr/contact-shade-pass.ts'; t=open(p).read()
r('halfTangents } from','halfTangents, shareTarget } from')
r('import { normalDefines }','import { normalDefines, webGLVersionOf }')
r('''    this.blur = new PostProcess("contact-blur", "seekiContactBlur", ["texel"], ["depthSampler"], 0.5, camera);''','''    this.blur = new PostProcess("contact-blur", "seekiContactBlur", { uniforms: ["texel"], samplers: ["depthSampler"], size: 0.5, camera, ...shareTarget(webGLVersionOf(engine)) });''')
open(p,'w').write(t)
p='packages/engine/src/npr/line-art.ts'; t=open(p).read()
r('''float upsampledShade(float d) {
  float sum = 0.0;
  float wsum = 1e-4;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel;
    float w = exp(-abs(depthAt(vUV + o) - d) / (0.02 * d + 1e-3));
    sum += texture2D(textureSampler, vUV + o).r * w;
''','''float upsampledShade(float d) {
  vec4 shares = vec4(shareAt(vec2(-1.0, -1.0)), shareAt(vec2(1.0, -1.0)), shareAt(vec2(-1.0, 1.0)), shareAt(vec2(1.0, 1.0)));
  // Their mean is under the hard step too, whatever the depths say (ADR-0079).
  if (max(max(shares.x, shares.y), max(shares.z, shares.w)) <= shadeParams.z - STEP_HALF) return 0.0;
  float sum = 0.0;
  float wsum = 1e-4;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel;
    float w = exp(-abs(depthAt(vUV + o) - d) / (0.02 * d + 1e-3));
    sum += shares[i] * w;
''')
r('''uniform sampler2D colorSampler;
float upsampled''','''uniform sampler2D colorSampler;
/** Half the width of the hard step round its threshold. */
#define STEP_HALF 0.03
float shareAt(vec2 to) { return texture2D(textureSampler, vUV + to * texel).r; }
float upsampled''')
r('''  vec2 o = texel * lineParams.x;
  vec2 offs[4];
  offs[0] = vec2(o.x, 0.0);
  offs[1] = vec2(-o.x, 0.0);
  offs[2] = vec2(0.0, o.y);
  offs[3] = vec2(0.0, -o.y);
  vec3 n = normalAt(vUV);
  float dEdge = 0.0;
  float nEdge = 0.0;
  for (int i = 0; i < 4; i++) {
    float dn = depthAt(vUV + offs[i]);
    // Only the nearer side draws the line, so silhouettes stay one pixel wide.
    float gap = dn <= 0.0 ? 1.0 : max(0.0, dn - d) / d;
    dEdge = max(dEdge, gap);
    nEdge = max(nEdge, 1.0 - dot(n, normalAt(vUV + offs[i])));
  }
  float line = max(smoothstep(lineParams.y, lineParams.y * 2.0, dEdge), smoothstep(lineParams.z, lineParams.z * 1.6, nEdge));
  line *= 1.0 - smoothstep(lineParams.w * 0.55, lineParams.w, d);
''','''  // From the fade-out distance on there is no line, whatever the neighbours say (ADR-0079).
  float line = d < lineParams.w ? todaysLine(d) : 0.0;
''')
r('''
void main(void) {
#ifdef SHADED''','''#ifndef PAINTED_INK
/** Today's line on a pixel d metres away. */
float todaysLine(float d) {
  vec2 o = texel * lineParams.x;
  vec2 offs[4];
  offs[0] = vec2(o.x, 0.0);
  offs[1] = vec2(-o.x, 0.0);
  offs[2] = vec2(0.0, o.y);
  offs[3] = vec2(0.0, -o.y);
  vec3 n = normalAt(vUV);
  float dEdge = 0.0;
  float nEdge = 0.0;
  for (int i = 0; i < 4; i++) {
    float dn = depthAt(vUV + offs[i]);
    // Only the nearer side draws the line, so silhouettes stay one pixel wide.
    float gap = dn <= 0.0 ? 1.0 : max(0.0, dn - d) / d;
    dEdge = max(dEdge, gap);
    nEdge = max(nEdge, 1.0 - dot(n, normalAt(vUV + offs[i])));
  }
  float line = max(smoothstep(lineParams.y, lineParams.y * 2.0, dEdge), smoothstep(lineParams.z, lineParams.z * 1.6, nEdge));
  return line * (1.0 - smoothstep(lineParams.w * 0.55, lineParams.w, d));
}
#endif

void main(void) {
#ifdef SHADED''')
r('''  float occ = upsampledShade(d);
#else
  float occ = 0.0;
#endif
  // One hard step, as a painted shadow shape; the blur before this keeps its edge clean.
  float shade = shadeParams.y * smoothstep(shadeParams.z - 0.03, shadeParams.z + 0.03, occ);
''','''  // One hard step, as a painted shadow shape; the blur before this keeps its edge clean.
  float shade = shadeParams.y * smoothstep(shadeParams.z - STEP_HALF, shadeParams.z + STEP_HALF, upsampledShade(d));
#else
  float shade = 0.0;
#endif
''')
r('''/** The capabilities that pick the geometry buffer's formats. */
const gbufferCaps = (scene: Scene): GBufferCaps => {
  const engine = scene.getEngine();
  const c = engine.getCaps();
  const version = "webGLVersion" in engine && typeof engine.webGLVersion === "number" ? engine.webGLVersion : 1;
  return {
    webGLVersion: version,''','''/** The capabilities that pick the geometry buffer's formats. */
const gbufferCaps = (scene: Scene): GBufferCaps => {
  const engine = scene.getEngine();
  const c = engine.getCaps();
  return {
    webGLVersion: webGLVersionOf(engine),''')
r('gbufferFormats, normalDefines }','gbufferFormats, normalDefines, webGLVersionOf }')
open(p,'w').write(t)
p='packages/engine/src/npr/gbuffer-formats.ts'; t=open(p).read()
r('''export interface GBufferTarget {''','''/** The engine's WebGL version, 1 where it does not say (WebGPU, the tests' null engine). */
export const webGLVersionOf = (engine: object): number => ("webGLVersion" in engine && typeof engine.webGLVersion === "number" ? engine.webGLVersion : 1);

export interface GBufferTarget {''')
open(p,'w').write(t)
