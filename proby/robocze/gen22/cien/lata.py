"""Zmiany w kopii silnika (nic w repo). Kazda zmiana to para: stare -> nowe."""
import sys,os,shutil
R=os.path.dirname(os.path.abspath(__file__))+'/engine/'
def ed(f,*p):
    s=open(R+'src.orig/'+f).read()
    for a,b in p:
        assert s.count(a)==1,(f,s.count(a),a[:60]);s=s.replace(a,b)
    open(R+'src/'+f,'w').write(s)
SH=[
('uniform vec3 shadowParams;\n','''uniform vec3 shadowParams;
#ifdef SHEET
/** Painted shade of a character: colour of the shade and of the deepest shade by what the material paints. */
uniform vec3 sheetShade;
uniform vec3 sheetDeep;
/** x: exposure, y: share of the character fill, z: light behind, w: lamps' share. */
uniform vec4 sheetParams;
#ifdef SHEET_MAP
/** Shade painted into the face (occlusion map of the file): 128 neutral, darker falls into shade sooner. */
uniform sampler2D shadeSampler;
#endif
#endif
'''),
('''float shadowTap(vec2 uv, float d) {
  return step(d, min(texture2D(shadowSampler, uv).r, texture2D(shadowMovingSampler, uv).r));
}
''','''#ifdef SHEET
#define LIT vec2
/** Characters read the two maps apart: x the city's shadow, y the characters' own. */
vec2 shadowTap(vec2 uv, float d) {
  return vec2(step(d, texture2D(shadowSampler, uv).r), step(d, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(vec2 x) { return (x.x > 0.0 && x.x < 4.0) || (x.y > 0.0 && x.y < 4.0); }
#else
#define LIT float
float shadowTap(vec2 uv, float d) {
  return step(d, min(texture2D(shadowSampler, uv).r, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(float x) { return x > 0.0 && x < 4.0; }
#endif
'''),
('float moonShadow() {\n  if (shadowParams.z <= 0.0) return 1.0;','LIT moonShadow() {\n  if (shadowParams.z <= 0.0) return LIT(1.0);'),
('  float inner = shadowTap(base, d)','  LIT inner = shadowTap(base, d)'),
('  float lit = inner * 0.25;\n  if (inner > 0.0 && inner < 4.0) {\n    float rim = ','  LIT lit = inner * 0.25;\n  if (shadowEdge(inner)) {\n    LIT rim = '),
('  float w = clamp(fwidth(lit) * 0.6, 0.01, 0.15);\n  return mix(1.0, smooth','  LIT w = clamp(fwidth(lit) * 0.6, 0.01, 0.15);\n  return mix(LIT(1.0), smooth'),
('  vec4 texel = texture2D(baseSampler, vUV);\n','''  vec4 texel = texture2D(baseSampler, vUV);
#ifdef SHEET
  // The file's textures come from sRGB buffers, linear here; the paint is mixed and shown as it was painted.
  texel.rgb = pow(texel.rgb, vec3(0.4545));
#ifdef ALPHATEST
  if (texel.a < 0.5) discard;
#endif
#endif
'''),
('  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();\n','''#ifdef SHEET
  // The key stands on the sun's side of the view, two thirds towards the camera, so the shade falls in
  // large shapes and on the side the city's does; the city's shadow only dims it.
  vec3 sun = normalize(sunDir);
  vec3 eye = normalize(vec3(v.x, 0.0, v.z) + 1e-4);
  vec3 side = vec3(eye.z, 0.0, -eye.x);
  float s = dot(sun, side);
  side *= s / (abs(s) + 0.08);
  float turn = dot(n, normalize(eye * 0.64 + side * 0.6 + vec3(0.0, 0.5, 0.0)));
#ifdef SHEET_MAP
  turn += (texture2D(shadeSampler, vUV).r * 255.0 - 128.0) / 80.0;
#endif
  float soft = max(0.012, fwidth(turn) * 0.7);
  vec2 thrown = moonShadow();
  float moon = smoothstep(0.12 - soft, 0.12 + soft, turn) * mix(1.0, thrown.y, smoothstep(0.0, 0.2, dot(n, sun)));
  float deep = smoothstep(0.62 - soft, 0.62 + soft, -turn) * (1.0 - moon);
  vec3 lit = ambientColor + sunColor * mix(0.3, 1.0, thrown.x) + fillColor * fill * sheetParams.y;
#else
  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();
'''),
('''    moon = max(moon, k * fill * 0.8);
  }
''','''    moon = max(moon, k * fill * 0.8);
  }
#endif
'''),
('    lit += pointColor[i].rgb * pointColor[i].a * band(ndl * att * 1.8);\n','''#ifdef SHEET
    lit += pointColor[i].rgb * pointColor[i].a * att * (0.45 + 0.55 * smoothstep(0.2, 0.24, ndl)) * sheetParams.w;
#else
    lit += pointColor[i].rgb * pointColor[i].a * band(ndl * att * 1.8);
#endif
'''),
('  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));\n','''#ifdef SHEET
  // The sum of the lights is brought under white with two thirds of its hue; the shade is a share of it.
  float peak = max(max(lit.r, max(lit.g, lit.b)), 1e-3);
  lit = mix(lit / peak, vec3(1.0), 0.35) * (1.0 - exp(-sheetParams.x * peak));
  // The city's shadow is taken after the exposure, or the exposure would paint it out; by day 0.4 of the light, indoors none.
  lit *= 1.0 - 0.5 * (1.0 - thrown.x) * max(sunColor.r, sunColor.b);
  vec3 paint = albedo * mix(mix(sheetShade, sheetDeep, deep), vec3(1.06, 1.0, 0.93), moon);
#else
  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));
#endif
'''),
('  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * rimStrength * (0.35 + 0.65 * moon);\n','''#ifdef SHEET
  // A light behind the figure, across from the key: a hard sliver on one side only.
  float back = smoothstep(0.6, 0.63, fres) * smoothstep(0.42, 0.46, dot(n, normalize(vec3(0.0, 0.25, 0.0) - eye * 0.62 - side * 0.7)));
  color = mix(color, (albedo * 0.3 + mix(rimColor, rimTint.rgb, rimTint.a) * 0.7) * max(lit.r, lit.b), back * sheetParams.z * step(0.01, rimStrength));
#else
  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * rimStrength * (0.35 + 0.65 * moon);
#endif
''')]
ed('npr/toon-shader.ts',*SH)
ed('npr/toon-material-factory.ts',
('  "streakCount",\n','  "streakCount",\n  "sheetShade",\n  "sheetDeep",\n  "sheetParams",\n'),
('export const hex = ','''/** Shade and deepest shade by what a character's material paints (sheet shading). */
export const SHEET_TONES = {
  skin: ["#a27272", "#704858"],
  cloth: ["#7480a0", "#444c6c"],
  hair: ["#6d7390", "#4c5270"],
  eye: ["#d8d4e2", "#c0bccc"],
} as const;
export type SheetTone = keyof typeof SHEET_TONES;

export const hex = '''),
('  readonly tint?: boolean;\n  readonly extra','  readonly tint?: boolean;\n  readonly tone?: SheetTone;\n  readonly shade?: BaseTexture | null;\n  readonly extra'),
('extra = [], env','tone = "cloth", shade = null, extra = [], env'),
('samplers: [...SAMPLERS, ','samplers: [...SAMPLERS, ...(shade ? ["shadeSampler"] : []), '),
('        ...extra,\n','        ...extra,\n        ...(shade ? ["SHEET_MAP"] : []),\n'),
('  if (texture) m.setTexture("baseSampler", texture);\n','''  if (texture) m.setTexture("baseSampler", texture);
  if (shade) m.setTexture("shadeSampler", shade);
  m.setColor3("sheetShade", hex(SHEET_TONES[tone][0]));
  m.setColor3("sheetDeep", hex(SHEET_TONES[tone][1]));
'''),
('  return m;\n};','''  if (p.fill !== undefined) cien.add(m, p); // PROBA: przelacznik wygladow w stronie
  return m;
};

const cien = {
  look: "dzis", mats: new Map<ShaderMaterial, ToonPreset>(), params: [2.6, 0.35, 0.85, 0.5], preset: { fill: 0.18, rimStrength: 0.2 },
  add(m: ShaderMaterial, p: ToonPreset) { this.mats.set(m, p); this.apply(m, p); m.onDisposeObservable.addOnce(() => this.mats.delete(m)); },
  apply(m: ShaderMaterial, p: ToonPreset) {
    const pr = this.look === "preset";
    m.setFloat("fill", pr ? Math.min(this.preset.fill, p.fill ?? 0) : (p.fill ?? 0));
    m.setFloat("rimStrength", pr ? Math.min(this.preset.rimStrength, p.rimStrength ?? 0.2) : (p.rimStrength ?? 0.2));
    const [x, y, z, w] = this.params as [number, number, number, number];
    m.setVector4("sheetParams", { x, y, z, w } as never);
    m.setDefine("SHEET", this.look === "shader");
  },
  set(look: string) { this.look = look; for (const [m, p] of this.mats) this.apply(m, p); },
};
(globalThis as unknown as { __cien: unknown }).__cien = cien;'''))
ed('npr/toon-material.ts',
('  readonly tint?: boolean;\n','  readonly tint?: boolean;\n  /** What it paints (sheet shading) and the shade painted for it (the file\'s occlusion map). */\n  readonly tone?: SheetTone;\n  readonly shade?: BaseTexture | null;\n'),
('import { createToonMaterial } from','import { type SheetTone, createToonMaterial } from'),
('${tint ? ":tint" : ""}`;','${tint ? ":tint" : ""}:${options.tone ?? "cloth"}`;'),
('{ texture, alpha, tint, env','{ texture, alpha, tint, tone: options.tone, shade: options.shade, env'))
ed('renderer/model-library.ts',
('if (!vertexColors && mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) (mesh as Mesh).removeVerticesData(VertexBuffer.ColorKind);','if (!vertexColors && mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) (mesh as Mesh).removeVerticesData(VertexBuffer.ColorKind);\n    if (!vertexColors) mesh.hasVertexAlpha = false; // USTERKA: bez tego kaito.vrm rysuje sie bez zapisu glebi'),
('  readonly part: ModelPart | null;\n','  readonly part: ModelPart | null;\n  readonly tone: "skin" | "cloth" | "hair" | "eye";\n  readonly shade: Texture | null;\n'),
('    backFaceCulling?: boolean;\n','    backFaceCulling?: boolean;\n    ambientTexture?: BaseTexture | null;\n'),
('    part: partOf(m?.name ?? ""),\n','''    part: partOf(m?.name ?? ""),
    tone: /_SKIN\\b/.test(m?.name ?? "") ? "skin" : /_HAIR(\\b|_)|facebrow|eyelash/i.test(m?.name ?? "") ? "hair" : /_EYE\\b|_FACE\\b|Szklo/.test(m?.name ?? "") ? "eye" : "cloth",
    shade: (m?.ambientTexture ?? null) as Texture | null,
'''),
('    if (source.texture) read.add(source.texture);\n','    if (source.texture) read.add(source.texture);\n    if (source.shade) read.add(source.shade);\n'))
ed('renderer/babylon-renderer.ts',('    const { scene } = stage;\n    this.materials = new','    const { scene } = stage;\n    (globalThis as unknown as { __r2: unknown }).__r2 = this; // PROBA\n    this.materials = new'))
