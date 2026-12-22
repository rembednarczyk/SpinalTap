// Materiały miejsca. Każdy to kod GLSL dla fabryki z gl.js.
import * as THREE from 'three';

const CEGLA = `vec4 ce = texture2D(tCegla, P / vec2(1.04, .6)); vec3 aCe = mix(vec3(.155,.078,.055), vec3(.215,.118,.080), ce.b) * (.7 + .6 * s2.g); aCe = mix(aCe, vec3(.27,.25,.22), ce.a);`;
const PALETA = `vec3 paleta(float b){ float k = floor(h11(b * 7.13 + 1.7) * 7.); return k < 1. ? vec3(.50,.45,.36) : k < 2. ? vec3(.46,.36,.25) : k < 3. ? vec3(.40,.38,.33) : k < 4. ? vec3(.47,.44,.40) : k < 5. ? vec3(.42,.31,.26) : k < 6. ? vec3(.50,.42,.30) : vec3(.38,.38,.36); }`;

export function materialy(M, U) {
  const o = {};
  // tynk: kolor z numeru budynku, zacieki, ubytki do cegły, sgraffito z lubelskiej sieci na wyższych piętrach
  o.tynk = M(`
    float bud = floor(vDane.x + .5), kl = h11(bud * 3.7 + .4);
    vec4 s1 = texture2D(tSzum, P / 11. + kl), s2 = texture2D(tSzum, P / 2.7), tn = texture2D(tTynk, P / 3.);
    float zac = texture2D(tSzum, vec2(P.x / 1.9, P.y / 17.) + kl).g, wys = wp.y + .5;
    alb = paleta(bud) * (.92 + .14 * s1.g) * (.84 + .28 * tn.b);
    float wzor = 0.; vec3 Ns = N;
    if (abs(N.y) < .3 && kl > .45 && wys > 4.4) { vec4 sg = texture2D(tSiec, P / uSiecM); float g = sg.g * smoothstep(4.4, 4.9, wys); wzor = g; vec2 e = vec2(1. / 1024., 0.); float hx = texture2D(tSiec, P / uSiecM + e.xy).r - texture2D(tSiec, P / uSiecM - e.xy).r, hy = texture2D(tSiec, P / uSiecM + e.yx).r - texture2D(tSiec, P / uSiecM - e.yx).r; Ns = normalize(N - (T * hx + B * hy) * 1.5); alb = mix(alb * .88, alb * 1.16 + .015, g); }
    alb *= 1. - .40 * smoothstep(.42, .92, zac) - .10 * tn.a;
    float ub = s1.r * .66 + s2.g * .28 + .13 * smoothstep(2.6, .0, wys) - .05, u = smoothstep(.712, .724, ub);
    ${CEGLA}
    vec3 Nt = nmap(tn, T, B, Ns, .55), Nc = nmap(ce, T, B, N, .9);
    float kr = smoothstep(.690, .714, ub) * (1. - u);
    alb = mix(alb * (1. - .45 * kr), aCe, u); N = normalize(mix(Nt, Nc, u)); if (u > .01 && u < .99) N = normalize(N + B * .5);
    float mok = max(smoothstep(2.4, -.3, wys + (s2.r - .5) * 1.6), smoothstep(.52, .95, zac) * .7); alb *= 1. - .34 * mok; chrop = mix(.93, .42, mok);`, { nazwa: 'tynk', pre: PALETA + 'uniform vec2 uSiecM;', wlasne: { uSiecM: U.uSiecM }, env: .8 });
  // sztukateria kitu: gzymsy, opaski, bonie: jaśniejsza od tynku, sadza w zagłębieniach
  const stiukKod = (k, bon) => `
    float bud = floor(vDane.x + .5); vec4 s1 = texture2D(tSzum, P / 6. + .21), s2 = texture2D(tSzum, P / 1.1), tn = texture2D(tTynk, P / 2.);
    float zac = texture2D(tSzum, vec2(P.x / 1.3, P.y / 9.)).g;
    alb = mix(vec3(.52,.50,.45), paleta(bud), ${k}) * (.78 + .42 * s1.g) * (.82 + .3 * tn.b);
    alb *= 1. - .5 * smoothstep(.55, .85, zac) * step(abs(N.y), .5); alb *= mix(1., .55, smoothstep(.3, .9, -N.y));
    float mech = smoothstep(.55, .75, s1.r) * smoothstep(.5, .95, N.y); alb = mix(alb, vec3(.075,.095,.05), mech * .8);
    N = nmap(tn, T, B, N, .4); chrop = mix(.86, .34, smoothstep(.35, .95, N.y) * (1. - mech));`;
  o.gzyms = M(stiukKod('.18'), { nazwa: 'gzyms', pre: PALETA }); o.bonie = M(stiukKod('.42'), { nazwa: 'bonie', pre: PALETA });
  o.kamien = M(stiukKod('.0'), { nazwa: 'kamien', pre: PALETA });
  o.cokol = M(`vec4 tn = texture2D(tGranit, P / .9), s1 = texture2D(tSzum, P / 4.); alb = vec3(.20,.21,.205) * (.6 + .7 * tn.b) * (.7 + .5 * s1.g); N = nmap(tn, T, B, N, .35); chrop = .38 + .3 * s1.r;`, { nazwa: 'cokol' });
  // nowy ornament z kitu ORNAMENT: czysty stiuk ze śladem złocenia i sadzy
  o.stiuk = M(`vec4 s1 = texture2D(tSzum, P / 3.3 + .4), tn = texture2D(tTynk, P / 1.2); alb = vec3(.60,.575,.515) * (.74 + .42 * s1.g) * (.85 + .25 * tn.b); alb *= mix(1., .5, smoothstep(.2, .9, -N.y)); N = nmap(tn, T, B, N, .28); chrop = mix(.62, .30, smoothstep(.5, 1., N.y));`, { nazwa: 'stiuk' });
  o.zloto = M(`vec4 s1 = texture2D(tSzum, P / .7), s2 = texture2D(tSzum, P / 2.9); float st = smoothstep(.62, .74, s1.g * .5 + s2.r * .5); alb = mix(vec3(.88,.60,.24), vec3(.17,.10,.06), st); met = 1. - st; chrop = .26 + .22 * s1.b + st * .4; N = nmap(texture2D(tTynk, P / .8), T, B, N, .22);`, { nazwa: 'zloto', env: 1.3 });
  o.cegla = M(`vec4 s1 = texture2D(tSzum, P / 9.), s2 = texture2D(tSzum, P / 2.1); ${CEGLA} alb = aCe * (.65 + .6 * s1.g); N = nmap(ce, T, B, N, .9); chrop = .82 - .35 * smoothstep(.55, .8, s1.r);`, { nazwa: 'cegla' });
  o.zendrowka = M(`vec4 s1 = texture2D(tSzum, P / 9.), s2 = texture2D(tSzum, P / 2.1); ${CEGLA} alb = mix(vec3(.05,.045,.05), aCe, ce.a) ; N = nmap(ce, T, B, N, .8); chrop = .38;`, { nazwa: 'zend' });
  o.dach = M(`vec4 d = texture2D(tDach, P / 1.6), s1 = texture2D(tSzum, P / 8.), s2 = texture2D(tSzum, P / 1.7); alb = mix(vec3(.17,.062,.042), vec3(.27,.12,.075), d.b) * (.6 + .6 * s1.g); alb = mix(alb, vec3(.05,.06,.035), smoothstep(.5, .72, s1.r * .7 + s2.g * .3) * .7); alb *= 1. - .6 * d.a; N = nmap(d, T, B, N, .8); chrop = .30 + .28 * d.b + .2 * s2.g;`, { nazwa: 'dach', env: 1.2 });
  const metal = (c, r, mt = '.0', ex = '') => M(`vec4 s1 = texture2D(tSzum, P / 1.9), s2 = texture2D(tSzum, P / 7.); alb = ${c} * (.7 + .6 * s1.g); chrop = ${r} + .22 * s2.g; met = ${mt}; ${ex}`, { nazwa: 'metal', env: 1.2 });
  o.kute = metal('vec3(.026,.030,.030)', '.26'); o.zeliwo = metal('vec3(.030,.036,.034)', '.24'); o.stal = metal('vec3(.055,.065,.066)', '.28');
  o.blacha = metal('vec3(.10,.115,.115)', '.26', '.35', 'float fl = abs(fract(P.x / .6) - .5); alb *= 1. - .5 * smoothstep(.47, .49, fl);'); o.rynna = metal('vec3(.14,.13,.115)', '.28', '.4'); o.pomost = metal('vec3(.07,.075,.072)', '.4'); o.metal = metal('vec3(.12,.12,.115)', '.3', '.5');
  o.miedz = M(`vec4 s1 = texture2D(tSzum, P / 3.), s2 = texture2D(tSzum, vec2(P.x / 1.1, P.y / 7.)); alb = mix(vec3(.13,.27,.23), vec3(.27,.40,.35), s1.g); alb = mix(alb, vec3(.09,.06,.04), smoothstep(.55, .8, s2.g)); float fl = abs(fract(P.x / .7) - .5); alb *= 1. - .4 * smoothstep(.46, .49, fl); chrop = .36 + .2 * s1.r; met = .25;`, { nazwa: 'miedz', env: 1.2 });
  // nadbudowa: nitowana blacha w oliwkowej farbie, spod której wychodzi podkład
  o.nadbudowa = M(`vec4 s1 = texture2D(tSzum, P / 4.), s2 = texture2D(tSzum, vec2(P.x / 1.2, P.y / 8.)); float k = h11(floor(vDane.x + .5) * 1.7 + 3.); alb = mix(vec3(.115,.150,.135), vec3(.16,.14,.105), step(.5, k)) * (.65 + .7 * s1.g); alb = mix(alb, vec3(.15,.065,.035), smoothstep(.60, .74, s2.g * .7 + s1.r * .35)); vec2 pl = abs(fract(P / vec2(1.15, 1.7)) - .5) * vec2(1.15, 1.7); float sw = smoothstep(.022, .008, min(.575 - pl.x, .85 - pl.y)); alb *= 1. - .5 * sw; vec2 ni = vec2(fract(P.y / .17) - .5, (.535 - pl.x) / .17); float nit = smoothstep(.16, .08, length(ni)); alb *= 1. + .5 * nit; chrop = .36 + .3 * s1.r;`, { nazwa: 'nadb' });
  o.drewno = M(`vec4 s1 = texture2D(tSzum, vec2(P.x / 2., P.y * 1.6)); alb = vec3(.10,.062,.036) * (.5 + s1.g); chrop = .30 + .3 * s1.r; N = normalize(N + (s1.b - .3) * .08 * B);`, { nazwa: 'drewno' });
  o.stolarka = M(`float k = h11(floor(vDane.x + .5) * 2.31); vec4 s1 = texture2D(tSzum, P / .9); alb = (k < .4 ? vec3(.36,.33,.27) : k < .7 ? vec3(.055,.085,.072) : vec3(.15,.085,.05)) * (.7 + .5 * s1.g); chrop = .42;`, { nazwa: 'stol' });
  o.drzwi = M(`vec4 s1 = texture2D(tSzum, vec2(P.x * 1.7, P.y / 2.)); alb = vec3(.050,.075,.063) * (.6 + .8 * s1.g); chrop = .28 + .2 * s1.r;`, { nazwa: 'drzwi', env: 1.2 });
  o.szyldRama = metal('vec3(.045,.05,.048)', '.3', '.3'); o.osc = o.gzyms;
  o.kora = M('vec4 s1 = texture2D(tSzum, P / .5); alb = vec3(.055,.050,.043) * (.5 + s1.g); chrop = .5;', { nazwa: 'kora' });
  o.liscie = M('alb = mix(vec3(.16,.10,.03), vec3(.10,.11,.04), vDane.y / 1000.); chrop = .38; przepusc = .6;', { nazwa: 'liscie', strona: THREE.DoubleSide });
  o.zielen = M('vec4 s1 = texture2D(tSzum, P / 1.2); alb = vec3(.045,.075,.035) * (.5 + s1.g); chrop = .6; przepusc = .3;', { nazwa: 'zielen', strona: THREE.DoubleSide });
  // granit deptaka: alfa 0 mówi postprocessingowi, że tu liczy odbicie
  const granit = (kol, podz) => M(`float k = vDane.y / 1000.; vec4 g = texture2D(tGranit, wp.xz / .85 + k * 7.), s1 = texture2D(tSzum, wp.xz / 9.); float pu = kaluza(wp.xz) * smoothstep(.9, .99, N.y);
    alb = ${kol} * (.55 + .55 * g.b) * (.34 + .62 * k) * (.75 + .5 * s1.g); ${podz} N = nmap(vec4(g.xy, 0., 0.), T, B, N, .55); vec3 N2 = normalize(N + vec3((texture2D(tSzum, wp.xz / 1.6).rg - .5) * .10, 0.).xzy);
    alb *= mix(.62, .30, pu); chrop = mix(.46 + .20 * s1.r + .1 * k, .10, pu); N = normalize(mix(N2, vec3(0., 1., 0.), pu)); polysk = mix((.10 + .34 * g.b * g.b) * (.5 + k), .6, pu);`, { nazwa: 'granit', alfa: 'step(.9, normalize(inverseTransformDirection(vNormal, viewMatrix)).y) > .5 ? 0. : 1.', env: .12 });
  o.plyty = granit('vec3(.13,.135,.132)', ''); o.kostka = granit('vec3(.12,.12,.118)', 'vec2 q = abs(fract(vMuv / .11) - .5); alb *= 1. - .7 * smoothstep(.38, .48, max(q.x, q.y)); N = normalize(N + vec3((fract(vMuv.x / .11) - .5) * .5, 0., 0.));');
  o.grunt = granit('vec3(.085,.09,.088)', ''); o.krata = metal('vec3(.04,.045,.045)', '.25', '.5'); o.szczelina = M('alb = vec3(.004); chrop = 1.;', { nazwa: 'szcz' });
  o.lampa = M('float f = pow(1. - max(dot(N, V), 0.), 1.5); alb = vec3(.5); chrop = .12; emis = vec3(1., .74, .42) * mix(6., 2.4, f);', { nazwa: 'lampa', lampy: 0 });
  o.ceramika = M('vec4 s1 = texture2D(tSzum, P / .8); alb = vec3(.24,.10,.065) * (.5 + s1.g); chrop = .5;', { nazwa: 'ceram' });
  o.zbiornik = metal('vec3(.09,.10,.095)', '.3', '.4');
  o.tarcza = M('alb = vec3(.75,.70,.58); emis = vec3(1.,.72,.40) * 1.1; chrop = .3;', { nazwa: 'tarcza' });
  o.szyba = szyba(M);
  // postacie
  const plaski = (c, r = '.7', p = '0.') => M(`vec4 s1 = texture2D(tSzum, wp.xy / .35); alb = ${c} * (.75 + .5 * s1.g); chrop = ${r}; przepusc = ${p};`, { nazwa: 'post' });
  o.skora = plaski('vec3(.55,.36,.27)', '.5'); o.wlosy = plaski('vec3(.018,.018,.02)', '.35'); o.kurtka = plaski('vec3(.075,.085,.082)', '.32'); o.akcent = plaski('vec3(.42,.035,.045)', '.4'); o.koszula = plaski('vec3(.5,.48,.43)'); o.chrom = M('alb = vec3(.82,.85,.85); met = 1.; chrop = .16;', { nazwa: 'chrom', env: 2.2 });
  o.spodnie = plaski('vec3(.035,.042,.045)', '.6'); o.buty = plaski('vec3(.03,.028,.026)', '.3'); o.podeszwa = o.buty; o.torba = plaski('vec3(.16,.09,.05)', '.45'); o.sznurek = plaski('vec3(.35,.28,.18)'); o.chustka = plaski('vec3(.40,.38,.33)'); o.sweter = plaski('vec3(.16,.13,.095)'); o.spodnica = plaski('vec3(.05,.065,.065)'); o.fartuch = plaski('vec3(.52,.50,.44)'); o.rozgi = plaski('vec3(.16,.11,.055)');
  // lampy wiszące: mleczne szkło z żarnikiem w środku
  o.mleczne = M('float f = max(dot(N, V), 0.); alb = vec3(.8); chrop = .10; float mig = .93 + .07 * sin(uCzas * 1.7 + vLos * 40.) * sin(uCzas * 2.9 + vLos * 11.); emis = mix(vec3(1.,.62,.28) * 1.5, vec3(1.,.80,.52) * 6., pow(f, 2.2)) * mig * (vLos < .06 ? .06 : 1.);', { nazwa: 'mleczne', lampy: 0, env: 1.5 });
  o.brazLisc = M('vec4 s1 = texture2D(tSzum, P / .35); alb = mix(vec3(.16,.12,.065), vec3(.17,.24,.19), smoothstep(.45, .8, s1.g)); met = .55; chrop = .34 + .3 * s1.r;', { nazwa: 'brazLisc', env: 1.3, strona: THREE.DoubleSide });
  o.lina = metal('vec3(.05,.056,.056)', '.24', '.5');
  o.karmin = M('vec4 s1 = texture2D(tSzum, P / 2.2); alb = vec3(.60,.016,.028) * (.75 + .4 * s1.g); emis = alb * .07; chrop = .20 + .15 * s1.r; met = 0.;', { nazwa: 'karmin', env: 2 });
  o.krem = M('vec4 s1 = texture2D(tSzum, P / 2.2); alb = vec3(.56,.50,.38) * (.75 + .4 * s1.g); chrop = .24;', { nazwa: 'krem', env: 1.4 });
  o.szkloCieple = M('float f = max(dot(N, V), 0.); alb = vec3(.02); chrop = .08; emis = vec3(1.,.68,.34) * mix(1.4, 3.2, f) * (.75 + .5 * texture2D(tSzum, vMuv * .37 + .2).g);', { nazwa: 'szkcie', lampy: 0 });
  o.swiatloCz = M('alb = vec3(.2,.0,.0); emis = vec3(1.,.05,.045) * 7.;', { nazwa: 'swcz', lampy: 0 });
  o.zarnik = M('alb = vec3(.4); emis = vec3(1.,.60,.22) * 7.;', { nazwa: 'zarnik', lampy: 0 });
  return o;
}

