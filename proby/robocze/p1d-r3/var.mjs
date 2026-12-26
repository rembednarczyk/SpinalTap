// var.mjs <dist> <prefiks> <warianty> : mega z podmianą w shaderze
import { gra, klatka, KADRY, ustaw, start } from '../p1d-r2/v3/h.mjs';
const [dist, pre, lista, kadry = 'mega'] = process.argv.slice(2);
const V = { brzeg: [['brushEdge = (broad.g - 0.5) * 0.42 + fine * 0.16;', 'brushEdge = 0.0;']], moc: [['  float more = 1.3 * dark', '  float more = 0.0 * dark'], ['+ 2.0 * (1.0 - smoothstep(0.05, 0.11, bare))', '']], drobne: [['+ 0.3, 1.5).g - 0.5;', '+ 0.3, 1.5).g * 0.0;']], nic: [['return albedo * k;', 'return albedo;'], ['vec3 wallShade(vec3 color) {', 'vec3 wallShade(vec3 color) { return color;']] };
const g = await gra(dist, 'weather=rain&look=full,elewacje', { godzina: 22 }); const { page } = g;
try { for (const v of lista.split(',')) {
  await page.addInitScript((r) => { const P = WebGL2RenderingContext.prototype, o = (P.__o ??= P.shaderSource); globalThis.__n = 0; P.shaderSource = function (s, t) { for (const [a, b] of r) if (t.includes(a)) { globalThis.__n++; t = t.replace(a, b); } return o.call(this, s, t); }; }, V[v] ?? []);
  await ustaw(page, 'high'); await start(page, 22);
  for (const n of kadry.split(',')) {
    const K = KADRY[n];
    await page.evaluate(({ K }) => { const s = window.__seki; const d = Math.hypot(K.cel.x - K.oko.x, K.cel.z - K.oko.z) || 1; s.teleport(K.oko.x - (K.cel.x - K.oko.x) / d * 14, K.oko.z - (K.cel.z - K.oko.z) / d * 14, 0); s.step(1); globalThis.__kadr = { fov: K.fov * Math.PI / 180, przes: K.przes }; s.view(K.oko, K.cel); }, { K });
    await klatka(page, `${pre}${v}-${n}`); console.log(v, n, await page.evaluate(() => globalThis.__n));
  }
} } finally { await g.stop(); }
