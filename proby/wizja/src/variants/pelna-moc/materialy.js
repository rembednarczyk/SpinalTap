// Materiały miejsca: gwaszowe plamy koloru pod spodem, kreskę dorabia postprocessing z identyfikatora i normalnych.
import * as THREE from 'three';
import { K } from './gl.js';

const CEGLA = `vec4 ce = texture(tCegla, P / vec2(1.04, .6)); vec3 aCe = mix(${K('#5a2f33')}, ${K('#8a4a3e')}, ce.b); aCe = mix(aCe, ${K('#6d6470')}, ce.a);`;
const PRE = `uniform sampler2D tBud; vec3 bud(float n){ return texelFetch(tBud, ivec2(int(n + .5) % 256, 0), 0).rgb; } float ID(float r){ return .08 + .9 * h11(r * 7.31 + floor(vD.x + .5) * 1.73); }`;

export function materialy(Mx, U) {
  const M = (n, k, o = {}) => Mx(n, k, { ...o, pre: PRE + (o.pre ?? '') }), o = {};
  // tynk: farba kamienicy, zacieki, ubytki do cegły, wyżej wypukła lubelska sieć
  o.tynk = M('tynk', `
    float nr = floor(vD.x + .5), kl = h11(nr * 3.7 + .4), wys = wp.y + .5; id = ID(1.);
    vec4 s1 = texture(tSzum, P / 11. + kl), s2 = texture(tSzum, P / 2.7), tn = texture(tTynk, P / 3.); float zac = texture(tSzum, vec2(P.x / 1.9, P.y / 17.) + kl).g;
    alb = bud(nr) * (.80 + .40 * s1.g);
    if (abs(N.y) < .3 && kl > .22 && wys > 4.4) { vec2 e = vec2(1.6 / 1024., 0.), q = P / uSiecM; float g = texture(tSiec, q).g * ss(4.4, 4.8, wys) * ss(.16, .30, s1.r + .08); float hx = texture(tSiec, q + e.xy).r - texture(tSiec, q - e.xy).r, hy = texture(tSiec, q + e.yx).r - texture(tSiec, q - e.yx).r; N = normalize(N - (T * hx + B * hy) * 1.5 * ss(.16, .30, s1.r + .08)); alb = mix(alb * .74, alb * 1.36 + .02, ss(.3, .6, g)); }
    alb *= mix(vec3(1.), vec3(.50,.46,.58), ss(.52, .80, zac));
    float ub = s1.r * .66 + s2.g * .28 + .13 * ss(2.6, .0, wys) - .05, u = ss(.735, .741, ub); ${CEGLA}
    alb = mix(alb * (1. - .5 * ss(.71, .735, ub)), aCe, u); N = normalize(mix(nmap(tn, T, B, N, .22), nmap(ce, T, B, N, .8), u)); 
    float mk = ss(2.2, -.3, wys + (s2.r - .5) * 1.6); alb *= 1. - .35 * mk; blask = .5 * mk;`);
  const stiuk = (nr, jas) => `float n0 = floor(vD.x + .5); id = ID(${nr.toFixed(1)}); vec4 s1 = texture(tSzum, P / 6. + .21); float zac = texture(tSzum, vec2(P.x / 1.3, P.y / 9.)).g; vec3 b0 = bud(n0); alb = mix(b0, vec3(max(b0.r, max(b0.g, b0.b))) * vec3(1.0, .95, 1.02), .35) * ${jas.toFixed(2)} + .035; alb *= .82 + .36 * s1.g; alb *= mix(vec3(1.), vec3(.55,.50,.62), ss(.55, .82, zac) * step(abs(N.y), .5)); blask = .6 * ss(.7, .95, N.y);`;
  o.gzyms = M('gzyms', stiuk(2, 1.25)); o.opaska = M('opaska', stiuk(3, 1.40)); o.bonie = M('bonie', stiuk(4, .92)); o.attyka = M('attyka', stiuk(5, 1.15)); o.oscieze = M('oscieze', stiuk(6, .8)); o.pole = M('pole', stiuk(7, 1.05));
  o.kamien = M('kamien', `id = ID(8.); vec4 s1 = texture(tSzum, P / 3.); alb = ${K('#8b879c')} * (.7 + .5 * s1.g); blask = .4;`);
  o.cokol = M('cokol', `id = ID(9.); vec4 s1 = texture(tSzum, P / 4.); alb = ${K('#4a4660')} * (.7 + .6 * s1.g); blask = .5;`);
  o.stiuk = M('stiuk', `id = .55; vec4 s1 = texture(tSzum, P / 3.3 + .4); alb = ${K('#b9b4cc')} * (.72 + .5 * s1.g); blask = .4 * ss(.4, .9, N.y);`);
  o.ozdoba = M('ozdoba', `id = vD.x; vec4 s1 = texture(tSzum, P / 1.7 + .2); alb = vK * (.72 + .5 * s1.g); blask = mix(.45, 1.6, vD.z); rim = .5 * vD.z;`);
  o.zloto = M('zloto', `id = .7; vec4 s1 = texture(tSzum, P / 1.7); alb = ${K('#d9a04a')} * (.7 + .5 * s1.g); blask = 1.6; rim = .6;`);
  o.cegla = M('cegla', `id = ID(10.); vec4 s1 = texture(tSzum, P / 9.); ${CEGLA} alb = aCe * (.75 + .6 * s1.g); N = nmap(ce, T, B, N, .8); blask = .25;`);
  o.zendrowka = M('zendrowka', `id = ID(10.); ${CEGLA} alb = mix(${K('#2c2a3a')}, aCe, ce.a); blask = .5;`);
  o.dach = M('dach', `id = ID(11.); vec4 d = texture(tDach, P / 1.6), s1 = texture(tSzum, P / 8.); float zb = ss(70., 25., odl); alb = mix(${K('#5a2a34')}, ${K('#a0523e')}, mix(.45, d.b, zb)) * (.85 + .7 * s1.g); alb *= 1. - .55 * d.a * zb; N = nmap(d, T, B, N, .9 * zb); blask = .55; alb = mix(alb, ${K('#33404a')}, ss(.55, .7, s1.r) * .6); alb = mix(alb, dot(alb, vec3(.4, .4, .2)) * vec3(1.05, 1.0, 1.35) * .72, .60 * uGora);`);
  const metal = (n, nr, c, ex = '', o1 = {}) => M(n, `id = ID(${nr.toFixed(1)}); vec4 s1 = texture(tSzum, P / 1.9); alb = ${K(c)} * (.7 + .6 * s1.g); blask = .9; rim = .5; ${ex}`, o1);
  o.kute = metal('kute', 12, '#1c1b26'); o.zeliwo = metal('zeliwo', 13, '#20202c', 'rim = 1.;'); o.stal = metal('stal', 14, '#3a3a50'); o.rynna = metal('rynna', 15, '#4a4a60'); o.pomost = metal('pomost', 16, '#36344a'); o.metal = metal('metal', 17, '#5a5a74'); o.szyldRama = metal('szyldRama', 18, '#1b1a26'); o.zbiornik = metal('zbiornik', 19, '#4e5570'); o.krata = metal('krata', 20, '#23222e');
  o.blacha = metal('blacha', 21, '#3f5564', 'float fl = abs(fract(P.x / .6) - .5); alb *= 1. - .4 * ss(.47, .49, fl);'); o.zebra = metal('zebra', 22, '#46465e');
  o.miedz = M('miedz', `id = ID(23.); vec4 s1 = texture(tSzum, P / 3.), s2 = texture(tSzum, vec2(P.x / 1.1, P.y / 7.)); alb = mix(${K('#3f7f78')}, ${K('#7fb8a8')}, s1.g); alb = mix(alb, ${K('#3a2f45')}, ss(.55, .8, s2.g)); blask = .9; rim = .4;`);
  o.nadbudowa = M('nadbudowa', `float n0 = floor(vD.x + .5); id = ID(24.); vec4 s1 = texture(tSzum, P / 4.), s2 = texture(tSzum, vec2(P.x / 1.2, P.y / 8.)); float k = h11(n0 * 1.7 + 3.); alb = (k < .35 ? ${K('#3c4668')} : k < .65 ? ${K('#6a3a4c')} : ${K('#36585c')}) * (.65 + .7 * s1.g); alb = mix(alb, ${K('#7a4436')}, ss(.62, .70, s2.g * .7 + s1.r * .35)); vec2 pl = abs(fract(P / vec2(1.15, 1.7)) - .5) * vec2(1.15, 1.7); float sw = ss(.026, .010, min(.575 - pl.x, .85 - pl.y)); alb *= 1. - .6 * sw * ss(60., 20., odl); blask = .6;`);
  o.drewno = M('drewno', `id = ID(25.) * .5 + .4 * h11(vD.y); vec4 s1 = texture(tSzum, vec2(P.x / 2., P.y * 1.6)); alb = ${K('#7a4a3a')} * (.55 + .8 * s1.g); blask = .5;`);
  o.stolarka = M('stolarka', `id = ID(26.); float k = h11(floor(vD.x + .5) * 2.31); alb = k < .4 ? ${K('#c8bcc8')} : k < .7 ? ${K('#2c4a50')} : ${K('#5a3040')}; blask = .4;`);
  o.drzwi = M('drzwi', `id = ID(27.); vec4 s1 = texture(tSzum, vec2(P.x * 1.7, P.y / 2.)); alb = ${K('#1f5a70')} * (.7 + .5 * s1.g); blask = .7;`);
  o.kora = M('kora', `id = .33; vec4 s1 = texture(tSzum, P / .5); alb = ${K('#4a3544')} * (.6 + .8 * s1.g);`);
  o.liscie = M('liscie', `if (odl > 11. && wp.y < 1.5) discard; id = .12 + .1 * h11(vD.y); alb = mix(${K('#1f5a48')}, ${K('#5a7a3a')}, h11(vD.y * 1.3)) * 1.1; przep = .8; gw = .4;`, { strona: THREE.DoubleSide });
  // korona: karty liści z normalną kuli, światło układa się w plamy jak na planszy filmowej
  o.korona = M('korona', `vec2 q = vU * 2. - 1.; float a = atan(q.y, q.x), r = length(q); float l = r - (.62 + .34 * abs(sin(a * 2.5 + vD.y * 6.28))); if (l > 0.) discard; id = .12 + .5 * h11(floor(vD.y * 5.)); N = normalize(vN); alb = mix(${K('#174a44')}, ${K('#3f7a46')}, vD.z) * (.8 + .4 * vD.y); przep = .35; cie = .5 + .5 * vD.z; gw = .5;`, { strona: THREE.DoubleSide });
  o.zielen = M('zielen', `id = .2; vec4 s1 = texture(tSzum, P / 1.2); alb = ${K('#2f6a4a')} * (.6 + .8 * s1.g); przep = .4;`, { strona: THREE.DoubleSide });
  // granit: duże płyty, mokry; odbicie dokłada postprocessing
  const granit = (n, c, ex = '') => M(n, `float k = vD.y / 1000.; vec4 s1 = texture(tSzum, wp.xz / 9.), s3 = texture(tSzum, wp.xz / 1.7); float pu = kaluza(wp.xz) * ss(.9, .99, N.y); id = .01; alb = ${K(c)} * (.62 + .5 * k) * (.75 + .5 * s1.g) * (.9 + .25 * s3.g); ${ex} alb *= mix(.80, .42, pu); mok = step(.9, N0.y) * mix(.55, 1., pu); T = vec3(1.,0.,0.); B = vec3(0.,0.,1.); P = wp.xz;`);
  o.plyty = granit('plyty', '#6a6486'); o.kostka = granit('kostka', '#5c5674', 'vec2 q = abs(fract(vU / .11) - .5); alb *= 1. - .6 * ss(.38, .48, max(q.x, q.y)) * ss(18., 6., odl);'); o.grunt = granit('grunt', '#4c4862', `id = .01; alb = mix(alb, ${K('#1c2a2e')} * (.6 + .8 * s1.g), uGora);`);
  o.szczelina = M('szczelina', 'alb = vec3(.006,.005,.012); id = .01;');
  o.lampa = M('lampa', `id = .9; gw = 0.; emis = ${K('#ffd48a')} * mix(3.6, 1.2, pow(1. - max(dot(N, V), 0.), 1.5));`, { swiatlo: false });
  o.ceramika = M('ceramika', `id = .4; alb = ${K('#8a4a3c')};`); o.komin = o.cegla;
  o.tarcza = M('tarcza', `id = .5; gw = 0.; emis = ${K('#ffd9a0')} * 1.3;`, { swiatlo: false });
  o.szyba = szyba(M); o.szybaNad = o.szyba;
  // postacie: celuloid, bez gwaszu
  o.postac = (tex, seki) => M('postac', `vec4 t = texture(tTk, vU); if (t.a < .5) discard; float gran = 0., wl = 0.; alb = t.rgb * .92;${seki === 'siedzi' ? ` float cz = floor(vD.w + .5), lu = dot(t.rgb, vec3(.3,.6,.1)); bool sko = t.r > t.b * 1.12; if (cz > 11.5) alb = mix(${K('#2a1714')}, ${K('#7a4a34')}, ss(.1, .9, lu)); else if (cz > 10.5) alb = ${K('#17141c')}; else if (cz > 9.5) alb = ${K('#8c2a5e')} * (.55 + .6 * ss(.0, .5, lu)); else if (cz < 9.5 && (sko || cz < 8.5)) { alb = mix(${K('#b87a66')}, ${K('#f0c4ac')}, ss(.3, .9, lu)); if (cz < 7.5) alb = t.rgb * .8; } else if (cz > 8.5 && !sko) alb = ${K('#20203a')} * (.7 + .5 * ss(.0, .4, lu));` : seki ? ` float cz = floor(vD.w + .5), lu = dot(t.rgb, vec3(.3,.6,.1)); if (cz > 13.5) { alb = mix(${K('#0d0f22')}, ${K('#2b3562')}, ss(.03, .16, lu)); wl = 1.; lam = .12; } else if (cz > 9.5 && cz < 12.5 && lu < .33) { alb = mix(${K('#0b0e20')}, ${K('#232c5c')}, ss(.0, .25, lu)); alb.r *= .45; gran = 1.; }` : ''} id = .05 + vD.w / 20.; gw = 0.; rim = .45; blask = .025; cie = 1.; lam = min(lam, .42); emis = alb * ${K('#7f94ea')} * (.34 + .8 * gran) + ${K('#24306a')} * .16 * wl; { float kr = 1. - max(dot(N, V), 0.); emis += (${K('#7fa6ff')} * (.16 + .55 * wl + .20 * gran) + ${K('#9ff6ff')} * .16) * ss(.60, .64, kr) * step(-.1, N.y); } lam -= .24 * gran;`, { pre: 'uniform sampler2D tTk;', wlasne: { tTk: { value: tex } } });
  o.szmata = M('szmata', `alb = vK; id = .1 + .8 * vD.x; gw = .1; rim = 1.2;`, { strona: THREE.DoubleSide });
  o.parasol = M('parasol', `alb = vK; id = .1 + .8 * vD.x; gw = 0.; rim = .8; przep = .7; emis = vK * .10; blask = .8;`, { strona: THREE.DoubleSide });
  // neon: rdzeń prawie biały, brzeg w kolorze
  o.neon = M('neon', `float f = max(dot(N, V), 0.); id = 0.; gw = 0.; float mg = vD.y > .93 ? step(.25, h11(floor(uCzas * 9.) + vD.x)) : 1.; float dn = ss(14., 34., odl); emis = mix(mix(vK * 1.5, mix(vK, vec3(1.), .38) * 2.7, ss(.45, .85, f)), vK * vK * 1.1 + vK * .9, dn) * mg;`, { swiatlo: false });
  o.szyld = M('szyld', `vec4 t = texture(tLitery, vU); gw = 0.; id = .3 + .5 * h11(vD.x); float mg = vD.y > .97 ? .55 + .45 * step(.10, h11(floor(uCzas * 7.) + vD.x)) : 1.; alb = ${K('#1a1726')}; emis = t.rgb * t.rgb * 1.9 * mg * vD.z; blask = .35;`);
  o.lampion = M('lampion', `id = .2 + .6 * vD.x; gw = 0.; float f = max(dot(N, V), 0.); float s = .5 + .5 * ss(1., .1, abs(vU.y * 2. - 1.)); vec2 e = min(vU, 1. - vU); float r = ss(.10, .06, min(e.x, e.y)); float mg = .92 + .08 * sin(uCzas * 1.6 + vD.x * 40.); emis = mix(vK * .55, mix(vK, ${K('#fff2dc')}, .16) * 1.35, s * s * (1. - .4 * ss(.1, .5, length(vU - vec2(.5, .42))))) * mg; emis = mix(emis, vK * .10, r);`, { swiatlo: false });
  o.kabel = M('kabel', `id = 0.; alb = ${K('#0b0a12')}; gw = 0.; rim = .5;`);
  o.klima = M('klima', `id = ID(30.) * .5 + .4 * vD.y; vec4 s1 = texture(tSzum, P / 1.1); alb = ${K('#8a8aa4')} * (.6 + .6 * s1.g); if (vD.z > .5) { vec2 q = vU * 2. - 1.; float r = length(q); float kr = step(abs(fract(r * 5.) - .5), .18); alb = r < .86 ? mix(${K('#14121e')}, ${K('#55556c')}, kr) : alb; if (r > .82 && r < .9) alb *= .3; } blask = .4;`);
  return o;
}