/** Okno: wnętrze liczone w shaderze (pokój, lampa, firanki, domownicy), stare szkło z odbiciem nieba. dane: x budynek, y los, z piętro. */
function szyba(M) {
  return M(`
    float bud = floor(vDane.x + .5), los = vDane.y / 1000., kond = floor(vDane.z + .5); vec2 wm = max(vWym, vec2(.4));
    float prog = kond < .5 ? .80 : kond > 9.5 ? .62 : .16 + .50 * h11(bud * 5.1 + kond * 2.3); bool swieci = los < prog;
    float r1 = h11(los * 911. + bud), r2 = h11(los * 377. + kond * 3. + bud), r3 = h11(los * 1531. + 7.);
    vec3 dl = vec3(dot(-V, T), dot(-V, B), dot(-V, N)); vec2 q = (vMuv - .5) * wm; float gl = kond < .5 ? 3.4 : 3.0;
    vec3 wn = vec3(0.);
    if (swieci) {
      vec2 hb = vec2(wm.x * .5 + .75, wm.y * .5 + .55); vec3 id = 1. / (dl + vec3(1e-4)); float tx = ((dl.x > 0. ? hb.x : -hb.x) - q.x) * id.x, ty = ((dl.y > 0. ? hb.y : -hb.y) - q.y) * id.y, tz = -gl * id.z, t = min(min(tx, ty), tz);
      vec3 h = vec3(q, 0.) + dl * t; vec3 la = vec3((r1 - .5) * wm.x, hb.y - .75, -gl * .5); float od = length(h - la); 
      vec3 sc = mix(vec3(.62,.46,.28), mix(vec3(.38,.44,.34), vec3(.60,.34,.24), r2), step(.45, r3)); float tap = t == tz ? .82 + .18 * step(.5, fract(h.x * 3.2)) : 1.; vec3 mat = t == ty ? (dl.y > 0. ? vec3(.75,.68,.55) : vec3(.20,.12,.07)) : sc * tap;
      wn = mat * vec3(1., .74, .44) * (1.25 / (.35 + od * od));
      if (kond < .5) { // sklep: półki z towarem na tylnej ścianie
        if (t == tz) { vec2 k = vec2(h.x / .24, h.y / .46), i = floor(k), f = fract(k); float a = h21(i + bud), a2 = h21(i * 1.7 + bud + 9.), sz = .20 + .25 * a2; float wt = .30 + .55 * a, r0 = abs(f.x - .5) / sz; float szyj = f.y > wt * .62 ? .42 : 1.; float tow = smoothstep(szyj + .10, szyj - .05, r0) * step(f.y, wt) * step(.07, f.y) * step(.16, a2); wn = mix(wn, wn * mix(vec3(.10,.07,.05), vec3(.55,.36,.16), a) , tow); wn *= 1. - .85 * step(f.y, .07); }
        wn *= 1.35; }
      vec3 zl = la - vec3(q, 0.); float tl = dot(zl, dl), dd = length(zl - dl * tl); wn += vec3(1.,.72,.38) * (smoothstep(.17, .10, dd) * 7. + .10 / (.12 + dd * dd));
      // domownicy i rzeczy na tle światła
      float tz2 = -.75 * id.z; vec2 z = q + dl.xy * tz2; float cien = 1.; float d0 = -wm.y * .5;
      if (kond > .5) {
        if (r2 < .30) { vec2 c = vec2((r3 - .5) * wm.x * .5 + .05 * sin(uCzas * .35 + los * 30.), d0 + .62); float g = length((z - c - vec2(0., .46)) * vec2(1., .86)) - .115; float tu = max(length((z - c) * vec2(1., .62)) - .27, -(z.y - d0 + .4)); cien = smoothstep(.0, .025, min(g, tu)); }
        else if (r2 < .55) { vec2 c = vec2((r3 - .5) * wm.x * .7, d0 + .05); vec2 u = z - c; float a = atan(u.x, u.y), l = length(u); float li = l - .42 * (.55 + .45 * abs(sin(a * 4. + los * 9.))) * step(abs(a), 1.7); cien = smoothstep(.0, .03, min(li, max(abs(u.x) - .11, abs(u.y) - .12))); }
        else if (r2 < .62) { vec2 u = z - vec2((r3 - .5) * wm.x * .6, d0 + .10); float k = min(length(u * vec2(.75, 1.)) - .10, length(u - vec2(.10, .13)) - .062); k = min(k, max(abs(u.x - .10) + (u.y - .20) * 1.0 - .055, .16 - u.y)); k = min(k, max(abs(length(u - vec2(-.16, .06)) - .09) - .014, u.x + .12)); cien = smoothstep(.0, .015, k); } }
      wn *= mix(.05, 1., cien);
      if (kond > .5) { float zas = .5 * wm.x * mix(.95, .45, r1), x = abs(q.x + dl.x * .1), fa = .6 + .4 * sin((q.x + dl.x * .1) * 46. + sin(q.y * 3.) * 1.2); float fir = smoothstep(zas - .02, zas + .02, x + .06 * sin(q.y * 2.2 + los * 5.)); wn = mix(wn, vec3(1.,.72,.42) * .42 * fa * mix(vec3(1.), vec3(1.,.72,.55), step(.7, r3)), fir * .88); if (r1 > .72) { float kor = smoothstep(.02, .0, abs(fract(q.x * 9.) - .5) * .5) * .3; wn *= 1. - kor * step(q.y, -.1 * wm.y); wn = mix(wn, vec3(.9,.7,.46) * .5, .55 * step(q.y, 0.)); } }
      wn *= mix(.30, .95, r3 * r3);
    } else { vec2 z = q + dl.xy * (-.1 * id0(dl.z)); float fa = .5 + .5 * sin(z.x * 40.); wn = vec3(.011,.014,.013) * fa * step(.35 * wm.x, abs(z.x)); }
    vec2 fal = (texture2D(tSzum, P / 1.9 + los).rg - .5) * .05; N = normalize(N + T * fal.x + B * fal.y); float F = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.);
    alb = vec3(.01); chrop = .07; met = 0.; emis = wn * (1. - F) * (1. - .14 * smoothstep(.2, .9, texture2D(tSzum, P / 1.6).r));`, { nazwa: 'szyba', env: .8, lampy: 1, pre: 'float id0(float z){ return 1. / min(z, -1e-3); }' });
}

/** Dodaje do szyb wymiary okna w metrach na jednostkę uv (atrybut wym). */
export function wymiarySzyb(g) {
  const p = g.attributes.position, uv = g.attributes.uv, ix = g.index, w = new Float32Array(p.count * 2);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A);
    const u1 = uv.getX(b) - uv.getX(a), v1 = uv.getY(b) - uv.getY(a), u2 = uv.getX(c) - uv.getX(a), v2 = uv.getY(c) - uv.getY(a), D = u1 * v2 - u2 * v1; if (Math.abs(D) < 1e-8) continue;
    const X = B.clone().multiplyScalar(v2 / D).addScaledVector(C, -v1 / D).length(), Y = C.clone().multiplyScalar(u1 / D).addScaledVector(B, -u2 / D).length();
    for (const k of [a, b, c]) { w[k * 2] = X; w[k * 2 + 1] = Y; }
  }
  g.setAttribute('wym', new THREE.BufferAttribute(w, 2)); return g;
}
