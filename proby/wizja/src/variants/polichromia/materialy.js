// Tempera: jeden shader na cały świat. Światło niebieskiej godziny, ostatni promień z zachodu, latarnie; złoto płatkowe odbija niebo i lampy.
import { hex } from './paleta.js';
export const WSPOLNE = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform float uCzas; uniform vec3 uKam; uniform sampler2D uFakt; uniform sampler2DShadow uCien; uniform mat4 uCienM; uniform vec3 uSl, uSlK, uGora, uDol, uZach, uMglaD, uMglaZ;
uniform vec4 uLP[LAMP]; uniform vec3 uLK[LAMP]; uniform float uMokro;
const vec3 ZACH = vec3(-0.95, 0.12, -0.28);
float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float szum(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
vec3 niebo(vec3 r) { float h = r.y, w = max(0., dot(normalize(r.xz + 1e-4), normalize(ZACH.xz))); vec3 c = mix(vec3(.048,.100,.235), vec3(.009,.023,.078), smoothstep(-.02, .65, h)); c += vec3(1.1,.50,.20) * pow(w, 5.) * exp(-max(h,0.) * 6.5) * .85; c += vec3(.035,.045,.075) * exp(-max(h,0.) * 9.); return h < 0. ? mix(c, vec3(.05,.045,.05), min(1., -h * 5.)) : c; }
vec3 mgla(vec3 c, vec3 P, float ile) { vec3 d = P - uKam; float l = length(d), h = max(0., P.y); float f = 1. - exp(-l * (.00062 + .00105 * exp(-h / 120.) + .0026 * exp(-h / 16.)) * ile); vec3 k = mix(uMglaD, uMglaZ, exp(-h / 70.)); return mix(c, k, f); }
float cien(vec3 P, vec3 N) { vec4 q = uCienM * vec4(P + N * .12, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0.01 || s.y < 0.01 || s.x > .99 || s.y > .99 || s.z > 1.) return 1.; float r = 0., e = 1.3 / float(textureSize(uCien, 0).x); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) r += texture(uCien, vec3(s.xy + vec2(i, j) * e, s.z - .0007)); return r / 9.; }
`;
const VERT = /* glsl */`
precision highp float; in vec4 dane; in vec2 uv1; in vec3 aMal; in float aId; in float aLos;
out vec3 vP, vN, vL; out vec2 vU, vU1; flat out vec4 vD; out vec3 vM; out float vId;
void main() { vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
  vL = position; vec4 w = modelMatrix * p; vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vU = uv; vU1 = uv1; vD = dane; vM = aMal; vId = aId + aLos; 
#ifdef FALUJE
  w.xyz += vec3(sin(uCzas * 1.3 + position.y * 1.7 + w.x), 0., cos(uCzas * 1.1 + position.y * 1.4 + w.z)) * (1. - uv.y) * .10; vP = w.xyz;
#endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
in vec3 vP, vN, vL; in vec2 vU, vU1; flat in vec4 vD; in vec3 vM; in float vId;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
uniform vec3 uKol, uKol2; uniform float uZl, uSw, uLinia, uNiszcz; uniform sampler2D uMur, uMurM, uSiec; uniform mat4 viewMatrix;
struct Pow { vec3 alb; float zl; vec3 sw; float mok; float kresk; vec3 N; };
// płatek złota: kwadratowe listki, każdy odchylony trochę inaczej, spod przetarć wychodzi czerwony pulment
vec3 plat(vec3 N, vec3 V, vec2 u, float ao, vec3 swiatlo, float przet) {
  vec2 c = u / .16; float r1 = hs(floor(c) + 3.1), r2 = hs(floor(c) + 17.7); vec4 f = texture(uFakt, u * .9); vec3 T = normalize(cross(N, vec3(.01, 1., .02))), B = cross(N, T);
  float bl = smoothstep(260., 20., length(vP - uKam)); vec3 n = normalize(N + (T * (r1 - .5) + B * (r2 - .5)) * .22 * bl + (T * (f.r - .5) + B * (f.g - .5)) * .30 * bl); vec3 R = reflect(-V, n);
  vec3 e = niebo(R) * 1.5 + uZach * pow(max(0., dot(R, normalize(ZACH + vec3(0., .12, 0.)))), 6.) * 1.15; for (int i = 0; i < LAMP; i++) { vec3 d = uLP[i].xyz - vP; float l2 = dot(d, d); e += uLK[i] * pow(max(0., dot(R, d * inversesqrt(l2))), 26.) * 5.5 / (1. + l2 * .045); }
  vec3 g = vec3(1.0, .66, .23) * (e * .72 + swiatlo * .46); g = g / (1. + max(0., dot(g, vec3(.4)) - .55) * .8); vec2 q = abs(fract(c) - .5); float szew = smoothstep(.5, .47, max(q.x, q.y)); g *= mix(1., mix(.72, 1., szew), bl);
  float pul = smoothstep(.62, .72, f.r + przet * .25) * bl; return mix(g, vec3(.30,.09,.045) * (swiatlo + .05), pul * .7) * ao; }
void main() {
  vec3 N = normalize(vN); vec3 V = normalize(uKam - vP); if (dot(N, V) < 0. && !gl_FrontFacing) N = -N; float dal = length(uKam - vP);
  Pow p; p.alb = uKol; p.zl = uZl; p.sw = uKol * uSw; p.mok = 0.; p.kresk = 1.; p.N = N;
  vec2 u = vU; vec4 fk = texture(uFakt, u * .31), fk2 = texture(uFakt, u * .055 + .3), fd = texture(uFakt, u * 1.7); float pl = fk2.r;
  __CIALO__
  N = p.N; vec3 alb = p.alb;
  // światło
  float h = N.y * .5 + .5; vec3 L = mix(uDol, uGora, h) + uZach * .16 * max(0., dot(N, normalize(ZACH)) * .6 + .4);
  float s = max(0., dot(N, uSl)); if (s > 0.) s *= CIEN; vec3 Ls = uSlK * s;
#ifdef MEGA
  // ściana 600 m łapie ostatni promień dopiero ponad cieniem miasta; światło idzie skosem, żeby gzymsy i nisze miały głębię
  { vec3 sm = normalize(vec3(-.52, .30, -.80)); float zas = smoothstep(150., 470., vP.y + 40. * sin(vP.z * .006)); Ls = uSlK * vec3(1.05,.92,.80) * max(0., dot(N, sm)) * mix(.0, 2.35, zas); L *= mix(vec3(.62,.72,.95), vec3(.80), zas); }
#else
  Ls *= mix(1., .30, smoothstep(55., 130., length((vP.xz - vec2(345., 90.)) * vec2(.8, 1.5)))); // dalej miasto stoi już w cieniu
#endif
  L += Ls; vec3 Ll = vec3(0.);
#ifndef MEGA
  for (int i = 0; i < LAMP; i++) { vec3 d = uLP[i].xyz - vP; float l2 = dot(d, d), z = uLP[i].w; float a = max(0., 1. - l2 / (z * z)); if (a > 0.) { float c = max(0., dot(N, d * inversesqrt(l2)) * .8 + .2); Ll += uLK[i] * a * a * c * 9. / (3. + l2); } }
#endif
  L += Ll;
  // modelunek temperowy: trzy tony z krawędzią pociągnięć, światła kładzione białym kreskowaniem
  float lum = dot(L, vec3(.3, .5, .2)), wl = (fk.g - .5) * .5 + (fk.r - .5) * .4; float t = lum * 1.7 + wl * .22 * p.kresk; float tq = t * 4. + (fk.g - .5) * .5; float st = mix(t, (floor(tq) + smoothstep(.3, .7, fract(tq))) / 4., .45 * p.kresk * smoothstep(90., 25., dal)); L *= max(.25, st) / max(.05, lum * 1.7);
  vec3 c = alb * L; c = mix(c, c * vec3(.80, .84, 1.12), (1. - smoothstep(.1, .5, lum)) * .55);
  float kr = texture(uFakt, vec2(u.x + u.y * .12, u.y) * .62).a * 1.; c += vec3(.95, .86, .68) * L * kr * smoothstep(.22, .8, lum) * .20 * p.kresk * smoothstep(70., 12., dal) * (1. - p.zl);
  if (p.zl > .01) c = mix(c, plat(N, V, u, 1., L, 1. - p.kresk), p.zl);
  c += p.sw;
#ifdef MEGA
  c = mgla(c, vP, .50 + 1.25 * exp(-max(0., vP.y) / 95.));
#else
  c = mgla(c, vP, 1.);
#endif
#ifdef MEGA
  c /= 1. + max(0., dot(c, vec3(.3,.6,.1)) - .85) * .7;
#endif
  if (any(isnan(c)) || any(isinf(c))) c = vec3(.02, .03, .06);
  o0 = vec4(c, ALFA); vec3 nv = mat3(viewMatrix) * N; o1 = vec4(nv.xy * .5 + .5, uLinia, WYJ_A); }`;

export const CIALA = {
  zwykle: `p.alb *= .72 + .56 * fk.r * .6 + .22 * (fk.g - .3); p.alb = mix(p.alb, uKol2, smoothstep(.52, .7, pl) * .5);`,
  // malowany tynk: atlas malowideł, spękania, ubytki aż do cegły i miedzianych przewodów
  tynk: /* glsl */`
    float swiez = 0.;
    if (vM.z > .5) { vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb; p.zl = k.r; p.sw = m.rgb * k.g * 1.6; swiez = k.b; }
    else { float r = hs(vec2(vD.x * 1.37, 4.1)); vec3 c = r < .2 ? vec3(.36,.075,.035) : r < .4 ? vec3(.045,.10,.24) : r < .6 ? vec3(.50,.26,.07) : r < .78 ? vec3(.05,.17,.12) : vec3(.62,.50,.33); p.alb = mix(c, mix(c, vec3(.6,.48,.32), .5), smoothstep(.4, .65, pl)); float pas = smoothstep(.03, .02, abs(fract(vU1.y * max(1., vD.z + 2.)) - .06)); p.alb = mix(p.alb, vec3(.62,.50,.33), pas * .8); }
    p.alb *= .74 + .44 * fk.r + .30 * (fk.g - .45); p.alb = mix(p.alb, vec3(.80,.70,.52) * (.6 + .5 * fk.r), smoothstep(.60, .80, pl) * .32 * uNiszcz * (1. - swiez));
    float bl = smoothstep(70., 6., dal); p.alb *= 1. - bl * .45 * smoothstep(.16, .0, fk.b) * (1. - swiez * .7); p.alb *= 1. - bl * .30 * smoothstep(.12, .0, fd.b);
    float zac = smoothstep(.0, 1.6, vU.y); p.alb *= mix(vec3(.62,.60,.62), vec3(1.), zac);
    // ubytki
    vec2 q = u + (fk.rg - .5) * .5; float b = szum(q * .42 + vD.x * 3.7) * .62 + szum(q * 1.1 + 9. + vD.x) * .28 + fk.r * .16; float prog = .775 - uNiszcz * .1 + smoothstep(1.5, 5., vU.y) * .035 + swiez * .5, ub = smoothstep(prog, prog + .008, b), rant = smoothstep(prog - .035, prog, b) * (1. - ub);
    p.alb = mix(p.alb, vec3(.78,.70,.55), rant * .85); p.zl *= 1. - max(ub, rant * .8); p.sw *= 1. - ub;
    if (ub > 0.) { vec2 c = u / vec2(.27, .082); c.x += .5 * mod(floor(c.y), 2.); vec2 f = fract(c); float r = hs(floor(c)); float sp = smoothstep(.0, .05, f.x) * smoothstep(1., .95, f.x) * smoothstep(.0, .14, f.y) * smoothstep(1., .86, f.y); vec3 ceg = mix(vec3(.36,.105,.055), vec3(.52,.20,.10), r) * (.6 + .7 * fd.r); vec3 wn = mix(vec3(.42,.36,.28) * (.6 + .5 * fk.r), ceg, sp);
      float dz = szum(vec2(u.x * .7, floor(u.y / .9) * 7.)); float ln = min(min(abs(u.x - floor(u.x / 1.3) * 1.3 - .5 - .06 * sin(u.y * 2.2)), abs(u.x - floor(u.x / 1.3) * 1.3 - .56 - .06 * sin(u.y * 2.2))), abs(u.y - floor(u.y / 1.15) * 1.15 - .4)); float mz = smoothstep(.020, .012, ln); wn = mix(wn, vec3(.02), smoothstep(.034, .02, ln) * .7);
      p.alb = mix(p.alb, wn, ub); if (mz > 0.) { p.alb = mix(p.alb, vec3(.85,.36,.16), mz * ub); p.zl = max(p.zl, mz * ub * .55); float pu = smoothstep(.96, 1., sin((u.y + u.x) * 3. - uCzas * 2.2)); p.sw += vec3(1., .5, .16) * mz * ub * (.25 + pu * 3.); }
      float cz = smoothstep(prog + .03, prog, b); p.alb *= 1. - .45 * cz * ub; }
#ifdef ZGAS
    // fasady drugiego planu schodzą do jednego pigmentu na dom, żeby bohater miał ciszę dookoła
    { float lg = dot(p.alb, vec3(.3, .59, .11)), r = hs(vec2(vD.x * 1.37, 4.1)); vec3 to = r < .35 ? vec3(.62,.95,1.75) : r < .6 ? vec3(1.75,.72,.42) : r < .8 ? vec3(.70,1.18,.95) : vec3(1.45,1.0,.55); p.alb = mix(p.alb, lg * to, ZGAS); p.alb *= .86; }
#endif`,
  // gzymsy, opaski, attyki: stiuk malowany w pasy, krawędzie złocone
  stiuk: /* glsl */`
    p.alb = mix(uKol, uKol2, step(.5, fract(vD.x * .37))); if (vM.z > .5 && uSw < -.5) { vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb; p.zl = k.r; } p.sw = vec3(0.);
    p.alb *= .74 + .44 * fk.r + .3 * (fk.g - .45); float bl = smoothstep(60., 5., dal); p.alb *= 1. - bl * .4 * smoothstep(.14, .0, fk.b);
    float brud = smoothstep(.50, .75, fk2.r + (1. - N.y) * .1) * .4; p.alb = mix(p.alb, p.alb * vec3(.50,.45,.42), brud);`,
  gzyms: /* glsl */`
    float pr = u.y; float g1 = smoothstep(.012, .0, abs(pr - .075) - .028) + smoothstep(.012, .0, abs(pr - .34) - .045); vec3 w = mix(uKol, uKol2, step(.5, fract(vD.x * .37))); float zab = step(.5, fract(u.x / .22)); vec3 pas = mix(vec3(.40,.075,.035), vec3(.045,.10,.24), step(.5, fract(vD.x * .61)));
    p.alb = pr > .16 && pr < .27 ? mix(pas, w, zab * .85) : w; 
#ifdef MALOWANY
 if (vM.z > .5) { vec4 mm = texture(uMur, vM.xy), kk = texture(uMurM, vM.xy); g1 *= .7; p.alb = mix(mm.rgb, p.alb, clamp(g1, 0., 1.)); g1 = max(g1, kk.r); }
#endif
 p.zl = clamp(g1, 0., 1.) * .9 * smoothstep(.42, .52, fk.r + .06); p.alb *= .74 + .44 * fk.r; float bl = smoothstep(60., 5., dal); p.alb *= 1. - bl * .4 * smoothstep(.14, .0, fk.b);`,
  oscieze: /* glsl */`float w0 = hs(vD.xx + 2.); vec3 a = w0 < .4 ? uKol : w0 < .75 ? uKol2 : vec3(.045,.11,.075); vec2 q = vec2(abs(fract(u.x / .24) - .5), abs(fract(u.y / .42) - .5)); float r = q.x + q.y; float zn = smoothstep(75., 25., dal); vec3 kosc = vec3(.60,.47,.28); p.alb = mix(a, kosc, (smoothstep(.30, .27, r) - smoothstep(.20, .17, r)) * zn * .8); p.alb = mix(p.alb, vec3(.42,.075,.035), smoothstep(.11, .09, r) * zn * .8); p.alb *= .70 + .44 * fk.r + .3 * (fk.g - .45); p.alb *= mix(.45, 1., smoothstep(0., .9, u.y)); p.kresk = .5;`,
  zloto: `p.zl = 1.; p.sw = vec3(1.2,.68,.22) * uSw;`,
  prosty: `p.alb = mix(uKol, uKol2, smoothstep(.4, .65, fk.r)) * (.7 + .5 * fk.g + .1); p.zl = uZl; p.sw = uKol * uSw;`,
  swieci: `p.alb = vec3(0.); p.kresk = 0.; p.sw = uKol * uSw * (.9 + .1 * sin(uCzas * 3. + vP.x * 5.));`,
  cegla: `vec2 c = u / vec2(.27, .082); c.x += .5 * mod(floor(c.y), 2.); vec2 f = fract(c); float r = hs(floor(c)); float sp = smoothstep(.0, .06, f.x) * smoothstep(1., .94, f.x) * smoothstep(.0, .16, f.y) * smoothstep(1., .84, f.y); sp = mix(.8, sp, smoothstep(60., 15., dal)); p.alb = mix(vec3(.30,.24,.18), mix(uKol, uKol2, r) * (.6 + .7 * fd.r), sp);`,
  dach: `vec2 c = u / vec2(.34, .30); c.x += .5 * mod(floor(c.y), 2.); vec2 f = fract(c) - vec2(.5, 1.); vec2 id = floor(c); float luk = length(f * vec2(1.9, 1.)); float q = mod(id.y + abs(mod(id.x, 12.) - 6.), 6.); float r = hs(vec2(vD.x, 2.)); vec3 a = r < .4 ? vec3(.30,.062,.03) : r < .7 ? vec3(.24,.10,.045) : vec3(.05,.14,.10); vec3 b = r < .5 ? vec3(.46,.24,.06) : vec3(.50,.38,.22); p.alb = mix(a, b, mix(.22, step(q, .5) * .85, smoothstep(75., 30., dal))) * (.55 + .8 * hs(id)) * (.6 + .7 * fk.r) * vec3(.70,.70,.84); p.alb *= mix(1., .55 + .5 * smoothstep(1.05, .8, luk), smoothstep(80., 20., dal)); float fr = pow(max(0., 1. - max(0., dot(N, V))), 3.); p.sw = niebo(reflect(-V, normalize(N + (vec3(hs(id), hs(id.yx), hs(id + 3.)) - .5) * .12))) * (.10 + .8 * fr) * .7; p.kresk = .5;`,
  szyba: /* glsl */`
    float los = vD.y / 1000., kn = vD.z; vec3 R = reflect(-V, normalize(N + vec3((hs(vD.yw) - .5) * .05, 0., 0.))); float fr = pow(max(0., 1. - max(0., dot(N, V))), 4.); vec3 od = niebo(R); float pro = hs(vec2(vD.x * 7.3, kn * 3.1)) * .55 + .10; bool sw = los < pro;
    p.alb = vec3(.012,.014,.02); p.kresk = 0.; p.sw = od * (.20 + .8 * fr); alfa = 1.;
    if (sw && kn > .5) { float wit = hs(vec2(vD.x + 3., floor(los * 97.))); vec2 g = vU - vec2(.5, .42); vec3 cie = mix(vec3(1.25,.60,.20), vec3(1.2,.74,.34), hs(vD.yx)); float zas = smoothstep(.34, .40, abs(g.x) + .05 * sin(vU.y * 9. + los * 40.)); float gr = 1. - .55 * length(g); vec3 c = cie * gr * mix(1., .42, zas);
      if (wit < .42) { vec2 s = (vU - .5) * vec2(1., 1.7); float r = length(s), a = atan(s.y, s.x); float gw = r - (.30 + .07 * cos(a * 8.)); float ol = min(min(abs(gw), abs(r - .14)), abs(max(abs(s.x), abs(s.y) * .62) - .44)); float ros = smoothstep(.022, .008, fwidth(vU.y)); ol = min(ol, r > .14 && r < .34 ? abs(sin(a * 4.)) * r * .28 : 1.); vec3 k = r < .14 ? vec3(1.3,.70,.16) : gw < 0. ? (mod(floor(a * 8. / 6.2831 + 8.), 2.) < .5 ? vec3(1.05,.16,.06) : vec3(1.1,.52,.10)) : (abs(s.x) + abs(s.y) > .62 ? vec3(.10,.42,.26) : vec3(.10,.22,.70)); c = mix(vec3(.85,.42,.16), k * 1.15 * smoothstep(.006, .016, ol), ros) * gr; }
      p.sw = c * (.55 + .5 * hs(vD.yy)) + od * fr * .5; float ruch = step(.985, hs(vec2(los * 31., floor(uCzas * .15)))); p.sw *= 1. - ruch * .6; }
    if (kn < .5) { alfa = .16 + .75 * fr; p.sw = od * (.5 + fr); wyj = 0.; }`,
  wnetrze: `vec2 pk = vec2(u.x / .34, u.y / .62); float po = hs(floor(pk) + vD.x), pf = fract(pk.y); float ro = step(.10, pf) * step(pf, .16 + po * .62) * step(.12, fract(pk.x)) * step(fract(pk.x), .88) * step(.25, po) + step(pf, .07); vec3 cw = mix(vec3(1.5,.62,.17), vec3(1.4,.80,.32), hs(vD.xx)); p.alb *= .6 + .6 * fk.r; p.sw = p.alb * cw * (.55 + .5 * smoothstep(-.5, 1., N.y * -1.)) * 1.5; p.sw *= mix(1., .28 + .3 * po, clamp(ro, 0., 1.)); p.sw *= .55 + .45 * smoothstep(0., 2.6, u.y);`,
  szyld: `vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb; p.zl = k.r; p.sw = m.rgb * k.g * 2.2; p.alb *= .8 + .4 * fk.r; p.kresk = .6;`,
  grunt: /* glsl */`
    float ka = hs(vD.xy + floor(vD.zw)); p.alb = mix(uKol, uKol2, ka) * (.62 + .7 * fd.r) * (.85 + .3 * fk.r); vec2 w = vP.xz; vec4 z = texture(uFakt, w * .037), z2 = texture(uFakt, w * .011 + .4); float ka2 = smoothstep(.40, .62, z.r * .35 + z2.r * .65 + (N.y - 1.) * 2.);
    #ifdef SIEC
    vec2 q = vec2(w.x + w.y * .05, w.y - w.x * .02) / 7.4; vec4 s = texture(uSiec, q); float m = (1. - smoothstep(.10, .17, s.b)) * step(.6, N.y) * smoothstep(60., 14., dal) * (.55 + .45 * smoothstep(.3, .5, fk.r)); p.zl = m * .6;
    #endif
    p.mok = N.y > .7 ? mix(.62, .97, ka2) : 0.; p.alb *= mix(.50, .26, ka2); p.kresk = 0.; wyj = p.mok; `,
  fresk: `vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb * .95; p.zl = k.r * .5; p.alb = mix(p.alb, p.alb * vec3(1., .74, .42), k.r); float dol = exp(-max(0., vU1.y) * 2.); p.sw = m.rgb * (vec3(1.0,.60,.28) * (.08 + .30 * vU1.x) + k.g * .8) + k.r * vec3(.42,.20,.05) * .22; p.kresk = .2;`,
  megaZl: `p.zl = .80; p.alb = uKol; p.kresk = .1; p.sw = vec3(.95,.52,.16) * uSw;`,
  oknaM: `p.kresk = 0.; p.alb = uKol; p.sw = vec3(0.);`,
  swiatlaM: `p.kresk = 0.; float r = hs(floor(vP.yz / 3.) + floor(vP.x)); p.sw = mix(vec3(1.3,.62,.20), vec3(1.2,.86,.50), r) * uSw * (.5 + r);`,
  tkanina: /* glsl */`vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb; p.zl = k.r; p.zl *= .5; p.alb *= mix(vec3(1.), vec3(.8,.62,.36), k.r); p.sw = m.rgb * (k.g + .10); float fa = sin(vU.x * 16. + sin(vU.y * 3. + uCzas * .8) * .7); p.alb *= .84 + .16 * fa; p.alb *= .85 + .3 * fk.g;`,
  // chrom: odbija lapis nieba, zachód i latarnie, w szczelinach ciemny olej
  chrom: `vec3 n = normalize(N + (vec3(fk.r, fk.g, fd.r) - .5) * .10); vec3 R = reflect(-V, n); float fr = pow(1. - max(0., dot(n, V)), 3.); vec3 e = niebo(R) * 2.1 + uZach * pow(max(0., dot(R, normalize(ZACH))), 3.) * 1.2 + vec3(.55,.50,.42) * smoothstep(.15, .95, R.y) * .55; e += vec3(.95,.40,.12) * smoothstep(.1, -.7, R.y) * .30; for (int i = 0; i < LAMP; i++) { vec3 d = uLP[i].xyz - vP; float l2 = dot(d, d); e += uLK[i] * pow(max(0., dot(R, d * inversesqrt(l2))), 18.) * 4. / (1. + l2 * .05); } p.alb = vec3(.30,.33,.35) * (.7 + .4 * fk.r); p.kresk = .25; p.sw = e * mix(vec3(.62,.66,.70), vec3(1.), fr) * .8;`,
  // łuska: emalia z rysunkiem włókien, złoty rąbek na wolnej krawędzi (uv: 0..1 w poprzek, 0..1 ku krawędzi), prześwit od środka
  luska: `float br = max(abs(vU.x - .5) * 2., vU.y); float rab = smoothstep(.80, .86, br); float r = vId; vec3 a = mix(uKol, uKol2, r * .7 + .3 * (1. - vU.y)); float wl2 = smoothstep(.32, .10, abs(fract((vU.x - .5) * 9. / (.35 + vU.y)) - .5)) * smoothstep(.95, .2, vU.y); p.alb = a * (.75 + .5 * r) * mix(1., .55, wl2 * .6); p.alb *= mix(.42, 1.1, smoothstep(.0, .55, vU.y)); p.zl = max(uZl, rab); p.sw = a * uSw * (.5 + .5 * sin(uCzas * .9 - vP.x * .55 + r * 2.)) * (1. - rab); p.kresk = .5;`,
  // błona płetwy: jedwab na żebrach, światło idzie od środka
  blona: `float q = vU.y; vec3 a = mix(uKol, uKol2, smoothstep(.25, 1., q + (fk.g - .5) * .3)); float f = abs(sin(vU.x * 3.14159 * 5.)); p.alb = a * (.55 + .5 * f) * (.8 + .4 * fk.r); p.sw = a * uSw * (.35 + .65 * f) * mix(1., .45, q); p.zl = smoothstep(.93, .96, q) * .9; p.kresk = .4;`,
  // głowa karpia: kość z cynobrową czapką, złote kreski
glowaK: `float s = vU.y, t = vU.x; float c = s + .16 * sin(t * 9. + 1.) + (fk.r - .5) * .3; float cz = smoothstep(.02, -.02, c + .34) * smoothstep(.22, .30, t + (fk.g - .5) * .1); cz = max(cz, smoothstep(.02, -.02, abs(s - .05) - .10 + (t - .12) * 1.2) * smoothstep(.12, .05, t) * .0); vec3 a = mix(uKol, uKol2, cz); float skrz = smoothstep(.70, .73, t + .13 * (1. - cos(s * 1.7))); a = mix(a, mix(vec3(.60,.33,.10), uKol2, cz), skrz * .55); p.alb = a * (.78 + .38 * fk.r); vec2 sr = vec2(.62, .05); float an = atan(s - sr.y, (t - sr.x) * 2.6); float rl = length(vec2((t - sr.x) * 2.6, s - sr.y)); float kr = smoothstep(.36, .46, abs(fract(an * 9.) - .5)) * skrz * smoothstep(.15, .5, rl); p.zl = kr * .9; float pod = smoothstep(.40, .47, abs(fract(s * 14. + t * 3.) - .5)) * (1. - skrz) * smoothstep(.15, .7, s) * smoothstep(.12, .3, t); p.alb = mix(p.alb, a * .5, pod * .7); p.alb *= mix(.55, 1., smoothstep(-1., -.75, s)) * mix(1., .6, smoothstep(.7, 1., s)); p.kresk = 1.;`,
  // sukienka ikony: płótno z atlasu, światła kładzione płatkiem
  ikona: `vec4 m = texture(uMur, vM.xy), k = texture(uMurM, vM.xy); p.alb = m.rgb * (.86 + .24 * fk.r); p.zl = k.r; p.sw = m.rgb * k.g * 1.2; float bl = smoothstep(40., 5., dal); p.alb *= 1. - bl * .30 * smoothstep(.12, .0, fk.b) * (1. - k.b); p.kresk = .8;`,
  lisc: `p.alb = mix(uKol, uKol2, hs(floor(vP.xz * 3.))) * (.7 + .6 * fk.r); p.sw = p.alb * .05;`,
};
export function warsztat(THREE, { lamp = 10 } = {}) {
  const kol = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); }, pusta = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); pusta.needsUpdate = true;
  const U = { uCzas: { value: 0 }, uKam: { value: new THREE.Vector3() }, uFakt: { value: null }, uCien: { value: null }, uCienM: { value: new THREE.Matrix4() }, uSl: { value: new THREE.Vector3(-0.86, 0.185, -0.42).normalize() }, uSlK: { value: new THREE.Vector3(3.3, 1.62, 0.66) }, uGora: { value: new THREE.Vector3(0.125, 0.195, 0.385) }, uDol: { value: new THREE.Vector3(0.085, 0.068, 0.085) }, uZach: { value: new THREE.Vector3(1.25, 0.60, 0.28) }, uMglaD: { value: new THREE.Vector3(0.060, 0.155, 0.300) }, uMglaZ: { value: new THREE.Vector3(0.105, 0.155, 0.245) }, uLP: { value: Array.from({ length: lamp }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLK: { value: Array.from({ length: lamp }, () => new THREE.Vector3()) }, uMokro: { value: 1 }, uSiec: { value: pusta } };
  const lista = [];
  const mat = (cialo, o = {}) => {
    const def = { LAMP: lamp, CIEN: o.bezCienia || o.mega ? '1.' : 'cien(vP, N)', ALFA: 'alfa', WYJ_A: 'wyj', ...(o.mega ? { MEGA: 1 } : {}), ...(o.faluje ? { FALUJE: 1 } : {}), ...(o.siec ? { SIEC: 1 } : {}), ...(o.malowany ? { MALOWANY: 1 } : {}), ...(o.zgas ? { ZGAS: o.zgas.toFixed(2) } : {}) };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: def, side: o.dwie ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.szklo, uniforms: { ...U, uKol: { value: kol(o.kol ?? '#888888') }, uKol2: { value: kol(o.kol2 ?? o.kol ?? '#888888') }, uZl: { value: o.zl ?? 0 }, uSw: { value: o.sw ?? 0 }, uLinia: { value: o.linia ?? 1 }, uNiszcz: { value: o.niszcz ?? 0.5 }, uMur: { value: o.mur ?? pusta }, uMurM: { value: o.murM ?? pusta }, ...(o.siec ? { uSiec: { value: o.siec } } : {}) },
      vertexShader: VERT.replace('in vec4 dane;', 'uniform float uCzas; in vec4 dane;'), fragmentShader: WSPOLNE + FRAG.replace('uniform mat4 viewMatrix;', '').replace('__CIALO__', `float alfa = 1., wyj = 0.; { ${CIALA[cialo]}\n }`) }); m.name = cialo; lista.push(m); return m; };
  return { U, mat, lista, kol };
}
