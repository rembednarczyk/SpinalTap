// node kontekst.mjs <dist> <katalog> <parametry> <godzina> [x z]: kadr Seki przed utratą kontekstu i po przywróceniu, stan silnika obok.
import { gra } from './lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, param, godz, X, Z] = process.argv.slice(2);
mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, param, { w: 960, h: 540, godzina: Number(godz) });
page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) console.log('[konsola]', m.text().slice(0, 300)); });
const zapis = (png, n) => writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
const kl = `const kl = () => new Promise((r) => requestAnimationFrame(() => r()));`;
const ustaw = async () => page.evaluate(async ({ x, z }) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  if (x) s.teleport(x, z, 0);
  s.step(1);
  let od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
  const p = s.state().player;
  s.view({ x: p.x + 0.7, y: p.y + 1.3, z: p.z + 2.2 }, { x: p.x, y: p.y + 1.0, z: p.z });
  od = s.frames(); while (s.frames() < od + 4) await kl();
}, { x: X ? Number(X) : 0, z: Number(Z ?? 0) });
const stan = () => page.evaluate(() => {
  const sc = globalThis.__scena, e = sc.getEngine(), o = sc.getOutlineRenderer(), gl = e._gl;
  const id = o._passIdForDrawWrapper;
  const m = sc.meshes.filter((m) => m.renderOutline && m.isEnabled() && m.isVisible);
  return { outline: o.enabled, n: m.length, depthMask: e._depthCullingState.depthMask, func: e._depthCullingState.depthFunc, saved: o._savedDepthWrite, color: e._colorWrite, clearDepth: gl.getParameter(gl.DEPTH_CLEAR_VALUE), stencil: e._stencilState.stencilTest, zOff: o.zOffset, err: gl.getError(),
    m: m.slice(0, 6).map((m) => [m.name, m.outlineWidth, m.outlineColor?.toHexString(), !!m.skeleton, ...id.map((i) => { const w = m.subMeshes[0]._getDrawWrapper(i); return w?.effect ? `${w.effect.isReady()}:${w.effect._isDisposed}:${w.effect.getCompilationError()?.slice(0, 80)}` : 'brak'; })]) };
});
await ustaw();
console.log('EFEKTY', JSON.stringify(await page.evaluate(() => { const c = globalThis.__scena.getEngine()._compiledEffects; const puste = Object.values(c).filter((e) => !e._vertexSourceCode); return { razem: Object.keys(c).length, puste: puste.map((e) => [e._key.slice(0, 160), e.isReady()]), zGotowym: (globalThis.__ef ?? []).filter((x) => x.ctx && /^[\w]+\+/.test(x.k)), usuniete: (globalThis.__ed ?? []).filter((x) => !x.src) }; }), null, 1));
zapis(await page.evaluate(() => window.__seki.capture()), 'przed'); console.log('PRZED', JSON.stringify(await stan()));
await page.evaluate(() => new Promise((ok) => {
  const c = document.getElementById('game-canvas'), lose = c.getContext('webgl2').getExtension('WEBGL_lose_context');
  c.addEventListener('webglcontextrestored', () => setTimeout(ok, 500), { once: true });
  c.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), 1000), { once: true });
  lose.loseContext();
}));
await page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (s.frames() < od + 8) await new Promise((r) => requestAnimationFrame(r)); });
zapis(await page.evaluate(() => window.__seki.capture()), 'po'); console.log('PO', JSON.stringify(await stan()));
if (process.env.SONDA) { const { default: f } = await import(process.env.SONDA); await f(page, zapis); }
await stop();
