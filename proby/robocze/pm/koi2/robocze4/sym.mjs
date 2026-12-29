// node … sym.mjs <kamera|x,y,z> <s1,s2> <szer> [stary] [tło.png.f32]  : hologram prawdziwym shaderem fragmentów (interpreter GLSL z testów), wierzchołki jak w shaderze
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { C } from './kam.mjs';
const W0 = '/home/user/SpinalTap/.claude/worktrees/karp/packages/engine/';
const [kam, sek, Ws, stary, wyj = 'sym', tlo] = process.argv.slice(2);
const R = stary === 'stary' ? new URL('./stary/koi-carp/', import.meta.url).href : W0 + 'src/renderer/koi-carp/';
const { NODE_STEP, NODES, flightAt, spineAt, startAt, coversAt } = await import(R + 'carp-flight.ts');
const { planHologram, holoFragment } = await import(R + 'carp-hologram.ts');
const { skin } = await import(R + 'carp-shape.ts');
const { glslProgram } = await import(W0 + 'test/glsl-functions.ts');
const prog = glslProgram(holoFragment(process.env.LOW === '1'));
const p = planHologram(), LONG = NODE_STEP * (NODES - 1) / 1.28, W = +Ws, H = Math.round(W * 9 / 16);
const c = C[kam] ?? { oko: Object.fromEntries(kam.split(',').map((x, i) => ['xyz'[i], +x])), cel: { x: 312, y: 14.5, z: -84 }, fov: +(process.env.FOV ?? 30) };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const eye = [c.oko.x, c.oko.y, c.oko.z], fw = unit(sub([c.cel.x, c.cel.y, c.cel.z], eye)), rt = unit(cr([0, 1, 0], fw)), up = cr(fw, rt), F = 1 / Math.tan(c.fov * Math.PI / 360) * H / 2;
const EY = skin(.105, 14, .06), bg = tlo && existsSync(tlo) ? new Float32Array(readFileSync(tlo).buffer.slice(0)) : null;
const wyn = [];
for (const s of sek.split(',')) {
  const f = flightAt(+s, false), im = new Float32Array(W * H * 3), kr = new Uint8Array(W * H);
  if (bg) im.set(bg); else for (let i = 0; i < W * H; i++) im.set([.2, .15, .25], 3 * i);
  const n = spineAt(f.nose, Math.max(0, f.t)), power = [startAt(f), .006, coversAt(f)];
  const fr = (x) => { const u = x / NODE_STEP, a = Math.max(0, Math.min(NODES - 2, Math.floor(u))), k = u - a, g = (key) => n[a][key].map((y, j) => y * (1 - k) + n[a + 1][key][j] * k); return [g('p'), unit(g('up')), unit(g('out')), unit(sub(n[a + 1].p, n[a].p))]; };
  const V = []; let dm = [0, 0];
  for (let i = 0; i < p.position.length / 3; i++) {
    let q = p.position.slice(3 * i, 3 * i + 3); const m = p.normal.slice(3 * i, 3 * i + 3), cl = p.color.slice(4 * i, 4 * i + 4), mid = p.mid.slice(4 * i, 4 * i + 4), al = q[0];
    if (cl[3] > 1.5) { const e = [EY[0], EY[1], EY[2] * Math.sign(q[2])], [ep] = fr(e[0]), g = 1 + .4 * st(46, 68, Math.hypot(...sub(eye, ep))); q = e.map((x, j) => x + (q[j] - x) * g); }
    cl[3] = Math.min(1, cl[3]);
    const [P, U, O, T] = fr(q[0]); let w = P.map((x, j) => x + U[j] * q[1] + O[j] * q[2]);
    const sh = Math.max(0, Math.min(1, mid[0] / (1.28 * LONG))), ap = Math.max(0, Math.min(1, (f.apart - .36 * (1 - sh) - .16 * mid[3]) / .48));
    if (ap > 0) { const [mp, mu, ms, mt] = fr(mid[0]), k = .52 * st(0, .4, ap), tu = 6.283 * mid[3], M = mp.map((x, j) => x + mu[j] * mid[1] + ms[j] * mid[2]), d = [Math.cos(tu) * 1.1, .6 + 1.2 * mid[3], Math.sin(tu) * 1.1]; w = w.map((x, j) => x + (M[j] - x) * k + ap * ap * (d[j] + mt[j] * .8)); }
    const d = sub(w, eye), z = dot(d, fw);
    V.push({ vPos: w, vNormal: U.map((x, j) => x * m[1] + O[j] * m[2] + T[j] * m[0]), vColor: cl, r: [(1 - st(.45, 1, ap)) * st(0, .35, f.shown * 1.35 - (1 - sh)) * (1 + .5 * st(0, .3, ap)), st(0, .3, ap), al, Math.abs(dot(T, d)) / Math.hypot(...d), m[1]], x: W / 2 + dot(d, rt) * F / z, y: H / 2 - dot(d, up) * F / z }); if (i === 0) dm[0] = Math.hypot(...d); }
  for (let i = 0; i < p.index.length; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => V[p.index[i + k]]), D = (b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y); if (D >= 0) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a.y, b.y, d.y))); y <= Math.min(H - 1, Math.max(a.y, b.y, d.y)); y++) for (let x = Math.max(0, Math.ceil(Math.min(a.x, b.x, d.x))); x <= Math.min(W - 1, Math.max(a.x, b.x, d.x)); x++) {
      const k1 = ((x - a.x) * (d.y - a.y) - (d.x - a.x) * (y - a.y)) / D, k2 = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / D, k0 = 1 - k1 - k2; if (k0 < 0 || k1 < 0 || k2 < 0) continue;
      const I = (g) => { const [A, B, E] = [g(a), g(b), g(d)]; return A.map((v, j) => v * k0 + B[j] * k1 + E[j] * k2); }, R5 = I((v) => v.r);
      const g = { vPos: I((v) => v.vPos), vNormal: I((v) => v.vNormal), vColor: I((v) => v.vColor), vShare: R5[0], vSpark: R5[1], vAlong: R5[2], vTurn: R5[3], vHigh: R5[4], cameraPosition: eye, power, gl_FragColor: [0, 0, 0, 0] };
      const o = prog.call('main', [], g).out.gl_FragColor, q = 3 * (y * W + x); for (const j of [0, 1, 2]) im[q + j] = Math.min(1, Math.max(0, o[j]) + im[q + j] * (1 - o[3])); kr[y * W + x] = 1; } }
  let b = 0, k = 0, bl = 0; for (let i = 0; i < W * H; i++) if (kr[i]) { k++; const m = Math.min(im[3 * i], im[3 * i + 1], im[3 * i + 2]) * 255; if (m >= 235) b++; if (m >= 175) bl++; }
  console.log(kam, s, 't', f.t.toFixed(2), 'odl', dm[0].toFixed(0), 'px', k, 'biel %', (100 * b / k).toFixed(1), 'blade %', (100 * bl / k).toFixed(1)); wyn.push(im); }
writeFileSync(wyj + '.f32', Buffer.concat(wyn.map((i) => Buffer.from(i.buffer)))); writeFileSync(wyj + '.json', JSON.stringify({ W, H, n: wyn.length }));
