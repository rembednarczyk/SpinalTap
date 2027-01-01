// Marsz przed akwarium: <dist> <katalog> <od> <do>, 10 klatek na sekundę, 1,5 m/s.
import { mkdirSync, writeFileSync } from 'node:fs';
const { openGame, shoot } = await import('/home/user/SpinalTap/.claude/worktrees/bruk/tools/zdjecia/src/game.ts');
const [dist, out, z, doo] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const cam = (i) => ({ eye: { x: 308 + 0.15 * i, y: 1.7 + 0.02 * Math.sin(i * 1.1), z: -81 }, at: { x: 316 + 0.15 * i, y: 0.9, z: -94 }, fov: 58, shift: 0 });
const g = await openGame(dist, 'weather=rain&quality=high&look=full,elewacje&crowd=off&traffic=off', 22, [640, 360]);
try {
  await shoot(g.page, cam(+z));
  await g.page.evaluate((n) => { const s = window.__seki; for (let i = 0; i < n; i++) s.step(6); }, +z);
  for (let i = +z; i < +doo; i++) {
    const t = Date.now();
    const png = await g.page.evaluate(async (c) => { const s = window.__seki; s.step(6); s.view(c.eye, c.at); const od = s.frames(); while (s.frames() <= od) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, cam(i));
    writeFileSync(`${out}/${String(i).padStart(3, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    console.log(i, Date.now() - t, 'ms');
  }
} finally { await g.stop(); }