/** Okno z pokojem w środku, liczone w shaderze. Typ i kolor w atrybucie okno (ustawia je wnetrza.js). */
function szyba(M) {
  const rybka = `float ryba(vec2 p, float f){ p.y += sin(p.x * 7. - f * 5.) * .02; float c = length(p * vec2(1., 2.5)) - .17; vec2 q = p + vec2(.23, 0.); float o = max(abs(q.y) * 1.2 - (.10 - q.x * .9) * .5, abs(q.x) - .085); return min(c, o); }`;
  const osoba = `float osoba(vec2 z, float s){ float g = length((z - vec2(0., .56 * s)) * vec2(1.05, .88)) - .115 * s; float b = max(length((z - vec2(0., .02)) * vec2(1., .62)) - .27 * s, -(z.y + .9)); return min(min(g, b), max(abs(z.x) - .05 * s, abs(z.y - .38 * s) - .1)); }`;
  return M('szyba', `
    vec2 wm = max(vW, vec2(.4)); float typ = floor(vO.a + .5), los = floor(vD.y + .5) / 1000., nr = floor(vD.x + .5); vec3 kol = vO.rgb; id = .15 + .5 * h11(los * 91. + nr); gw = .25;
    float r1 = h11(los * 911. + nr), r2 = h11(los * 377. + vD.z * 3. + nr), r3 = h11(los * 1531. + 7.);
    vec3 dl = vec3(dot(-V, T), dot(-V, B), min(dot(-V, N), -.04)); vec2 q = (vU - .5) * wm; float zi = -1. / dl.z; vec3 wn = vec3(0.); vec2 bl = q + dl.xy * zi * .9, bb = q + dl.xy * zi * .18;
    if (typ > .5) {
      float gl = typ < 1.5 ? 3. : 3.6; vec2 hb = vec2(wm.x * .5 + .7, wm.y * .5 + (typ < 1.5 ? .55 : .15)); vec3 di = 1. / (dl + vec3(1e-4)); float tx = ((dl.x > 0. ? hb.x : -hb.x) - q.x) * di.x, ty = ((dl.y > 0. ? hb.y : -hb.y) - q.y) * di.y, tz = gl * zi, t = min(min(tx, ty), tz); vec3 h = vec3(q, 0.) + dl * t;
      bool tyl = t == tz; float sc = tyl ? 1. : t == ty ? (dl.y > 0. ? .85 : .34) : .58; vec3 la = vec3((r1 - .5) * wm.x * .5, hb.y - .5, -gl * .45); float od = length(h - la);
      float s0 = 1.15 / (.35 + od * od * .55); s0 = .30 + .30 * ss(.30, .34, s0) + .45 * ss(.75, .82, s0); wn = kol * sc * s0;
      if (typ > 1.5) { wn = kol * sc * (.55 + .45 * s0);
        if (typ < 2.5 && tyl) { vec2 k = vec2(h.x / .26, h.y / .44), i = floor(k), f = fract(k); float a = h21(i + nr), a2 = h21(i * 1.7 + nr + 9.), wt = .30 + .55 * a, r0 = abs(f.x - .5) / (.2 + .25 * a2); float tw = step(r0, f.y > wt * .62 ? .45 : 1.) * step(f.y, wt) * step(.07, f.y) * step(.12, a2); wn = mix(wn, mix(kol * .16, mix(vec3(1.), kol.brg, a) * .9, step(.62, h21(i + 3.))), tw); wn *= 1. - .8 * step(f.y, .07); }
        if (typ > 2.5 && typ < 3.5) { // ramen: lada, goście na stołkach, para, noren u góry
          vec2 z = q + dl.xy * zi * 1.5; float y0 = -wm.y * .5; if (tyl) { vec2 k = vec2(h.x / .34, (h.y - y0 - 1.3) / .42); if (k.y > 0. && k.y < 2.) { vec2 f = fract(k); wn = mix(wn, ${K('#7a1f22')}, step(length((f - vec2(.5, .25)) * vec2(1., 1.5)) , .28) * step(.25, f.y)); wn *= 1. - .7 * step(f.y, .1); } }
          if (z.y < y0 + 1.02) wn = mix(${K('#3a1a1c')}, ${K('#8a4a2a')}, step(y0 + .92, z.y)); vec2 g = vec2((fract(z.x / .72 + r1) - .5) * .72, z.y - y0 - .85); if (h11(floor(z.x / .72 + r1) + nr) > .25) wn = mix(wn, ${K('#1c1024')}, step(osoba(g, .85), 0.));
          float pa = texture(tSzum, vec2(q.x * .5, q.y * .35 - uCzas * .10)).g; wn += kol * .55 * ss(.5, .8, pa) * ss(y0 + .7, y0 + 1.3, q.y) * ss(.7, .1, q.y / wm.y); }
        if (typ > 3.5 && typ < 4.5) { // pachinko: rzędy maszyn z migającymi tarczami
          vec2 zz = tyl ? h.xy : h.zy; vec2 k = vec2(zz.x / .62, (zz.y + wm.y * .5) / 1.05), i = floor(k), f = (fract(k) - .5) * vec2(.62, 1.05); if (t != ty) { float r = length(f - vec2(0., .06)); vec3 hc = .5 + .5 * cos(6.283 * (h21(i + 5.) + vec3(0., .33, .67))); float fa = step(.5, fract(r * 9. - uCzas * (.4 + h21(i)))); wn = abs(f.x) > .27 || abs(f.y) > .48 ? kol * .10 : r < .23 ? mix(hc * .5, mix(hc, vec3(1.), .5) * 1.6, fa) : kol * .45; if (f.y < -.28) wn = ${K('#301a40')} + hc * step(.8, fract(f.x * 14.)) ; }
          vec2 z = q + dl.xy * zi * 1.7; vec2 g = vec2((fract(z.x / 1.1 + r1) - .5) * 1.1, z.y + wm.y * .5 - .75); if (h11(floor(z.x / 1.1 + r1) + nr) > .4) wn = mix(wn, ${K('#150d22')}, step(osoba(g, .9), 0.)); }
        if (typ > 4.5 && typ < 5.5) { // klinika: różowe światło, gablota, protezy rąk na wieszakach
          if (tyl) { vec2 k = abs(fract(vec2(h.x / .9, h.y / .55)) - .5); wn *= max(k.x, k.y) > .46 ? .45 : 1.; vec2 c = h.xy - vec2(.1, .35); if (max(min(abs(c.x), abs(c.y)) - .07, max(abs(c.x), abs(c.y)) - .24) < 0.) wn = vec3(1.7); }
          vec2 z = q + dl.xy * zi * .7; float ro = .50; vec2 g = vec2((fract(z.x / ro + r1) - .5) * ro, z.y - wm.y * .5 + .42); float ki = h11(floor(z.x / ro + r1) + nr); g.x += .012 * sin(uCzas * .7 + ki * 20.); g.x *= ki > .6 ? 1. : -1.;
          if (ki > .22) { float d = max(abs(g.x) - .006, abs(g.y - .3) - .3); d = min(d, length(g) - .085); float ra = clamp(-g.y / .36, 0., 1.); d = min(d, length(g - vec2(0., -.36 * ra)) - mix(.070, .048, ra)); d = min(d, length(g - vec2(0., -.40)) - .058); vec2 f = g - vec2(0., -.46), e = vec2(.10, -.30); float rb = clamp(dot(f, e) / dot(e, e), 0., 1.); d = min(d, length(f - e * rb) - mix(.056, .032, rb)); vec2 b = g - vec2(.118, -.80); d = min(d, length(b * vec2(1., .8)) - .042); for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5); vec2 c = b - vec2(x * .020, -.03), u = vec2(x * .014 + .012, -.11 + abs(x) * .012); float rc = clamp(dot(c, u) / dot(u, u), 0., 1.); d = min(d, length(c - u * rc) - .0085); } { vec2 c = b - vec2(-.03, .01), u = vec2(-.045, -.06); float rc = clamp(dot(c, u) / dot(u, u), 0., 1.); d = min(d, length(c - u * rc) - .010); }
          vec3 kr = ki > .6 ? ${K('#3a1540')} : ${K('#5a2a6a')}; kr = mix(kr, kr * 2.4, step(.012, g.x + .02) * step(g.y, .02)); kr *= 1. - .6 * step(abs(fract(g.y * 9.) - .5), .06); wn = mix(wn, kr, ss(.004, -.004, d)); } }
        if (typ > 5.5 && typ < 6.5) { // Neon Koi: akwarium na całą witrynę, karpie w neonie
          float fy = q.y / wm.y + .5; float ka = texture(tSzum, vec2(bl.x * .30 + uCzas * .02, bl.y * .2)).g; wn = mix(${K('#083a66')}, ${K('#22e0f0')}, clamp(fy * .8 + .35 * ss(.5, .56, ka) - .05, 0., 1.)); for (int i = 0; i < 4; i++) { float fi = float(i), s = h11(fi * 3.1 + los * 77.), gz = .4 + fi * .55; vec2 z = q + dl.xy * zi * gz; float vk = (.18 + .2 * s) * (s > .5 ? 1. : -1.), L = wm.x + 1.6; float x = mod(uCzas * vk + s * 19., L) - L * .5; vec2 p = (z - vec2(x, (s * 1.7 - .8) * wm.y * .32 + .06 * sin(uCzas + fi))) * vec2(sign(vk), 1.) / (1.25 + s * .7); float d = ryba(p, uCzas + fi * 3.); vec3 kr = texture(tSzum, p * 1.3 + s).g > .5 ? ${K('#ff4a1e')} * 1.8 : vec3(1.7, 1.6, 1.5); wn = mix(wn, mix(kr, wn, float(i) * .16), step(d, 0.)); }
          vec2 bu = vec2(q.x / .12, q.y / .22 - uCzas * 1.4); float hb2 = h11(floor(bu.x) + 5.); vec2 fb = vec2(fract(bu.x) - .5, fract(bu.y + hb2 * 7.) - .5) * vec2(.12, .22); wn += step(.82, hb2) * step(abs(length(fb) - .022), .006) * vec3(.6, 1.3, 1.4);
          vec2 z = q + dl.xy * zi * -.0; }
        wn *= .95;
      } else { // mieszkanie: meble, domownik, zasłona
        if (tyl) { vec2 o1 = abs(h.xy - vec2(.3 - r2 * .8, .25)) - vec2(.34, .24); wn = mix(wn, kol * .42, step(max(o1.x, o1.y), 0.)); wn = mix(wn, kol * .30, step(h.y, -wm.y * .5 + .9 + .5 * step(.5, r3)) * step(abs(h.x - r1 + .5), .5)); }
        vec3 zl = la - vec3(q, 0.); float tl = dot(zl, dl); wn = mix(wn, vec3(2.4, 2., 1.5), ss(.19, .17, length(zl - dl * tl)));
        if (r2 < .42) { vec2 c = vec2((r3 - .5) * wm.x * .55 + .05 * sin(uCzas * .35 + los * 30.), -wm.y * .5 + .55); wn = mix(wn, kol * .07 + ${K('#1a1026')}, step(osoba(bl - c, 1.), 0.)); }
        else if (r2 < .62) { vec2 u = bb - vec2((r3 - .5) * wm.x * .6, -wm.y * .5 + .02); float a = atan(u.x, u.y), li = length(u) - .46 * (.55 + .45 * abs(sin(a * 4. + los * 9.))) * step(abs(a), 1.7); wn = mix(wn, ${K('#12302c')}, step(min(li, max(abs(u.x) - .12, abs(u.y) - .13)), 0.)); }
        else if (r2 < .70) { vec2 u = bb - vec2((r3 - .5) * wm.x * .6, -wm.y * .5 + .10); float k = min(length(u * vec2(.75, 1.)) - .10, length(u - vec2(.10, .13)) - .062); k = min(k, max(abs(u.x - .10) + (u.y - .20) - .055, .16 - u.y)); k = min(k, max(abs(length(u - vec2(-.16, .06)) - .09) - .014, u.x + .12)); wn = mix(wn, ${K('#140c1c')}, step(k, 0.)); }
        float zas = .5 * wm.x * mix(1.02, .30, r1), x = q.x * (r3 > .5 ? 1. : -1.) + wm.x * (.5 - r1 * .2), fa = .72 + .28 * step(.0, sin(q.x * 40. + sin(q.y * 3.) * 1.2)); float fir = r1 > .45 ? step(wm.x * .62 + .04 * sin(q.y * 2.2 + los * 5.), x) : step(zas, abs(q.x) + .03 * sin(q.y * 2.4)); wn = mix(wn, kol * .60 * fa, fir * .94);
        wn *= .55 + .45 * r3; }
    } else { float x = abs(q.x), fa = step(.0, sin(q.x * 42.)); wn = ${K('#120f1e')} + ${K('#2a2440')} * .35 * step(.30 * wm.x, x) * (.6 + .4 * fa); }
    // szkło: skośny połysk i kolor ulicy
    vec3 od = swC(wp + N * 3.).rgb; float sk = P.x * .8 + P.y + los * 3.; float pol = step(.80, fract(sk * .42)) + .6 * step(.93, fract(sk * .42 + .28)); float F = .05 + .75 * pow(1. - max(dot(N, V), 0.), 4.);
    vec4 br = texture(tSzum, P / 1.4); emis = wn * (1. - F * .8) * (1. - .30 * ss(.52, .7, br.r) * ss(.2, -.5, q.y / wm.y)) + (od / (1. + od) * .55 + ${K('#2a3266')} * .5) * (F * .8 + pol * (typ > .5 ? .05 : .16));`, { swiatlo: false, pre: rybka + osoba });
}
