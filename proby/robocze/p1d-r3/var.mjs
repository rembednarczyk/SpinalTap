// var.mjs <dist> <prefiks> <warianty> : mega z podmianą w shaderze
import { gra, klatka, KADRY, ustaw, start } from '../p1d-r2/v3/h.mjs';
const [dist, pre, lista, kadry = 'mega'] = process.argv.slice(2);
const V = { cialo: [['brushLight = laid * body', 'brushLight = laid']], bezzacieku: [['smoothstep(0.52, 0.8, streak)', '0.0 * streak']], bezbrzegu: [['  float dab = mix(', '  brushEdge = 0.0;\n  float dab = mix(']], bezdrobnych: [['+ 0.3, 1.5).g - 0.5;', '+ 0.3, 1.5).g * 0.0;']], moc0: [['  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();', '#if defined(PAINTED) && defined(FACADE)\n  float mx = max(dot(n, normalize(sunDir)), 0.0) * (1.0 + 0.8 * brushEdge);\n  float moon = (smoothstep(0.03, 0.07, mx) * 0.55 + smoothstep(0.36, 0.53, mx) * 0.45) * moonShadow();\n#else\n  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();\n#endif']] };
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
