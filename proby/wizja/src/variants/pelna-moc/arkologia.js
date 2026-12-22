// Arkologia Tessenu: żelazny wachlarz (鉄扇, tessen) rozłożony za Bramą Krakowską. Pióra to wieżowce z lubelską attyką,
// spięte łukami ulic i kolejek, z egzoszkieletem z sieci stiukowej. Obok reszta drugiego miasta: wieże jak w dzisiejszej grze, w pełnej skali.
import * as THREE from 'three';
import { Bryly, losuj, plus, mie, jed, krz, od } from './bryly.js';
import { lin, K } from './gl.js';

const FAS = `
  float kw = vD.w, los = vD.y; id = .12 + .8 * vD.x; vec2 pt = vU; float pz = fwidth(pt.y) / 4.2; vec4 s1 = texture(tSzum, P / 160. + los), s2 = texture(tSzum, P / 47.);
  alb = mix(vK, vK * vec3(.8,.75,1.05), s1.r) * (.26 + .30 * s2.g); gw = .10; float mgl = exp(-max(wp.y - 15., 0.) / 80.) * ss(220., 620., odl);
  float pio = step(abs(N.y), .7);
  // kondygnacje, podcienia i pasy tarasów
  float k = pt.y / 4.2, kf = fract(k), ki = floor(k); float tar = step(.80, h11(floor(ki / 5.) + los * 50.)); float cien = ss(.80, .92, kf) * (1. - ss(.25, .7, pz));
  alb *= mix(1., .62, max(cien, tar * .8) * pio); float px = pt.x / 5.2, xi = floor(px), xf = fract(px); alb *= 1. - .38 * ss(.44, .48, abs(fract(pt.x / 26.) - .5)) * pio;
  // okna w skupiskach: mieszkania zapalają się grupami, nie szachownicą
  float sk = texture(tSzum, vec2(xi / 41. + los * 3., ki / 60. + los)).r, sk2 = texture(tSzum, vec2(xi / 13. + los, ki / 19.)).g; float zap = step(h21(vec2(xi, ki) + los * 97.), ss(.50, .72, sk) * .60 * ss(.42, .58, sk2) + .010);
  float ok = step(abs(xf - .5), .30) * step(.22, kf) * step(kf, .74); float sr = .60 * .52; ok = mix(ok, sr, ss(.22, .8, max(pz, fwidth(px))));
  vec3 kc = h21(vec2(xi, ki) * 1.7) < .07 ? ${K('#8fd8ff')} : h21(vec2(xi, ki) * 2.3) < .05 ? ${K('#ff7ab8')} : mix(${K('#ff9a48')}, ${K('#ffcf8c')}, h21(vec2(xi, ki) * 3.1)); emis = kc * zap * ok * pio * mix(1.4, 4.6, h21(vec2(xi, ki) * .77)) * (1. - .75 * mgl); emis += ${K('#ff9a5a')} * tar * pio * .24 * ss(.42, .60, sk) * mix(step(.3, kf), .7, ss(.25, .7, pz)); emis += alb * ${K('#7f92e0')} * .12;
  // złożony wachlarz: każde pióro ma połowę w świetle i połowę w cieniu, twardo, z malowaną krawędzią
  if (vD.z > .5) { cie = 0.; float jas = step(vD.z, 1.5); alb *= mix(.45, 1., jas); emis *= mix(1., .22, jas); 
    // sieć lubelska w układzie wachlarza: ku osi zbiega się razem z piórami, na świetle jaśnieje, w cieniu ledwo ją widać
    vec2 pw = wp.zy - vec2(80., 312.); float pr = length(pw); float li = texture(tSiec, vec2(atan(pw.x, pw.y) / .285, pr / 118.)).g * ss(120., 170., pr);
    float kam = .27 * (.75 + .5 * s1.g) * (.80 + .25 * step(.5, s2.g + (texture(tPedzel, P / 60.).r - .5) * .5));
    emis += ${K('#8ea2d6')} * mix(.018 + .05 * li, kam * (.72 + 1.25 * li), jas); }
  else emis += ${K('#8ea2d6')} * .040 * step(.42, dot(N, uKs)) * (.7 + .6 * s2.g) * (1. - mgl);
  // łuna miasta liże dół, neon ulic odbija się w spodach
  emis += alb * (${K('#ff6aa8')} * .50 + ${K('#ff9a4a')} * .40) * exp(-max(wp.y - 20., 0.) / 150.) * (.35 + .65 * max(-N.x, 0.)) + alb * ${K('#8a6aff')} * .16 * max(-N.y, 0.);
  alb *= 1. - .8 * mgl; emis += ${K('#8a5a68')} * .20 * mgl;
  blask = .2; lam = 0.;`;

