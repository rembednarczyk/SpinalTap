import re
def sub(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a[:80]); s=s.replace(a,b,1)
    open(p,'w').write(s)
p='packages/core/src/world/decals.ts'
s=open(p).read()
a=s.index("/** A piece of graffiti: one of 8 designs"); b=s.index("/** A house number plate: the size every plate")
s=s[:a]+'''/**
 * A piece of graffiti: its design (`GRAFFITI_TABLE`), how wide it is and how high its bottom is over the ground (m, in 0.1 m
 * steps). Its height is its design's own to its width: a design is never stretched.
 */
export interface GraffitiLayout {
  readonly design: number;
  readonly width: number;
  readonly lift: number;
  /** Painted on the face of the building's plinth band (the renderer's dark stone round its foot), not on the wall behind it. */
  readonly band?: boolean;
  /** 0 fresh, 1 faded, 2 old: chipped and pale. */
  readonly age?: number;
  /** Its colours turned round the wheel, in eighths. */
  readonly hue?: number;
  /** In a paint that shines a little by night. */
  readonly glow?: boolean;
}

export const GRAFFITI_DESIGNS = GRAFFITI_TABLE.length;
/** The highest lift a graffiti variant and a plate variant hold (m), and the widest graffiti. */
export const GRAFFITI_MAX_LIFT = 51.1;
export const PLATE_MAX_LIFT = 6.3;
export const GRAFFITI_MAX_WIDTH = 12.7;

/** Bits 0-5 the design, 6-12 the width (dm), 15-23 the lift (dm), 24 on the plinth band, 25-26 the age, 27-29 the hue, 30 the glow. */
export const graffitiVariant = (g: GraffitiLayout): number =>
  ((g.design & 63) | (dm(g.width, 7) << 6) | (dm(g.lift, 9) << 15) | (g.band ? 1 << 24 : 0) | (((g.age ?? 0) & 3) << 25) | (((g.hue ?? 0) & 7) << 27) | (g.glow ? 1 << 30 : 0)) >>> 0;

export const graffitiLayout = (v: number): GraffitiLayout & { readonly height: number } => {
  const design = v & 63;
  const width = ((v >> 6) & 127) / 10;
  return {
    design,
    width,
    height: graffitiHeight(design, width),
    lift: ((v >> 15) & 511) / 10,
    age: (v >> 25) & 3,
    hue: (v >> 27) & 7,
    ...((v >> 24) & 1 ? { band: true } : {}),
    ...((v >> 30) & 1 ? { glow: true } : {}),
  };
};

/** How high a design is painted at a width (m). */
export const graffitiHeight = (design: number, width: number): number => width / (GRAFFITI_TABLE[design % GRAFFITI_DESIGNS]?.aspect ?? 1);

'''+s[b:]
s=s.replace('import type { StreetPropKind } from "./city-geo";','import type { StreetPropKind } from "./city-geo";\nimport { GRAFFITI_TABLE } from "./graffiti-table.generated";')
open(p,'w').write(s)
open('packages/engine/src/renderer/mapcity/decal-paint.ts','w').write('''import { GRAFFITI_DESIGNS, type GraffitiLayout, graffitiHeight } from "@seki/core";
import { MeshSink, type Vec } from "../mesh-sink";
import { PLINTH_BAND } from "./facade-frame";
import { GRAFFITI_RECTS } from "./graffiti-atlas.generated";

/**
 * Graffiti of Lublin 2077 (ADR-0143 P3i): one quad a piece, painted from the atlas of `tools/graffiti` by the street
 * furniture's material (`npr/wall-graffiti.ts`), in the block's mesh with the rest: no draw call of its own. In a decal's own
 * frame: x along the wall (the piece's middle at 0, +x to the reader's left), y up from the piece's foot, z out of the wall.
 */

/** How far the paint lies off the wall's face (m). */
export const PAINT_OUT = 0.018;

const OUT: Vec = { x: 0, y: 0, z: 1 };

/**
 * A piece in its own frame. Its uv is where in the atlas it is, in whole texels, for the block keeps whole numbers in half the
 * room (G-2249) and every other piece of furniture has 0. Its colour tells its paint: red how old (0 to 1), green its hue's turn, blue its light.
 */
export const graffitiModel = (g: GraffitiLayout): MeshSink => {
  const sink = new MeshSink();
  const [left, top, w, h] = GRAFFITI_RECTS[g.design % GRAFFITI_DESIGNS]!;
  const z = PAINT_OUT + (g.band ? PLINTH_BAND.out : 0);
  const [half, y0, y1] = [g.width / 2, g.lift, g.lift + graffitiHeight(g.design, g.width)];
  const corners = [{ x: -half, y: y0, z }, { x: half, y: y0, z }, { x: half, y: y1, z }, { x: -half, y: y1, z }] as const;
  sink.quad(corners, OUT, [Math.min(2, g.age ?? 0) / 2, (g.hue ?? 0) / 8, g.glow ? 1 : 0, 1]);
  const uv = [left + w, top + h, left, top + h, left, top, left + w, top];
  sink.uvs.length = 0;
  sink.uvs.push(...uv);
  return sink;
};
''')
sub('packages/engine/src/renderer/mapcity/decal-models.ts',[('''  if (m) bake(sink, m, p);''','''  if (!m) return;
  bake(sink, m, p);
  // The bake leaves the furniture's uv at zero; a piece of graffiti has its place in the atlas there.
  if (p.prop === "graffiti") sink.uvs.splice(sink.uvs.length - m.uvs.length, m.uvs.length, ...m.uvs);''')])
