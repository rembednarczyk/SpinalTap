import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 960, h: 540, godzina: 22 });
await page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); globalThis.__os = async (n) => { const od = s.frames(); while (!(s.frames() > od + n && s.citySettled() && s.modelsLoading() === 0)) await kl(); }; await __os(3); const p = s.state().player; s.view({ x: p.x + 0.7, y: p.y + 1.3, z: p.z + 2.2 }, { x: p.x, y: p.y + 1, z: p.z }); await __os(6); });
const puste = () => page.evaluate(() => Object.values(globalThis.__scena.getEngine()._compiledEffects).filter((e) => !e._vertexSourceCode).map((e) => e._key.slice(0, 40)));
const zap = async (n) => { const png = await page.evaluate(() => window.__seki.capture()); writeFileSync(`${kat}/A-${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); writeFileSync(`${kat}/B-${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); };
console.log('bez zrodla', JSON.stringify(await puste())); await zap('a0'); await page.evaluate(() => __os(5)); await zap('a1');
await page.evaluate(async () => { const c = document.getElementById('game-canvas'), lose = c.getContext('webgl2').getExtension('WEBGL_lose_context'); await new Promise((ok) => { c.addEventListener('webglcontextrestored', () => ok(), { once: true }); c.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), 600), { once: true }); lose.loseContext(); }); await __os(8); });
await zap('b1'); console.log('bez zrodla po', JSON.stringify(await puste())); await stop();