export function arkologia({ mat, Mx, U, scene, hi, O, AT, p }) {
  const A = new Bryly(), Z = new Bryly(), Sw = new Bryly(), H = new Bryly(), los = losuj(7301);
  const m = { fas: Mx('ark-fas', FAS, {}), zeb: Mx('ark-zeb', `id = .3 + .5 * vD.x; vec4 s1 = texture(tSzum, P / 90.); alb = vK * (.7 + .6 * s1.g); gw = .1; lam = 0.; blask = .5 * step(.05, vD.x); float mgl = exp(-max(wp.y - 15., 0.) / 80.) * ss(220., 620., odl); emis = alb * ${K('#ff8a80')} * .40 * exp(-max(wp.y - 20., 0.) / 150.) + alb * ${K('#8fa0e0')} * .22; alb *= 1. - .8 * mgl; emis = mix(emis, ${K('#8a5a68')} * .15, mgl);`),
    sw: Mx('ark-sw', `id = 0.; gw = 0.; float mg = vD.z > .5 ? .25 + .75 * step(.5, fract(uCzas * .45 + vD.y)) : 1.; float jazda = vD.w > .5 ? .30 + 2.6 * step(.955, fract(vU.x / 74. - uCzas * .16 * (vD.y > .5 ? 1. : -1.) + vD.y)) : 1.; emis = mix(vK, vec3(1.), .25) * vD.x * mg * jazda;`, { swiatlo: false, mgla: 0.75 }),
    holo: Mx('ark-holo', `vec2 q = vU; vec4 t = texture(tLitery, mix(vO0.xy, vO0.zw, q)); float li = .72 + .28 * sin(wp.y * 1.9 + uCzas * 2.); float sc = .75 + .25 * step(.5, fract(q.y * 46. - uCzas * .4)); float br = ss(0., .03, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); float fal = .85 + .3 * texture(tSzum, vec2(uCzas * .05, q.y * .6)).r; emis = t.rgb * t.rgb * 2.0 * li * sc * fal * vD.x + vK * .008 * br * vD.x;`, { add: true, swiatlo: false, strona: THREE.DoubleSide, mgla: 0.7, pre: '#define vO0 vec4(vK2)\n' }),
  };
  // holo potrzebuje prostokąta atlasu: podajemy go w atrybucie okno
  m.holo.fragmentShader = m.holo.fragmentShader.replace('#define vO0 vec4(vK2)', '#define vO0 vO');
  const KOL = ['#3c4266', '#4a4060', '#344a6c', '#54425a', '#3a5468'].map(lin), JAS = lin('#a9a8c4'), hol = [];
  const holo = (c, X, Y, w, h, id, moc = 1) => { hol.push([c, X, Y, w, h, id, moc]); };
  const swiatlo = (a, b, r, k, moc = 2, mig = 0, jazda = 0) => { Sw.dane(moc, los(), mig, jazda).kolor(lin(k)); Sw.rura(Array.isArray(a[0]) ? a : [a, b], r, 4); if (Array.isArray(a[0])) return; };
  const lampa = (c, k = '#ff3030', r = 1.6) => { Sw.dane(5, los(), 1, 0).kolor(lin(k)); Sw.box(plus(c, [0, -r / 2, 0]), [r, r, r]); };

  // ---- wachlarz ----
  const C = [1385, 312, 80], Y = [0, 1, 0]; // oś obrotu piór, tuż nad hełmem Bramy w kadrze mega
  const kier = (a) => [0, Math.cos(a), Math.sin(a)], bok = (a) => [0, -Math.sin(a), Math.cos(a)], X0 = [-1, 0, 0]; // pióra stoją w płaszczyźnie YZ, twarzą na zachód
  const pt = (a, r, s = 0, d = 0) => plus(plus(plus(C, kier(a), r), bok(a), s), X0, d);
  const PIORA = [[-80, 262, 0.80], [-62, 372, 0.95], [-45, 428, 1], [-28.5, 462, 1.02], [-12, 486, 1.06], [4.5, 470, 1.04], [21, 446, 1.02], [37.5, 398, 0.98], [54.5, 330, 0.92], [72, 232, 0.7]];
  PIORA.forEach(([st, R, sk], i) => {
    const a = st * Math.PI / 180, dir = kier(a), b = bok(a), gl = (i % 2 ? 16 : -6) - Math.abs(st) * 0.12, r0 = 98, w0 = 30 * sk, w1 = (R - r0) * 0.150 * sk + 23, sz = (r) => w0 + (w1 - w0) * (r - r0) / (R - r0), n = Math.round((R - r0) / 36), kol = KOL[i % KOL.length];
    let gora = R;
    for (let k = 0; k < n; k++) { // pióro z członów: każdy człon cofnięty albo wysunięty, z gzymsem
      const ra = r0 + (R - r0) * k / n, rb = r0 + (R - r0) * (k + 1) / n, wa = sz(ra) * 2, wb = sz(rb) * 2, gr = 44 - k / n * 14 + (k % 3 === 1 ? 7 : 0), q = pt(a, ra, 0, gl); A.dane((i * 0.137 + k * 0.31) % 1, (i * 0.31 + k * 0.077) % 1, 0, 0).kolor(kol.map((q) => q * (i % 2 ? 1.12 : 0.9)));
      klin(A, q, b, dir, X0, wa, wb, rb - ra, gr, 20); Z.dane((i * 0.2) % 1).kolor(JAS); const wg = wb + 5; Z.box(pt(a, rb - 3.2, 0, gl), [wg, 2.4, gr + 3], b, dir, X0);
      // dobudówki oblepiające człon
      const m1 = hi ? 4 : 2; for (let j = 0; j < m1; j++) { const t = los(), s = (los() < 0.86 ? (los() < 0.5 ? -1 : 1) * (0.86 + los() * 0.3) : (los() - 0.5) * 1.5), w = 8 + los() * 13, h = 9 + los() * 20, g = 6 + los() * 11, r = ra + (rb - ra) * t; A.dane(los(), los(), 0, 0).kolor(KOL[Math.floor(los() * 5)]); const front = Math.abs(s) < 0.84; A.box(plus(pt(a, r, s * sz(r), gl + (front ? gr / 2 + g / 2 : (los() - 0.5) * gr * 0.5)), Y, -h / 2), [front ? g : g * 1.5, h, w], X0, Y); if (los() < 0.2) lampa(plus(pt(a, r, s * sz(r), gl + gr / 2 + g), Y, h / 2 + 3), los() < 0.5 ? '#ff3030' : '#39ff8a', 1.5); }
    }
    // żebro na krawędzi pióra (sieć stiukową rysuje shader w układzie wachlarza)
    for (const s of [-1, 1]) { const l = Array.from({ length: 13 }, (_, k) => { const r = r0 - 20 + (R - r0 + 34) * k / 12; return pt(a, r, s * (sz(Math.max(r0, r)) + 1), gl + 24 - k * 0.4); }); Z.dane(0.4 + s * 0.2).kolor(JAS); Z.rura(l, (t) => 2.6 - 0.8 * t, hi ? 6 : 4); }
    // attyka na czubku: płytki grzebień z obeliskami i wolutami
    const wt = sz(R), nA = 5; Z.dane((i * 0.17) % 1).kolor(JAS); Z.box(pt(a, R + 1, 0, gl), [wt * 2 + 8, 7, 38], b, dir, X0); const att = O.attyka({ szer: 12, wys: 4.2, przesel: 3, grzebien: ['woluty', 'serca', 'muszle'][i % 3], tresc: null, jakosc: 'phone', ziarno: i + 1 }), at = att.z ?? att; const za = at.gotowe ? at.gotowe() : at; const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(...b).multiplyScalar(wt * 2 / 12), new THREE.Vector3(...dir).multiplyScalar(wt * 2 / 12 * 0.95), new THREE.Vector3(...X0).multiplyScalar(5)).setPosition(...pt(a, R + 7, 0, gl + 6)); if (za.group) za.group.traverse((s) => { if (s.isMesh) { s.updateWorldMatrix(true, false); Z.dane(0.75).kolor(JAS.map((q) => q * 0.42)).wklej(s.geometry, M.clone().multiply(s.matrixWorld)); } });
    swiatlo(pt(a, R + 4.6, -wt - 3, gl + 20), pt(a, R + 4.6, wt + 3, gl + 20), 0.9, '#00d8f4', 1.5); gora = R + 7 + wt * 0.7; for (const s of [-1, 1]) { Z.rura([pt(a, R, s * wt, gl), pt(a, R + wt * 1.0, s * wt, gl)], (t) => 3 * (1 - t) + 0.4, 5); lampa(pt(a, R + wt * 1.0 + 2, s * wt, gl), '#ff3030', 2.4); } void nA; void gora;
  });
  // łuki: trzy obwodowe ulice z kolejką
  const LUKI = [[238, -78, 60, '#ffb000']];
  LUKI.forEach(([r, a0, a1, k], j) => { const n = 40, l = Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return pt(a, r + Math.sin(i * 1.3) * 0.6, 0, 36); }); Z.dane(0.9).kolor(lin('#6a6498')); for (let i = 0; i < n; i++) { const u = od(l[i + 1], l[i]); Z.box(plus(mie(l[i], l[i + 1], 0.5), X0, 0), [Math.hypot(...u) + 0.6, 4, 17], jed(u), krz(X0, jed(u)).map((v) => v), X0); } Sw.dane(0.6, j * 0.37 % 1, 0, 1).kolor(lin(k)); Sw.rura(l.map((q) => plus(plus(q, X0, 9), Y, 2)), 1.0, 4); });
  // oś wachlarza: rozeta w pierścieniach, świeci jak nimb nad hełmem Bramy
  { const ro = O.siecPromienista({ r: 1, ramion: 12 }), RR = 84; for (const l of ro.linie) { const q = (l.zamk ? [...l.p, l.p[0]] : l.p).map(([x, y]) => plus(plus(plus(C, [0, 0, 1], x * RR), Y, y * RR), X0, 40)); Z.dane(0.2).kolor(lin('#d8c4e8')); Z.rura(uprosc(q, 0.5), 1.3, 4); }
    const okr = (r, d) => Array.from({ length: 61 }, (_, i) => plus(plus(plus(C, [0, 0, 1], Math.cos(i / 60 * 6.2832) * r), Y, Math.sin(i / 60 * 6.2832) * r), X0, d)); for (const [r, w, d] of [[87, 5, 38], [98, 3, 36], [43, 3, 41]]) { Z.dane(0.6).kolor(JAS); Z.rura(okr(r, d), w, 6); } swiatlo(okr(92.5, 43), null, 0.8, '#ffb060', 0.9); A.dane(0.77, 0.3).kolor(lin('#2c2a4c')); klin(A, plus(C, Y, -78), [0, 0, 1], Y, X0, 140, 140, 156, 60);
    // witraż rozety: jedna ciepła tarcza za stiukową siecią, najjaśniejszy punkt osi
    const W = (r, a) => plus(plus(plus(C, [0, 0, 1], Math.cos(a) * r), Y, Math.sin(a) * r), X0, 37); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, d = (i + 1) / 48 * 6.2832; for (const [r0, r1, k, m] of [[0, 30, '#ffd9a0', 1.5], [30, 58, '#ffb45c', 0.8], [58, 86, '#ff8a4a', 0.42]]) { Sw.dane(m * (0.8 + 0.4 * ((i * 7) % 5) / 5), 0.2, 0, 0).kolor(lin(k)); Sw.q(W(r0, a), W(r1, a), W(r1, d), W(r0, d)); } } }
  // rękojeść: pień z przyporami i tarasami
  for (let k = 0; k < 9; k++) { const y0 = k * 29, w = 250 - k * 14, g = 170 - k * 10; A.dane(k * 0.21 % 1, k * 0.13).kolor(KOL[k % 5]); klin(A, [C[0], y0, C[2]], [0, 0, 1], Y, X0, w, w * 0.94, 29, g); Z.dane(0.33).kolor(JAS); Z.box([C[0], y0 + 27, C[2]], [w + 6, 3.4, g + 6], [0, 0, 1], Y, X0); }
  // ---- miasto u stóp i wieże po bokach ----
  const wieza = (x, z, h, w, s, o = {}) => { const r = losuj(s), pd = jed([350 - x, 0, 90 - z]), P = krz(Y, pd), kol = KOL[s % 5], cz = 3 + Math.floor(r() * 3); let y = o.y ?? -20, ww = w, gg = w * (0.7 + r() * 0.4); for (let k = 0; k < cz; k++) { const hh = (h - y) * (k === cz - 1 ? 1 : 0.34 + r() * 0.2); A.dane(r(), r()).kolor(kol); klin(A, [x, y, z], P, Y, pd, ww, ww * 0.96, hh, gg); const wy = 2 + ww * 0.035; Z.dane(r()).kolor(JAS); Z.box([x, y + hh - wy, z], [ww + wy * 1.5, wy, gg + wy * 1.5], P, Y, pd); if (r() < 0.75) for (let q = -2; q <= 2; q++) Z.rura([plus([x, y + hh, z], P, q * ww * 0.23), plus([x, y + hh + ww * (q % 2 ? 0.10 : 0.2), z], P, q * ww * 0.23)], (t) => ww * 0.035 * (1 - t) + 0.3, 4);
      for (let j = 0; j < (hi ? 4 : 1); j++) { const sx = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.07), bh = 8 + r() * hh * 0.25, bw = 6 + r() * ww * 0.2; A.dane(r(), r()).kolor(KOL[Math.floor(r() * 5)]); A.box(plus([x, y + r() * hh * 0.7, z], P, sx * ww), [bw, bh, gg * 0.5], P, Y, pd); }
      if (r() < 0.6) { const sx = r() < 0.5 ? -1 : 1, q = plus(plus([x, y, z], P, sx * ww * 0.5), pd, gg / 2 + 0.8); swiatlo(q, plus(q, Y, hh), 0.55 + ww * 0.006, ['#ff2e88', '#00e5ff', '#ffb000', '#39ff8a', '#b46cff'][Math.floor(r() * 5)], 1.6); }
      y += hh; ww *= 0.68 + r() * 0.16; gg *= 0.7 + r() * 0.15; }
    Z.dane(0.5).kolor(JAS); Z.rura([[x, y, z], [x, y + h * 0.13, z]], (t) => w * 0.03 * (1 - t) + 0.4, 5); lampa([x, y + h * 0.13 + 1, z], '#ff3030', 1 + w * 0.025); return { top: y, pd, P, w, gg }; };
  const holoNa = (x, z, h, w, id, y, wd, hd) => { const pd = jed([350 - x, 0, 90 - z]); holo(plus([x, y, z], pd, w * 0.62), krz(Y, pd), Y, wd, hd, id); };
  // za Neon Koi (kadr prog) i po obu stronach w kadrze dachy
  const T = [[352, 470, 330, 58], [268, 520, 390, 64], [196, 560, 300, 52], [430, 560, 420, 66], [505, 480, 280, 50], [122, 500, 250, 46], [600, 610, 460, 70], [310, 640, 470, 60], [230, 700, 350, 56], [128, 560, 560, 72], [-10, 520, 500, 66], [-150, 600, 640, 78], [-260, 470, 420, 60], [70, 760, 700, 84],
    [640, 480, 300, 54], [760, 470, 400, 62], [700, 330, 240, 44], [880, 420, 330, 52], [820, -270, 380, 60], [700, -330, 290, 52], [930, -210, 260, 44], [610, -420, 420, 66], [780, -440, 470, 64], [520, -520, 330, 56], [1080, -330, 420, 58], [1120, 480, 460, 64], [980, 330, 250, 40], [400, -560, 360, 60], [280, -600, 420, 60]];
  T.forEach(([x, z, h, w], i) => wieza(x, z, h, w, 100 + i));
  const nm = hi ? 90 : 34; for (let i = 0; i < nm; i++) { const x = 700 + los() * 900, z = 90 + (los() - 0.5) * 1300, q = Math.abs(z - 90); if (q < 70 && x < 1250) continue; wieza(x, z, 34 + los() * 70 + Math.max(0, 60 - Math.abs(x - 1385) * 0.15), 20 + los() * 26, 300 + i, { y: -10 }); }
  // kładki między wieżami z kapsułami
  for (const [a, b, y, k] of [[0, 3, 190, '#ff2e88'], [1, 0, 240, '#00e5ff'], [2, 1, 170, '#ffb000'], [3, 4, 215, '#00e5ff'], [15, 14, 200, '#ff2e88'], [15, 17, 240, '#00e5ff'], [18, 19, 190, '#ffb000'], [19, 21, 230, '#ff2e88'], [21, 22, 300, '#00e5ff'], [6, 3, 300, '#ffb000'], [7, 3, 330, '#39ff8a'], [9, 8, 260, '#ff2e88'], [10, 9, 300, '#00e5ff'], [11, 10, 280, '#ffb000'], [13, 11, 400, '#ff2e88']]) { const p0 = [T[a][0], y, T[a][1]], p1 = [T[b][0], y + 8, T[b][1]], u = jed(od(p1, p0)); Z.dane(0.8).kolor(lin('#5a5688')); Z.box(mie(p0, p1, 0.5), [Math.hypot(...od(p1, p0)), 3.4, 8], u, Y); for (const s of [-1, 1]) { Sw.dane(1.3, los(), 0, 1).kolor(lin(k)); Sw.rura([plus(plus(p0, krz(u, Y), s * 4.4), Y, 1), plus(plus(p1, krz(u, Y), s * 4.4), Y, 1)], 0.8, 4); } }
  // hologramy
  holo(pt(-0.54, 335, 0, 80), [0, 0, 1], Y, 158, 158, 'hTessen', 1.7); holo(pt(0.66, 285, 0, 80), [0, 0, 1], Y, 104, 128, 'hCola', 1.6);
  holoNa(352, 470, 330, 58, 'hRamen', 175, 32, 122); holoNa(268, 520, 390, 64, 'hKoi', 262, 110, 78); holoNa(196, 560, 300, 52, 'hSeki', 200, 32, 108); holoNa(430, 560, 420, 66, 'hLublin', 285, 112, 62); holoNa(505, 480, 280, 50, 'hHotel', 180, 30, 92); holoNa(310, 640, 470, 60, 'hTessen', 370, 86, 96); holoNa(128, 560, 560, 72, 'hKoziol', 385, 92, 114); holoNa(-10, 520, 500, 66, 'hHotel', 350, 36, 112); holoNa(-150, 600, 640, 78, 'hLublin', 430, 130, 72); holoNa(70, 760, 700, 84, 'hTessen', 590, 126, 140); holoNa(760, 470, 400, 62, 'hKino', 250, 32, 98); holoNa(640, 480, 300, 54, 'hKoi', 210, 92, 64); holoNa(820, -270, 380, 60, 'hSeki', 230, 36, 124); holoNa(700, -330, 290, 52, 'hLublin', 200, 100, 56); holoNa(610, -420, 420, 66, 'hKoziol', 300, 88, 110); holoNa(780, -440, 470, 64, 'hHotel', 330, 34, 104);
  const okn = []; for (const [c, X, Yy, w, h, id, moc] of hol) { const a = AT.r.get(id), P = (i, j) => plus(plus(c, X, i * w / 2), Yy, j * h / 2), s = [...AT.L].find((q) => q.id === id); H.dane(moc, los(), 0, 0).kolor(lin(s.k)); H.q(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [[0, 0], [1, 0], [1, 1], [0, 1]]); for (let i = 0; i < 4; i++) okn.push(...a); const Nn = krz(X, Yy), wst = plus(plus(c, Nn, -3), Yy, -h * 0.515); Z.dane(0.02).kolor([0.004, 0.003, 0.010]); Z.box(wst, [w * 1.03, h * 1.03, 3], X, Yy, Nn); Sw.dane(0.9, 0.3, 0, 0).kolor(lin(s.k)); Sw.rura([P(-1.03, -1.03), P(1.03, -1.03), P(1.03, 1.03), P(-1.03, 1.03), P(-1.03, -1.03)], 0.5 + h * 0.003, 4); }
  // ruch powietrzny: sznury świateł między wieżami
  const Ru = new Bryly(); for (let i = 0; i < (hi ? 5 : 3); i++) { const y = 120 + i * 52, q = Array.from({ length: 40 }, (_, k) => { const t = k / 39; return [620 + 700 * t, y + Math.sin(t * 5 + i) * 22, (i % 2 ? 1 : -1) * (520 - 640 * t) * 0.55 + 90 + Math.sin(t * 4 + i * 2) * 60]; }); Ru.dane(1, i * 0.23 % 1, 0, 1).kolor(lin(['#ff5a4a', '#ffe0b0', '#ff5a4a', '#8fe8ff', '#ffe0b0'][i])); Ru.rura(q, 0.55, 3); }
  m.ruch = Mx('ark-ruch', `float f = fract(vU.x / 31. - uCzas * .5 * (vD.y > .3 ? 1. : -1.)); float a = step(.93, f); if (a < .5) discard; id = 0.; gw = 0.; emis = vK * 5.;`, { swiatlo: false, mgla: 0.6 });
  const daj = (b, mt, n) => { const g = b.geometria(); if (n === 'holo') g.setAttribute('okno', new THREE.BufferAttribute(new Float32Array(okn), 4)); const s = new THREE.Mesh(g, mt); s.name = `ark/${n}`; s.userData.bezCienia = true; s.frustumCulled = false; if (n === 'holo') s.renderOrder = 5; scene.add(s); return s; };
  const S = [daj(A, m.fas, 'fasady'), daj(Z, m.zeb, 'zebra'), daj(Sw, m.sw, 'swiatla'), daj(H, m.holo, 'holo'), daj(Ru, m.ruch, 'ruch')];
  return { m, trojkaty: S.map((s) => s.geometry.index.count / 3), dispose() { for (const q of Object.values(m)) q.dispose(); } };
}
/** Klin: człon wieży zwężany w szerokości, uv w metrach (x wzdłuż, y wysokość bezwzględna w osi członu). */
function klin(B, c, X, Y, Z, wa, wb, h, g, fa = 0) { const P = (x, y, z) => plus(plus(plus(c, X, x * (y ? wb : wa) / 2), Y, y * h), Z, z * g / 2), U = (a) => a, v0 = c[1], v1 = c[1] + h * Math.max(0.3, Math.abs(Y[1])); const f = (a, b, d, e, w0, w1) => B.q(a, b, d, e, [[-w0 / 2, v0], [w0 / 2, v0], [w1 / 2, v1], [-w1 / 2, v1]]); void U; const uy = (q) => q[1]; const F = (a, b, d, e, sr) => { const ux = (q) => (q[0] - c[0]) * sr[0] + (q[1] - c[1]) * sr[1] * 0 + (q[2] - c[2]) * sr[2]; B.q(a, b, d, e, [a, b, d, e].map((q) => [ux(q), uy(q)])); }; void f;
  if (fa) { const e = 1 - 2 * fa / g, D = B.D, S = [...D]; for (const s of [1, -1]) { S[2] = s > 0 ? 1 : 2; B.dane(...S); F(...(s > 0 ? [P(0, 0, 1), P(1, 0, e), P(1, 1, e), P(0, 1, 1)] : [P(-1, 0, e), P(0, 0, 1), P(0, 1, 1), P(-1, 1, e)]), [0, 0, 1]); } B.D = D; F(P(1, 0, e), P(1, 0, -1), P(1, 1, -1), P(1, 1, e), Z); F(P(-1, 0, -1), P(-1, 0, e), P(-1, 1, e), P(-1, 1, -1), Z); }
  else { F(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]); F(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), Z); F(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), Z); } F(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, 1]); F(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), Z); F(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1), Z); }
function uprosc(q, tol) { const o = [q[0]]; for (let i = 1; i < q.length - 1; i++) { const a = o[o.length - 1], b = q[i + 1], d = od(b, a), l = Math.hypot(...d) || 1, e = krz(od(q[i], a), d); if (Math.hypot(...e) / l > tol * 0.35) o.push(q[i]); } o.push(q[q.length - 1]); return o; }