open('packages/engine/src/npr/wall-graffiti.ts','w').write('''import { Constants, type Scene, Texture } from "../babylon";
import { fileRetriesOf } from "../file-retry";
import { GRAFFITI_ATLAS } from "../renderer/mapcity/graffiti-atlas.generated";

/**
 * The graffiti's paint (ADR-0143 P3i), a part of the street furniture's material: a vertex whose uv is not 0 is a piece of
 * graffiti, its uv in the atlas' texels and its colour what `graffitiModel` put there. Where there is no paint the piece is cut
 * away and the wall's own plaster shows, so the paint takes the lamps, the rain and the fog where it lies.
 */
export const GRAFFITI = "GRAFFITI";
export const GRAFFITI_SAMPLER = "graffitiSampler";
export const GRAFFITI_FILE = "graffiti.webp";
/** The phone's, half as wide and as high. */
export const GRAFFITI_LOW_FILE = "graffiti-low.webp";

export const SPRAY = {
  /** How light the paint is under the lamps. */
  paint: 0.92,
  /** How much of an old piece has come off, and how pale it is. */
  chipped: 0.62,
  faded: 0.5,
  /** How bright the shining paint is by night. */
  glow: 0.62,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const SIZE = `vec2(${f(GRAFFITI_ATLAS.width)}, ${f(GRAFFITI_ATLAS.height)})`;

export const GRAFFITI_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
uniform sampler2D ${GRAFFITI_SAMPLER};
vec4 sprayLight = vec4(0.0);
#endif
`;

export const GRAFFITI_PAINT_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  vec2 sprayX = dFdx(vUV);
  vec2 sprayY = dFdy(vUV);
  if (vUV.x > 0.5) {
    vec4 spray = textureGrad(${GRAFFITI_SAMPLER}, vUV / ${SIZE}, sprayX / ${SIZE}, sprayY / ${SIZE});
    float age = vColor.r;
    // Flakes off in patches, the thin paint first.
    float flake = 0.65 * vnoise(vUV * 0.045) + 0.35 * vnoise(vUV * 0.33);
    float left = spray.a * (1.0 - step(0.01, age) * smoothstep(0.0, 0.05, ${f(SPRAY.chipped)} * age - flake));
    // The edge a pixel wide however near, its last pixel broken up like the mist of a can; from afar thin lines thin out.
    float wide = clamp(max(length(sprayX), length(sprayY)), 0.15, 1.0) * 0.7;
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if ((left - 0.5) / wide + 0.5 <= 0.04 + 0.92 * grain) discard;
    float turn = vColor.g * 6.2831853;
    vec3 axis = vec3(0.57735);
    vec3 paint = spray.rgb * cos(turn) + cross(axis, spray.rgb) * sin(turn) + axis * dot(axis, spray.rgb) * (1.0 - cos(turn));
    paint = clamp(paint, 0.0, 1.0);
    paint = mix(paint, vec3(0.75 * dot(paint, vec3(0.3, 0.59, 0.11)) + 0.1), ${f(SPRAY.faded)} * age);
    albedo = paint * ${f(SPRAY.paint)};
    sprayLight = vec4(paint, vColor.b * ${f(SPRAY.glow)});
  }
#endif
`;

/** Last, over the fog: the shining paint, by night. */
export const GRAFFITI_AIR_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  color = mix(color, sprayLight.rgb, sprayLight.a * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** Loads the atlas with its mipmaps and hands it over. A file that fails is asked for again. */
export const graffitiTexture = (scene: Scene, folder: string, low: boolean, swap: (tex: Texture) => void): void => {
  const url = new URL(low ? GRAFFITI_LOW_FILE : GRAFFITI_FILE, folder).href;
  const retries = fileRetriesOf(scene.getEngine());
  const load = (): Promise<void> => new Promise((done, fail) => {
    const tex = new Texture(url, scene, { noMipmap: false, invertY: false, samplingMode: Texture.TRILINEAR_SAMPLINGMODE, onLoad: () => { swap(tex); done(); }, onError: (m) => { tex.dispose(); fail(new Error(m)); } });
    tex.wrapU = tex.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    tex.anisotropicFilteringLevel = 8;
  });
  load().catch(() => { retries.failed(url); void retries.again(url, load, () => !scene.isDisposed); });
};
''')
sub('packages/engine/src/npr/wall-mural.ts',[
('import { WORN_LITE }','import { GRAFFITI_AIR_GLSL, GRAFFITI_GLSL, GRAFFITI_PAINT_GLSL } from "./wall-graffiti";\nimport { WORN_LITE }'),
('''export const MURAL_GLSL = /* glsl */ `#ifdef FACADE''','''export const MURAL_GLSL = /* glsl */ `${GRAFFITI_GLSL}#ifdef FACADE'''),
('/** After the coat and the brush: the picture in their place. */','/** After the coat and the brush: the picture in their place. It stands last but one in the facades\' own part of the shader, which it leaves for the graffiti\'s, of the street furniture\'s material. */'),
('''    hazeWash = 1.0;
#endif
  }
#endif
`;''','''    hazeWash = 1.0;
#endif
  }
#endif
#endif
${GRAFFITI_PAINT_GLSL}#ifdef FACADE
`;'''),
('''    fog *= ${f(MURAL.haze)};
  }
#endif
`;''','''    fog *= ${f(MURAL.haze)};
  }
#endif
${GRAFFITI_AIR_GLSL}`;'''),
])
sub('packages/engine/src/npr/presets.ts',[('  readonly vertexFlags?: boolean;','  readonly vertexFlags?: boolean;\n  /** Has the walls\' graffiti in it (`wall-graffiti.ts`). */\n  readonly graffiti?: boolean;'),
('streetProp: { base: "#ffffff", gloss: 0.25, rimStrength: 0.14, rim: "#8fb3c9", vertexFlags: true }','streetProp: { base: "#ffffff", gloss: 0.25, rimStrength: 0.14, rim: "#8fb3c9", vertexFlags: true, graffiti: true }')])
sub('packages/engine/src/npr/toon-material-factory.ts',[
('import { WORN, WORN_LITE } from "./wall-wear";','import { GRAFFITI, GRAFFITI_SAMPLER } from "./wall-graffiti";\nimport { WORN, WORN_LITE } from "./wall-wear";'),
('...(p.water ? ["uv3"] : [])] : ["position", "normal"]','...(p.water ? ["uv3"] : [])] : ["position", "normal", ...(p.graffiti ? ["uv"] : [])]'),
('''        ...(p.water ? ["WATER_MASK"] : []),''','''        ...(p.graffiti && !texture ? ["UV1", GRAFFITI] : []),
        ...(p.water ? ["WATER_MASK"] : []),'''),
('samplers: [...SAMPLERS, ','samplers: [...SAMPLERS, ...(p.graffiti ? [GRAFFITI_SAMPLER] : []), '),
])
sub('packages/engine/src/npr/toon-material.ts',[
('import { MURAL_SAMPLER,','import { GRAFFITI_SAMPLER, graffitiTexture } from "./wall-graffiti";\nimport { MURAL_SAMPLER,'),
('''      if (city) this.detailed.add(m);
''','''      if (city) this.detailed.add(m);
      if (p.graffiti) m.setTexture(GRAFFITI_SAMPLER, noMural(this.scene));
      if (p.graffiti && this.folder) graffitiTexture(this.scene, this.folder, this.mirrorsItself, (tex) => m.setTexture(GRAFFITI_SAMPLER, tex));
''')])
