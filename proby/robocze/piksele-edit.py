import re
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,a,s.count(a))
        s=s.replace(a,b)
    open(path,'w').write(s)
p='packages/engine/src/npr/fewer-pixels.ts'
s=open(p).read()
i=s.index('/** `sharp`: the pixel against'); j=s.index('/**\n * `upscale`: the small picture read')
s=s[:i]+s[j:]
open(p,'w').write(s)
sub(p,[(''' * How a picture with fewer pixels gets its crispness back (ADR-0079 K2, `?piksele=`): `plain` not at all, the browser
 * stretches it as with the player's slider; `sharp` sharpens the small picture, which the browser then stretches;
 * `upscale` draws the small picture onto the canvas of today's size along its edges, and sharpens it there.
 */
export type PixelsWay = "plain" | "sharp" | "upscale";''',''' * How a picture with fewer pixels gets its crispness back (ADR-0079 K2, `?piksele=`): `plain` not at all, the browser
 * stretches it as with the player's slider; `upscale` draws the small picture onto the canvas of today's size along its
 * edges, and sharpens it there.
 */
export type PixelsWay = "plain" | "upscale";'''),
('pixels && pixels.way !== "plain" ? Math','pixels?.way === "upscale" ? Math'),
('''/**
 * How hard each way sharpens. A pixel leaves the range of the ones it is made from only by `PAST`, so however hard it is,
 * the ink gets no bright rim.
 */
export const SHARPEN = { sharp: 1, upscale: 2 } as const;''','''/** How hard it sharpens. A pixel leaves the range of the ones it is made from only by `PAST`, so however hard, the ink gets no bright rim. */
const SHARPEN = 2;'''),
('''const HEAD = /* glsl */ `
precision''','''/**
 * The small picture read along the edge under the pixel, by the edge-adaptive upsampling (EASU) of AMD FidelityFX Super
 * Resolution 1.0, and sharpened in the same twelve reads; four where nothing but a plain surface is.
 *
@@LIC@@
 */
export const UPSCALE_FRAGMENT = /* glsl */ `
precision'''),
('camera: Camera, way: Exclude<PixelsWay, "plain">, grading','camera: Camera, grading'),
('    ShaderStore.ShadersStore["sekiSharpFragmentShader"] = SHARP_FRAGMENT;\n',''),
('way === "sharp" ? "sekiSharp" : "sekiUpscale"','"sekiUpscale"'),
('SHARPEN[way]','SHARPEN'),
])
s=open(p).read()
i=s.index('/**\n * `upscale`: the small picture read'); k=s.index(' * FidelityFX Super Resolution 1.0, `ffx_fsr1.h`',i); e=s.index('\n */\n',k)
lic=s[k:e]
h='export const UPSCALE_FRAGMENT = /* glsl */ `${HEAD}\n'
j=s.index(h)
s=s[:i]+s[j+len(h):]
s=s.replace('@@LIC@@',lic)
s=s.replace('''0.0), 1.0);
}
`;

float lumaOf''','''0.0), 1.0);
}
float lumaOf''')
open(p,'w').write(s)
sub('packages/engine/src/npr/grading.ts',[
('const ownLast = options.pixels && options.pixels.way !== "plain";','const ownLast = options.pixels?.way === "upscale" ? options.pixels : null;'),
('if (options.pixels && options.pixels.way !== "plain") new FewerPixelsPass(scene, camera, options.pixels.way, p, options.pixels.canvas, !options.reference);','if (ownLast) new FewerPixelsPass(scene, camera, p, ownLast.canvas, !options.reference);'),
])
sub('packages/app/src/boot-params.ts',[
('''`?piksele=1|0.85|0.7|0.6[,zwykle|,ostro|,skala]`: that share of today's number of pixels (ADR-0079 K2), stretched by the
   * browser as with the slider, sharpened first, or drawn up to today's size along the edges. Null: the player's picture.''','''`?piksele=1|0.85|0.7[,skala|,zwykle]`: that share of today's number of pixels (ADR-0079 K2), drawn up to today's size
   * along the edges, or stretched by the browser as with the slider, to compare with. Null: the player's picture.'''),
('["1", "0.85", "0.7", "0.6"]','["1", "0.85", "0.7"]'),
('{ zwykle: "plain", ostro: "sharp", skala: "upscale" }','{ skala: "upscale", zwykle: "plain" }'),
('word = "zwykle"','word = "skala"'),
])
