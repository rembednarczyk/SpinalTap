// Shadery `fewer-pixels.ts` na klatkach z gry, poza grą: node proba.mjs <wejście.png> <wynik.png> <ostro|skala|dzis|zwykle> [siła] [w h płótna]
import { readFileSync, writeFileSync } from "node:fs";
const { chromium, LAUNCH_ARGS } = await import(process.env.ZDJECIA_LIB);
const WT = "/home/user/SpinalTap/.claude/worktrees/piksele/";
const src = readFileSync(WT + "packages/engine/src/npr/fewer-pixels.ts", "utf8");
const part = src.slice(src.indexOf("const PAST"), src.indexOf("/** The canvas's own size")).replaceAll("export ", "").replaceAll(" as const", "");
const T = new Function(part + "; return { ostro: SHARP_FRAGMENT, skala: UPSCALE_FRAGMENT };")();
const sh = readFileSync(WT + "packages/engine/node_modules/@babylonjs/core/Shaders/sharpen.fragment.js", "utf8");
T.dzis = sh.slice(sh.indexOf("`") + 1, sh.lastIndexOf("`"));
T.zwykle = "varying vec2 vUV; uniform sampler2D textureSampler; void main(void){gl_FragColor=texture2D(textureSampler,vUV);}";
const fix = (s) => "#version 300 es\nprecision highp float;\nout vec4 o_;\n" + s.replace("#include<helperFunctions>", "#define PI 3.1415926535\nfloat getLuminance(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}\nfloat getRand(vec2 s){return fract(sin(dot(s.xy,vec2(12.9898,78.233)))*43758.5453);}\nfloat dither(vec2 s,float a){return mix(-a/255.,a/255.,getRand(s));}").replace(/#define CUSTOM_\w+/g, "").replaceAll("varying", "in").replaceAll("texture2D(", "texture(").replaceAll("gl_FragColor", "o_");
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));
const b = await chromium.launch({ args: LAUNCH_ARGS });
const page = await b.newPage();
for (const j of jobs) {
  const out = await page.evaluate(async ({ png, fs, j }) => {
    const img = new Image(); img.src = "data:image/png;base64," + png; await img.decode();
    const c = document.createElement("canvas"); c.width = j.plotno?.[0] ?? img.width; c.height = j.plotno?.[1] ?? img.height;
    const gl = c.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const mk = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, "#version 300 es\nout vec2 vUV; void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=q; gl_Position=vec4(q*2.-1.,0,1);}"));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); gl.useProgram(p);
    const u = (n) => gl.getUniformLocation(p, n);
    gl.uniform2f(u("source"), img.width, img.height); gl.uniform1f(u("amount"), j.sila ?? 0); gl.uniform1f(u("grainAmount"), 0); gl.uniform1f(u("grainSeed"), 1);
    gl.uniform2f(u("screenSize"), img.width, img.height); gl.uniform2f(u("sharpnessAmounts"), 0.25, 1);
    gl.viewport(0, 0, c.width, c.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Na ekran telefonu rozciąga przeglądarka.
    const d = document.createElement("canvas"); d.width = 2400; d.height = 1080; const x = d.getContext("2d"); x.imageSmoothingQuality = "low"; x.drawImage(c, 0, 0, 2400, 1080);
    return d.toDataURL("image/png");
  }, { png: readFileSync(j.z).toString("base64"), fs: fix(T[j.sposob]), j });
  writeFileSync(j.do, Buffer.from(out.slice(out.indexOf(",") + 1), "base64"));
}
await b.close();
