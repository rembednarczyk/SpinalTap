import { gra } from './lib.mjs';
const { page, stop } = await gra(process.argv[2], 'weather=clear&crowd=off&traffic=off', { w: 320, h: 180, godzina: 20 });
page.on('console', (m) => { if (m.type() === 'error') console.log('[konsola]', m.text().slice(0, 300)); });
console.log('EFEKT', JSON.stringify(await page.evaluate(async () => {
  const e = globalThis.__scena.getEngine(); const cz = (ms) => new Promise((r) => setTimeout(r, ms));
  const kl = async (n) => { const s = window.__seki, od = s.frames(); while (s.frames() < od + n) await new Promise((r) => requestAnimationFrame(r)); }; await kl(3);
  const wyn = {};
  for (const [nazwa, wczesnie] of [['porzucony przed plikiem', true], ['porzucony po kompilacji', false]]) {
    const mk = (ms) => e.createEffect({ vertex: 'outline', fragment: 'outline' }, { attributes: ['position', 'normal'], uniformsNames: ['world', 'viewProjection', 'offset', 'color'], uniformBuffersNames: [], samplers: [], defines: `#define SONDA_${wczesnie}\n`, fallbacks: null, onCompiled: null, onError: null, indexParameters: { maxSimultaneousMorphTargets: 0, maxSimultaneousLights: 4 }, extraInitializationsAsync: () => cz(ms) }, e);
    const a = mk(300); if (wczesnie) a.dispose(); await cz(2500); if (!wczesnie) a.dispose(); const b = mk(0); await cz(2500);
    wyn[nazwa] = { nowy: a !== b, gotowy: b.isReady(), zrodlo: b._vertexSourceCode.length, b };
  }
  const c = document.getElementById('game-canvas'), gl = c.getContext('webgl2'), lose = gl.getExtension('WEBGL_lose_context');
  await new Promise((ok) => { c.addEventListener('webglcontextrestored', () => ok(), { once: true }); c.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), 600), { once: true }); lose.loseContext(); }); await kl(6); await cz(1500);
  for (const w of Object.values(wyn)) { const p = w.b._pipelineContext?.program; w.poPrzywroceniu = { gotowy: w.b.isReady(), program: !!p && gl.isProgram(p) && gl.getProgramParameter(p, gl.LINK_STATUS) }; delete w.b; }
  return wyn;
})));
await stop();
